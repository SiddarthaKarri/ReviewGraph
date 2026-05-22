import time
import json
from datetime import datetime
from typing import Dict, Any
from graph.state import AgentState
from services.llm_service import get_llm
from prompts.validator_prompts import VALIDATOR_SYSTEM_PROMPT, VALIDATOR_USER_TEMPLATE
from utils.json_helper import clean_and_parse_json

async def validator_agent(state: AgentState) -> Dict[str, Any]:
    """
    Validator Agent: Inspects raw draft comments against original diffs.
    Filters out vague, irrelevant, or hallucinated suggestions.
    Approves, modifies/refines, or removes comments.
    """
    start_time = time.time()

    # 1. Format file changes data for the LLM
    files_summary_list = []
    for f in state.get("changed_files", []):
        files_summary_list.append(
            f"File: {f['filepath']}\n"
            f"Diff:\n{f['patch']}\n"
            f"---"
        )
    files_data_str = "\n".join(files_summary_list) if files_summary_list else "No changed files."

    # 2. Format draft comments list
    draft_comments_str = json.dumps(state.get("review_comments", []), indent=2)

    # If there are no draft comments to audit, we skip LLM call
    if not state.get("review_comments", []):
        duration = time.time() - start_time
        trace_event = {
            "timestamp": datetime.now().isoformat(),
            "agent": "Validator Agent",
            "action": "Audit Comments",
            "message": "No draft comments to validate. Skipping audit.",
            "duration_seconds": round(duration, 2),
            "data": {"validated_comments": []}
        }
        updated_trace = list(state.get("execution_trace", []))
        updated_trace.append(trace_event)
        return {
            "validated_comments": [],
            "execution_trace": updated_trace
        }

    # 3. Get LLM client (low temperature for rigorous checking)
    llm = get_llm(provider="gemini", temperature=0.1)

    # 4. Formulate prompts
    messages = [
        {"role": "system", "content": VALIDATOR_SYSTEM_PROMPT},
        {"role": "user", "content": VALIDATOR_USER_TEMPLATE.format(
            files_data=files_data_str,
            review_comments=draft_comments_str
        )}
    ]

    try:
        # 5. Invoke LLM
        response = await llm.ainvoke(messages)
        llm_response_text = response.content
        
        # 6. Parse validated result
        parsed_result = clean_and_parse_json(llm_response_text)
        validated_comments = parsed_result.get("validated_comments", [])
    except Exception as e:
        print(f"Error in Validator Agent: {str(e)}")
        raise RuntimeError(f"Validator Agent execution failed: {str(e)}") from e

    # 7. Post-process: ensure all fields exist
    final_comments = []
    removed_count = len(state.get("review_comments", [])) - len(validated_comments)
    
    for comment in validated_comments:
        final_comments.append({
            "file_path": comment.get("file_path", "unknown"),
            "line_number": int(comment.get("line_number") or 1),
            "severity": comment.get("severity", "warning"),
            "category": comment.get("category", "logic"),
            "title": comment.get("title", "Review Comment"),
            "description": comment.get("description", "No description provided."),
            "suggestion": comment.get("suggestion", ""),
            "validation_status": comment.get("validation_status", "approved"),
            "validation_feedback": comment.get("validation_feedback", "Approved during audit check.")
        })

    duration = time.time() - start_time
    
    # 8. Append trace event
    trace_event = {
        "timestamp": datetime.now().isoformat(),
        "agent": "Validator Agent",
        "action": "Audit Comments",
        "message": f"Completed audit. Kept/refined {len(final_comments)} comments; removed {removed_count} weak comments.",
        "duration_seconds": round(duration, 2),
        "data": {
            "validated_comments_count": len(final_comments),
            "removed_comments_count": removed_count,
            "validated_comments": final_comments
        }
    }

    updated_trace = list(state.get("execution_trace", []))
    updated_trace.append(trace_event)

    return {
        "validated_comments": final_comments,
        "execution_trace": updated_trace
    }
