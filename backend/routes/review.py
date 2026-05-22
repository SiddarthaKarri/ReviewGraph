import uuid
import json
import asyncio
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, Dict, Any

from graph.workflow import review_graph
from services.github_service import fetch_pr_details
from utils.diff_parser import parse_unified_diff
from sse_starlette.sse import EventSourceResponse

router = APIRouter(prefix="/api/review", tags=["Review"])

# In-memory storage for active review tasks
# This allows us to pass large diffs via POST and read them via GET EventSource stream
REVIEW_TASKS: Dict[str, Dict[str, Any]] = {}

class TriggerReviewRequest(BaseModel):
    github_url: Optional[str] = None
    raw_diff: Optional[str] = None
    pr_description: Optional[str] = None
    github_token: Optional[str] = None

@router.post("/trigger")
async def trigger_review(request: TriggerReviewRequest):
    """
    Triggers a code review task. Saves request context in memory
    and returns a task ID. The client then connects to the stream endpoint using SSE.
    """
    if not request.github_url and not request.raw_diff:
        raise HTTPException(status_code=400, detail="Must provide either a GitHub PR URL or a raw diff.")

    task_id = str(uuid.uuid4())
    REVIEW_TASKS[task_id] = {
        "github_url": request.github_url,
        "raw_diff": request.raw_diff,
        "pr_description": request.pr_description or "",
        "github_token": request.github_token,
        "status": "pending"
    }

    return {"task_id": task_id}

@router.get("/stream/{task_id}")
async def stream_review(task_id: str):
    """
    Server-Sent Events (SSE) endpoint to run the LangGraph review pipeline
    and stream execution logs and status updates to the client in real-time.
    """
    if task_id not in REVIEW_TASKS:
        raise HTTPException(status_code=404, detail="Task not found.")

    task_context = REVIEW_TASKS[task_id]

    async def event_generator():
        try:
            # 1. Start setup
            yield {
                "event": "log",
                "data": json.dumps({
                    "message": "Initializing review workspace...",
                    "agent": "System",
                    "level": "info"
                })
            }
            await asyncio.sleep(0.5)

            # 2. Get files and description
            pr_desc = task_context["pr_description"]
            changed_files = []

            if task_context["github_url"]:
                yield {
                    "event": "log",
                    "data": json.dumps({
                        "message": f"Fetching PR metadata from GitHub: {task_context['github_url']}",
                        "agent": "System",
                        "level": "info"
                    })
                }
                try:
                    pr_details = await fetch_pr_details(
                        task_context["github_url"], 
                        task_context["github_token"]
                    )
                    pr_desc = pr_desc or pr_details["description"]
                    changed_files = pr_details["changed_files"]
                    
                    yield {
                        "event": "log",
                        "data": json.dumps({
                            "message": f"Successfully loaded GitHub PR: '{pr_details['title']}' with {len(changed_files)} files.",
                            "agent": "System",
                            "level": "success"
                        })
                    }
                except Exception as e:
                    yield {
                        "event": "error",
                        "data": json.dumps({"detail": f"Failed to retrieve GitHub PR: {str(e)}"})
                    }
                    return
            else:
                yield {
                    "event": "log",
                    "data": json.dumps({
                        "message": "Parsing uploaded raw diff...",
                        "agent": "System",
                        "level": "info"
                    })
                }
                try:
                    changed_files = parse_unified_diff(task_context["raw_diff"])
                    if not pr_desc:
                        pr_desc = "Manual review of code changes."
                    
                    yield {
                        "event": "log",
                        "data": json.dumps({
                            "message": f"Successfully parsed raw diff. Identified {len(changed_files)} changed files.",
                            "agent": "System",
                            "level": "success"
                        })
                    }
                except Exception as e:
                    yield {
                        "event": "error",
                        "data": json.dumps({"detail": f"Failed to parse unified diff: {str(e)}"})
                    }
                    return

            if not changed_files:
                yield {
                    "event": "error",
                    "data": json.dumps({"detail": "No code changes identified to review."})
                }
                return

            # 3. Setup initial LangGraph state
            initial_state = {
                "pr_description": pr_desc,
                "changed_files": changed_files,
                "code_context": {},
                "detected_issues": [],
                "review_comments": [],
                "validated_comments": [],
                "execution_trace": []
            }

            yield {
                "event": "log",
                "data": json.dumps({
                    "message": "Compiling shared state. Starting LangGraph multi-agent orchestration...",
                    "agent": "System",
                    "level": "info"
                })
            }
            await asyncio.sleep(0.5)

            # 4. Stream graph nodes using .astream()
            # It yields a dictionary representing the output of the node that just completed
            async for output in review_graph.astream(initial_state):
                for node_name, node_state in output.items():
                    # Notify UI which node completed and pass logs
                    agent_name = node_name.replace("_", " ").title()
                    
                    # Read latest trace log appended by this agent
                    latest_trace = {}
                    if node_state.get("execution_trace"):
                        latest_trace = node_state["execution_trace"][-1]
                    
                    yield {
                        "event": "agent_complete",
                        "data": json.dumps({
                            "agent": agent_name,
                            "message": latest_trace.get("message", f"{agent_name} finished execution."),
                            "duration_seconds": latest_trace.get("duration_seconds", 0.0),
                            "state_update": {
                                "code_context": node_state.get("code_context"),
                                "review_comments": node_state.get("review_comments"),
                                "validated_comments": node_state.get("validated_comments"),
                                "execution_trace": node_state.get("execution_trace")
                            }
                        })
                    }
                    await asyncio.sleep(0.5)

            # 5. Graph complete. Stream final review output
            # Gather final state by running a final run or querying task state
            # Since astream completes, we need to fetch the final state from the last output.
            # Let's run a final build step to package the outcome.
            yield {
                "event": "complete",
                "data": json.dumps({
                    "message": "Orchestration workflow completed successfully.",
                    "changed_files": [{k: v for k, v in f.items() if k != "content"} for f in changed_files],
                    "pr_description": pr_desc
                })
            }

        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"detail": f"Internal execution error: {str(e)}"})
            }
        finally:
            # Clean up task context to save memory
            REVIEW_TASKS.pop(task_id, None)

    return EventSourceResponse(event_generator())
