# Autonomous Code Review Agent

An automated, Senior Engineer-level code review pipeline that retrieves architectural context, generates logic checks, and audits generated recommendations. Built using a modular, beginner-friendly multi-agent orchestration architecture with **LangGraph**, **FastAPI**, and **Next.js**.

The system utilizes a hybrid model design—running **Google Gemini 2.5 Flash** for architectural mapping and audits, and **Groq (Llama-3.3-70B)** for deep coding logic verification—coupled with real-time telemetry streaming via Server-Sent Events (SSE).

---

## 📸 Application Demo & Preview

### 🖥️ Landing Configuration
Manage pull request triggers, intent descriptions, and API keys through a dark-themed settings panel:
![Landing Page](screenshots/screenshot_landing.png)

### ⚡ Live Agent Progress Stream
Observe LangGraph orchestrating nodes sequentially, emitting terminal progress logs and status updates in real-time:
![Running Flow](screenshots/screenshot_running.png)

### 📋 Review Workspace & Code Comments
Interact with inline code diffs, architecture maps, and validated comments showing severity ratings, recommendations, and auditor feedback:
![Review Workspace](screenshots/screenshot_comments.png)

---

## 🛠️ Hybrid Multi-Agent Architecture

```
                 +-----------------------+
                 |  Next.js Frontend UI  |
                 +-----------+-----------+
                             |
                   POST      |  GET (Server-Sent Events)
               /trigger      |  /stream/{task_id}
                             v
                 +-----------+-----------+
                 |  FastAPI Backend API  |
                 +-----------+-----------+
                             |
                             v
           +-----------------+-----------------+
           |     LangGraph Orchestrated Flow   |
           |                                   |
           |   [START]                         |
           |      |                            |
           |      v                            |
           |   Context Agent   --> [Gemini] Summarizes architectural impacts
           |      |                            |
           |      v                            |
           |   Review Agent    --> [Groq] Deep logic, bug & security review
           |      |                            |
           |      v                            |
           |   Validator Agent --> [Gemini] Audits draft comments for accuracy
           |      |                            |
           |      v                            |
           |    [END]                          |
           +-----------------------------------+
```

---

## ⚡ Tech Stack & Provider Choices

* **Frontend**: Next.js (App Router), Tailwind CSS, TypeScript, Lucide Icons, EventSource (SSE)
* **Backend**: FastAPI (Python), Uvicorn, LangGraph, LangChain
* **LLM Engines**:
  * **Google Gemini (`gemini-2.5-flash`)**: Handles high-context file summarization and strict validator logic audits.
  * **Groq (`llama-3.3-70b-versatile`)**: Executes lightning-fast line-by-line syntax, performance, and security checks (LPU acceleration).
  * **OpenAI (Fallback)**: Used automatically if other keys are not present.

---

## 📂 Folder Structure

```
.
├── backend/
│   ├── agents/            # Agents nodes (Context, Review, Validator)
│   ├── graph/             # State definitions and StateGraph compilation
│   ├── prompts/           # System and User modular prompt templates
│   ├── routes/            # FastAPI triggering and SSE stream endpoints
│   ├── services/          # LLM connection wrapper and GitHub API service
│   ├── utils/             # Unified diff parser and JSON cleaners
│   ├── Dockerfile
│   ├── main.py            # API Server Entry point
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/           # App router pages (Landing and Dashboard)
│   │   ├── components/    # Visual progress bars, terminal logs, comment cards
│   │   └── types/         # TypeScript type interfaces
│   ├── Dockerfile
│   └── package.json
├── screenshots/           # Application demo assets
├── docker-compose.yml
└── README.md
```

---

## 🚀 Getting Started (Local Setup)

### 1. Backend Setup

1. **Navigate to the backend folder**:
   ```bash
   cd backend
   ```

2. **Create a virtual environment and activate it**:
   * **Windows (PowerShell)**:
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   * **macOS/Linux**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install the dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up your environment variables**:
   Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in your API keys.
   ```env
   GEMINI_API_KEY=AIzaSy...
   GROQ_API_KEY=gsk_...
   # GITHUB_TOKEN=ghp_... (Optional, but highly recommended to avoid rate limits)
   ```

5. **Start the FastAPI backend**:
   ```bash
   python main.py
   ```
   The backend will run on `http://localhost:8000`.

---

### 2. Frontend Setup

1. **Navigate to the frontend folder**:
   ```bash
   cd ../frontend
   ```

2. **Install node dependencies**:
   ```bash
   npm install
   ```

3. **Start the Next.js development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

---

## 🐳 Run with Docker Compose

Ensure you have created `backend/.env` containing your keys, then run:

```bash
docker-compose up --build
```
This builds and launches:
* **Backend API**: `http://localhost:8000`
* **Next.js App**: `http://localhost:3000`

---

## 📖 Local Documentation

Detailed technical sheets are created locally on your workspace under the `.gitignore` excluded `docs/` folder:
* **[docs/detailed_architecture.md](docs/detailed_architecture.md)**: Full Mermaid node graphs, state schemas, and streaming flow outlines.
* **[docs/tech_stack.md](docs/tech_stack.md)**: Technical justifications for each framework and design choice.
* **[docs/resume_points.md](docs/resume_points.md)**: Specially tailored bullet points (2, 3, and 4 bullet versions) to list on your resume.
