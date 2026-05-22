import re
import os
import httpx
from typing import Dict, Any, List, Optional, Tuple
from dotenv import load_dotenv

load_dotenv()

def parse_pr_url(url: str) -> Optional[Tuple[str, str, int]]:
    """
    Parses a GitHub Pull Request URL.
    Example: https://github.com/octocat/Hello-World/pull/42
    Returns: (owner, repo, pr_number) or None if invalid.
    """
    pattern = r"github\.com/([^/]+)/([^/]+)/pull/(\d+)"
    match = re.search(pattern, url)
    if match:
        owner = match.group(1)
        repo = match.group(2)
        pr_number = int(match.group(3))
        return owner, repo, pr_number
    return None

async def fetch_pr_details(pr_url: str, personal_token: Optional[str] = None) -> Dict[str, Any]:
    """
    Fetches Pull Request metadata, the list of changed files, and the full unified diff.
    Supports token override from the client, fallback to GITHUB_TOKEN environment variable.
    """
    parsed = parse_pr_url(pr_url)
    if not parsed:
        raise ValueError(f"Invalid GitHub Pull Request URL: {pr_url}")

    owner, repo, pr_number = parsed
    
    # Resolve authorization headers
    token = personal_token or os.getenv("GITHUB_TOKEN")
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }
    # Only send token if it's populated and not a placeholder
    if token and token.strip() and not token.strip().startswith("your_"):
        headers["Authorization"] = f"Bearer {token.strip()}"

    async with httpx.AsyncClient(timeout=15.0) as client:
        # 1. Fetch main PR info (title, body/description)
        pr_api_url = f"https://api.github.com/repos/{owner}/{repo}/pulls/{pr_number}"
        try:
            pr_response = await client.get(pr_api_url, headers=headers)
            pr_response.raise_for_status()
            pr_data = pr_response.json()
        except httpx.HTTPStatusError as e:
            # Handle rate-limiting or bad credentials
            status = e.response.status_code
            if status == 404:
                raise ValueError("Pull Request not found. Verify if repository is private and requires a GITHUB_TOKEN.")
            elif status == 403 or status == 401:
                raise ValueError("GitHub API authorization failed. Please check your GITHUB_TOKEN.")
            else:
                raise ValueError(f"GitHub API Error ({status}): {e.response.text}")
        except Exception as e:
            raise ValueError(f"Failed to connect to GitHub API: {str(e)}")

        pr_title = pr_data.get("title", "")
        pr_body = pr_data.get("body", "") or "No description provided."

        # 2. Fetch the changed files
        files_url = f"{pr_api_url}/files"
        files_response = await client.get(files_url, headers=headers)
        files_response.raise_for_status()
        files_data = files_response.json()

        changed_files = []
        for file in files_data:
            filename = file.get("filename", "")
            status = file.get("status", "modified") # e.g. modified, added, deleted
            additions = file.get("additions", 0)
            deletions = file.get("deletions", 0)
            patch = file.get("patch", "") # The unified diff code block for this file
            raw_url = file.get("raw_url", "")

            # Attempt to fetch full content of the file (optional, useful for context)
            content = ""
            if status != "removed" and raw_url:
                try:
                    # We can fetch file contents. Use authorization headers for private repos.
                    content_resp = await client.get(raw_url, headers=headers)
                    if content_resp.status_code == 200:
                        content = content_resp.text
                except Exception:
                    # If we fail to fetch full file content, we just fall back to empty content
                    content = ""

            changed_files.append({
                "filepath": filename,
                "status": status,
                "additions": additions,
                "deletions": deletions,
                "patch": patch,
                "content": content
            })

        # 3. Fetch raw unified diff text (using diff media type header)
        diff_headers = headers.copy()
        diff_headers["Accept"] = "application/vnd.github.v3.diff"
        diff_response = await client.get(pr_api_url, headers=diff_headers)
        diff_response.raise_for_status()
        raw_diff = diff_response.text

        return {
            "title": pr_title,
            "description": f"Title: {pr_title}\n\nDescription:\n{pr_body}",
            "changed_files": changed_files,
            "raw_diff": raw_diff
        }
