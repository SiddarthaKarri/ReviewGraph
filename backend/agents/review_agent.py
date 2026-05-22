import time
import json
from datetime import datetime
from typing import Dict, Any
from graph.state import AgentState
from services.llm_service import get_llm
from prompts.review_prompts import REVIEW_SYSTEM_PROMPT, REVIEW_USER_TEMPLATE
from utils.json_helper import clean_and_parse_json

async def review_agent(state: AgentState) -> Dict[str, Any]:
    """
    Review Agent: Analyzes the diff code changes, logic correctness, performance, and security issues.
    Generates actionable comments targeting files and lines, with code suggestion blocks.
    """
    start_time = time.time()

    # 1. Format the file diff data for the LLM
    files_summary_list = []
    for f in state.get("changed_files", []):
        files_summary_list.append(
            f"File Path: {f['filepath']}\n"
            f"Status: {f['status']}\n"
            f"Diff:\n{f['patch']}\n"
            f"---"
        )
    files_data_str = "\n".join(files_summary_list) if files_summary_list else "No changed files."

    # 2. Format the code context summary
    context_str = json.dumps(state.get("code_context", {}), indent=2)

    # 3. Initialize LLM (higher temperature slightly for creative code analysis)
    llm = get_llm(provider="groq", temperature=0.2)

    # 4. Compile messages
    messages = [
        {"role": "system", "content": REVIEW_SYSTEM_PROMPT},
        {"role": "user", "content": REVIEW_USER_TEMPLATE.format(
            pr_description=state.get("pr_description", ""),
            code_context=context_str,
            files_data=files_data_str
        )}
    ]

    try:
        # 5. Invoke LLM
        response = await llm.ainvoke(messages)
        llm_response_text = response.content
        
        # 6. Parse JSON result
        parsed_result = clean_and_parse_json(llm_response_text)
        comments = parsed_result.get("comments", [])
    except Exception as e:
        print(f"Error in Review Agent: {str(e)}")
        raise RuntimeError(f"Review Agent execution failed: {str(e)}") from e

    # 7. Post-process to ensure fields are clean (default fallback checks)
    cleaned_comments = []
    for comment in comments:
        cleaned_comments.append({
            "file_path": comment.get("file_path", "unknown"),
            "line_number": int(comment.get("line_number") or 1),
            "severity": comment.get("severity", "warning"),
            "category": comment.get("category", "logic"),
            "title": comment.get("title", "Review Comment"),
            "description": comment.get("description", "No description provided."),
            "suggestion": comment.get("suggestion", "")
        })

    duration = time.time() - start_time
    
    # 8. Append trace event
    trace_event = {
        "timestamp": datetime.now().isoformat(),
        "agent": "Review Agent",
        "action": "Generate Comments",
        "message": f"Analyzed code changes and generated {len(cleaned_comments)} draft review comments.",
        "duration_seconds": round(duration, 2),
        "data": {
            "draft_comments_count": len(cleaned_comments),
            "draft_comments": cleaned_comments
        }
    }

    updated_trace = list(state.get("execution_trace", []))
    updated_trace.append(trace_event)

    return {
        "review_comments": cleaned_comments,
        "execution_trace": updated_trace
    }
