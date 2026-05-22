import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Import routes
from routes.review import router as review_router

load_dotenv()

app = FastAPI(
    title="Autonomous Code Review Agent API",
    description="Multi-agent LangGraph system to perform automated, deep pull request reviews.",
    version="1.0.0"
)

# Configure CORS so the Next.js frontend can call our endpoints
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routers
app.include_router(review_router)

@app.get("/api/health")
async def health_check():
    """
    Simple server health-check API endpoint.
    """
    return {
        "status": "healthy",
        "service": "Autonomous Code Review Backend",
        "llm_model": os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    }

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    # We run uvicorn server on port 8000 (standard for local backend development)
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
