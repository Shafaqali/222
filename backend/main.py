#!/usr/bin/env python
"""
Run the FastAPI backend server
"""
import sys
from pathlib import Path

# Add the backend directory to sys.path
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

# Import and run server.py
from server import app
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
