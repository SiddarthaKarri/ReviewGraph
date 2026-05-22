import json
import re
from typing import Dict, Any

def clean_and_parse_json(text: str) -> Dict[str, Any]:
    """
    Cleans markdown wrappers and extracts a JSON object from text.
    Handles ```json ... ``` blocks and raw JSON text.
    """
    if not text:
        return {}
        
    cleaned = text.strip()
    
    # 1. Try direct loading
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass
        
    # 2. Extract content inside ```json ... ``` or ``` ... ```
    code_block_pattern = r"```(?:json)?\s*([\s\S]*?)\s*```"
    match = re.search(code_block_pattern, cleaned)
    if match:
        block_content = match.group(1).strip()
        try:
            return json.loads(block_content)
        except json.JSONDecodeError:
            pass
            
    # 3. Fallback: Search for the first '{' and last '}'
    braces_pattern = r"(\{[\s\S]*\})"
    match_braces = re.search(braces_pattern, cleaned)
    if match_braces:
        braces_content = match_braces.group(1).strip()
        try:
            return json.loads(braces_content)
        except json.JSONDecodeError as e:
            # Provide descriptive error
            raise ValueError(f"Extracted block failed to parse as JSON. Error: {str(e)}\nContent: {braces_content}")
            
    raise ValueError(f"Could not find any JSON structure in LLM response: {text[:200]}...")
