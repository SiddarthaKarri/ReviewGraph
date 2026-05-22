import re
from typing import Dict, Any, List

def parse_unified_diff(diff_text: str) -> List[Dict[str, Any]]:
    """
    Parses a raw unified diff string into a structured list of changes.
    This enables users to paste git diffs directly into the UI.
    """
    if not diff_text or not diff_text.strip():
        return []

    # Split the diff by the standard "diff --git" marker
    file_chunks = re.split(r'^diff --git ', diff_text, flags=re.MULTILINE)
    
    parsed_files = []
    
    for chunk in file_chunks:
        if not chunk.strip():
            continue
            
        lines = chunk.splitlines()
        
        # Identify the file paths from headers
        # e.g., "--- a/src/main.py" and "+++ b/src/main.py"
        filepath = "unknown_file"
        status = "modified"
        
        a_path_match = re.search(r'^--- (?:a/|/dev/null)(.+)$', chunk, re.MULTILINE)
        b_path_match = re.search(r'^\+\+\+ (?:b/|/dev/null)(.+)$', chunk, re.MULTILINE)
        
        if b_path_match:
            b_path = b_path_match.group(1).strip()
            if b_path != "null":
                filepath = b_path
        elif a_path_match:
            a_path = a_path_match.group(1).strip()
            if a_path != "null":
                filepath = a_path

        # Determine file status
        if "new file mode" in chunk:
            status = "added"
        elif "deleted file mode" in chunk:
            status = "removed"
            
        # Count additions and deletions
        additions = 0
        deletions = 0
        patch_lines = []
        
        # Start reading lines after the file header metadata (e.g. index, ---, +++)
        in_hunk = False
        for line in lines:
            if line.startswith("@@ "):
                in_hunk = True
                
            if in_hunk:
                patch_lines.append(line)
                if line.startswith("+") and not line.startswith("+++"):
                    additions += 1
                elif line.startswith("-") and not line.startswith("---"):
                    deletions += 1
        
        patch_content = "\n".join(patch_lines)
        
        parsed_files.append({
            "filepath": filepath,
            "status": status,
            "additions": additions,
            "deletions": deletions,
            "patch": patch_content,
            "content": "" # We don't have full file context for raw diff uploads, only the patch
        })
        
    return parsed_files
