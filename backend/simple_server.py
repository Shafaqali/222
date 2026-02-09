from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext
import jwt
import json
from datetime import datetime, timezone, timedelta
from pathlib import Path
import uuid
import os

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Initialize app
app = FastAPI(
    title="SolveX AI API",
    description="Backend API for SolveX AI",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Simple JSON file storage (replacing MongoDB)
DB_FILE = ROOT_DIR / "db.json"

def load_db():
    """Load database from JSON file"""
    if DB_FILE.exists():
        with open(DB_FILE, 'r') as f:
            return json.load(f)
    return {
        "users": [],
        "developers": [],
        "tickets": [],
        "bids": []
    }

def save_db(data):
    """Save database to JSON file"""
    with open(DB_FILE, 'w') as f:
        json.dump(data, f, indent=2)

# Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TicketCreate(BaseModel):
    title: str
    description: str
    budget: float = None
    urgent: bool = False
    category: str = None

# Helper Functions
def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, "your-secret-key", algorithm="HS256")

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, "your-secret-key", algorithms=["HS256"])
        db = load_db()
        user = next((u for u in db["users"] if u["id"] == payload["user_id"]), None)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

# Routes
@app.get("/health")
async def health_check():
    return {"status": "ok", "message": "Server is running"}

@app.get("/")
async def root():
    return {"message": "Welcome to SolveX AI API", "version": "1.0.0"}

@app.post("/api/auth/register")
async def register(user_data: UserCreate):
    db = load_db()
    
    # Check if email exists
    if any(u["email"] == user_data.email for u in db["users"]):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_pw = pwd_context.hash(user_data.password)
    
    user = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "role": user_data.role,
        "password_hash": hashed_pw,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    db["users"].append(user)
    save_db(db)
    
    # Create developer profile if needed
    if user_data.role == "developer":
        db["developers"].append({
            "user_id": user_id,
            "skills": [],
            "trust_score": 50,
            "completed_projects": 0
        })
        save_db(db)
    
    token = create_token(user_id, user_data.role)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "role": user_data.role
        }
    }

@app.post("/api/auth/login")
async def login(credentials: UserLogin):
    db = load_db()
    
    user = next((u for u in db["users"] if u["email"] == credentials.email), None)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not pwd_context.verify(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"]
        }
    }

@app.get("/api/auth/me")
async def get_me(current_user = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "email": current_user["email"],
        "name": current_user["name"],
        "role": current_user["role"]
    }

@app.post("/api/tickets")
async def create_ticket(ticket_data: TicketCreate, current_user = Depends(get_current_user)):
    if current_user["role"] != "client":
        raise HTTPException(status_code=403, detail="Only clients can create tickets")
    
    db = load_db()
    
    ticket = {
        "id": str(uuid.uuid4()),
        "client_id": current_user["id"],
        "client_name": current_user["name"],
        "title": ticket_data.title,
        "description": ticket_data.description,
        "budget": ticket_data.budget,
        "urgent": ticket_data.urgent,
        "category": ticket_data.category or "general",
        "status": "open",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    db["tickets"].append(ticket)
    save_db(db)
    
    return ticket

@app.get("/api/tickets")
async def get_tickets(current_user = Depends(get_current_user)):
    db = load_db()
    
    if current_user["role"] == "client":
        return [t for t in db["tickets"] if t["client_id"] == current_user["id"]]
    elif current_user["role"] == "developer":
        return [t for t in db["tickets"] if t["status"] in ["open", "clarifying"]]
    else:  # admin
        return db["tickets"]

@app.get("/api/developers")
async def get_developers(current_user = Depends(get_current_user)):
    db = load_db()
    devs = [u for u in db["users"] if u["role"] == "developer"]
    return [{"id": d["id"], "name": d["name"], "email": d["email"]} for d in devs]

@app.get("/api/admin/analytics")
async def get_analytics(current_user = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    db = load_db()
    
    return {
        "total_tickets": len(db["tickets"]),
        "total_developers": len([u for u in db["users"] if u["role"] == "developer"]),
        "total_clients": len([u for u in db["users"] if u["role"] == "client"]),
        "total_users": len(db["users"])
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "simple_server:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
