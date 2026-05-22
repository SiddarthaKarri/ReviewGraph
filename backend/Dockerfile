FROM python:3.11-slim

WORKDIR /app

# Install dependencies first to leverage Docker layer caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application code
COPY . .

# Expose FastAPI server port
EXPOSE 8000

# Set Python path to ensure imports resolve correctly
ENV PYTHONPATH=/app

# Start the uvicorn server
CMD ["python", "main.py"]
