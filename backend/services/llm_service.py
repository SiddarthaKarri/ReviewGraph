import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI

# Load environment variables
load_dotenv()

def get_llm(provider: str = "default", temperature: float = 0.2) -> ChatOpenAI:
    """
    Initializes and returns an instance of the ChatOpenAI client.
    Supports 'gemini', 'groq', 'openai', and 'default' (resolves dynamically based on keys).
    """
    gemini_key = os.getenv("GEMINI_API_KEY")
    groq_key = os.getenv("GROQ_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")

    # Resolve provider dynamically if default is chosen
    resolved_provider = provider
    if provider == "default":
        if gemini_key:
            resolved_provider = "gemini"
        elif openai_key:
            resolved_provider = "openai"
        elif groq_key:
            resolved_provider = "groq"
        else:
            resolved_provider = "openai"

    if resolved_provider == "gemini":
        if gemini_key:
            api_key = gemini_key.strip()
            api_base = "https://generativelanguage.googleapis.com/v1beta/openai/"
            env_model = os.getenv("OPENAI_MODEL")
            if env_model and env_model.lower().startswith("gemini"):
                model_name = env_model
            else:
                model_name = "gemini-2.5-flash"
        else:
            # Fallback
            return get_llm(provider="openai", temperature=temperature)

    elif resolved_provider == "groq":
        if groq_key:
            api_key = groq_key.strip()
            api_base = "https://api.groq.com/openai/v1"
            model_name = os.getenv("GROQ_MODEL") or "llama-3.3-70b-versatile"
        else:
            # Fallback to gemini first then openai
            fallback_prov = "gemini" if gemini_key else "openai"
            return get_llm(provider=fallback_prov, temperature=temperature)

    else:  # openai
        api_key = openai_key.strip() if openai_key else None
        api_base = os.getenv("OPENAI_API_BASE") or "https://api.openai.com/v1"
        model_name = os.getenv("OPENAI_MODEL") or "gpt-4o-mini"

    if not api_key:
        print(f"WARNING: No API key found for provider '{resolved_provider}'. Graph runs might fail.")
        api_key = "dummy-key-for-local-development"

    return ChatOpenAI(
        api_key=api_key,
        base_url=api_base,
        model=model_name,
        temperature=temperature,
    )
