import time
from datetime import datetime
from typing import Dict, Any
from graph.state import AgentState
from services.llm_service import get_llm
from prompts.context_prompts import CONTEXT_SYSTEM_PROMPT, CONTEXT_USER_TEMPLATE
from utils.json_helper import clean_and_parse_json

async def context_agent(state: AgentState) -> Dict[str, Any]:
    """
    Context Agent: Reads the pull request files and intent description.
    Maps out system architecture impacts, dependencies, and creates a high-level summary.
    """
    start_time = time.time()
    
    # 1. Format the file modifications data for the LLM prompt
    files_summary_list = []
    for f in state.get("changed_files", []):
        files_summary_list.append(
            f"File: {f['filepath']}\n"
            f"Status: {f['status']}\n"
            f"Additions: +{f['additions']}, Deletions: -{f['deletions']}\n"
            f"Diff:\n{f['patch']}\n"
            f"---"
        )
    files_data_str = "\n".join(files_summary_list) if files_summary_list else "No changed files."

    # 2. Get standard LLM client
    llm = get_llm(provider="gemini", temperature=0.1)

    # 3. Create prompt message pair
    messages = [
        {"role": "system", "content": CONTEXT_SYSTEM_PROMPT},
        {"role": "user", "content": CONTEXT_USER_TEMPLATE.format(
            pr_description=state.get("pr_description", ""),
            files_data=files_data_str
        )}
    ]

    try:
        # 4. Invoke LLM
        response = await llm.ainvoke(messages)
        llm_response_text = response.content
        
        # 5. Clean and parse JSON output
        parsed_context = clean_and_parse_json(llm_response_text)
    except Exception as e:
        print(f"Error in Context Agent: {str(e)}")
        raise RuntimeError(f"Context Agent execution failed: {str(e)}") from e

    # 6. Calculate execution duration
    duration = time.time() - start_time
    
    # 7. Append log trace event
    trace_event = {
        "timestamp": datetime.now().isoformat(),
        "agent": "Context Agent",
        "action": "Analyze Architecture",
        "message": f"Successfully mapped architectural context. Found {len(parsed_context.get('impacts', []))} system impacts.",
        "duration_seconds": round(duration, 2),
        "data": parsed_context
    }

    # Retrieve existing trace list and append
    updated_trace = list(state.get("execution_trace", []))
    updated_trace.append(trace_event)

    # Return updated fields (LangGraph merges these back into shared state)
    return {
        "code_context": parsed_context,
        "execution_trace": updated_trace
    }
