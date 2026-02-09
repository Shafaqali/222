from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import json
import stripe

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# In-memory database for testing (replace with MongoDB later)
users = {}
developer_profiles = {}
tickets = {}
bids = {}
escrow_transactions = {}

# Setup
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
security = HTTPBearer()
stripe.api_key = os.getenv('STRIPE_SECRET_KEY')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str  # client, developer, admin

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DeveloperProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    skills: List[str] = []
    experience_level: str = "intermediate"  # junior, intermediate, senior, expert
    trust_score: float = 50.0
    availability: str = "available"  # available, busy, unavailable
    bio: str = ""
    hourly_rate: float = 50.0
    completed_projects: int = 0
    response_time: float = 2.0  # hours
    rating: float = 0.0
    total_ratings: int = 0

class DeveloperProfileUpdate(BaseModel):
    skills: Optional[List[str]] = None
    experience_level: Optional[str] = None
    availability: Optional[str] = None
    bio: Optional[str] = None
    hourly_rate: Optional[float] = None

class TicketCreate(BaseModel):
    title: str
    description: str
    budget: Optional[float] = None
    urgent: bool = False
    category: Optional[str] = None

class Ticket(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    client_name: str
    title: str
    description: str
    status: str = "open"  # open, clarifying, matched, in_progress, completed, cancelled
    complexity: Optional[str] = None  # low, medium, high
    category: Optional[str] = None
    budget: Optional[float] = None
    urgent: bool = False
    ai_analysis: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    assigned_developer_id: Optional[str] = None

class AIClarificationRequest(BaseModel):
    response: str

class BidCreate(BaseModel):
    ticket_id: str
    proposed_price: float
    proposed_timeline: str
    message: str

class Bid(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticket_id: str
    developer_id: str
    developer_name: str
    developer_trust_score: float
    proposed_price: float
    proposed_timeline: str
    message: str
    status: str = "pending"  # pending, accepted, rejected
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EscrowCreate(BaseModel):
    ticket_id: str
    bid_id: str
    amount: float

class EscrowTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticket_id: str
    bid_id: str
    client_id: str
    developer_id: str
    amount: float
    status: str = "pending"  # pending, held, released, refunded
    stripe_payment_intent_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MatchedDeveloper(BaseModel):
    developer_id: str
    name: str
    skills: List[str]
    trust_score: float
    experience_level: str
    hourly_rate: float
    match_score: float
    match_reason: str

# ============ HELPER FUNCTIONS ============

def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, os.getenv('JWT_SECRET'), algorithm="HS256")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, os.getenv('JWT_SECRET'), algorithms=["HS256"])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

async def ai_analyze_ticket(title: str, description: str) -> Dict[str, Any]:
    """Use Gemini AI to analyze the ticket and provide insights"""
    try:
        chat = LlmChat(
            api_key=os.getenv('GEMINI_API_KEY'),
            session_id=f"ticket_analysis_{uuid.uuid4()}",
            system_message="You are an AI assistant that analyzes technical problems and provides structured insights."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        prompt = f"""
Analyze this technical problem and provide a JSON response with the following structure:
{{
  "complexity": "low" | "medium" | "high",
  "category": "web_development" | "mobile_app" | "backend" | "devops" | "data_science" | "other",
  "estimated_hours": number,
  "required_skills": ["skill1", "skill2"],
  "root_cause_analysis": "Brief analysis of what might be the issue",
  "clarification_questions": ["question1?", "question2?"],
  "recommended_approach": "Brief recommendation"
}}

Problem Title: {title}
Problem Description: {description}

Provide ONLY the JSON response, no additional text.
"""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        # Parse AI response
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:-3]
        elif response_text.startswith("```"):
            response_text = response_text[3:-3]
        
        analysis = json.loads(response_text)
        return analysis
    except Exception as e:
        logging.error(f"AI analysis error: {e}")
        return {
            "complexity": "medium",
            "category": "other",
            "estimated_hours": 10,
            "required_skills": [],
            "root_cause_analysis": "Unable to analyze at this time",
            "clarification_questions": [],
            "recommended_approach": "Please provide more details"
        }

async def ai_match_developers(ticket: Dict, developers: List[Dict]) -> List[MatchedDeveloper]:
    """AI-powered developer matching with weighted scoring"""
    matched = []
    
    ai_analysis = ticket.get('ai_analysis', {})
    required_skills = set(ai_analysis.get('required_skills', []))
    complexity = ai_analysis.get('complexity', 'medium')
    
    for dev_data in developers:
        profile = await db.developer_profiles.find_one({"user_id": dev_data['id']}, {"_id": 0})
        if not profile or profile.get('availability') != 'available':
            continue
        
        dev_skills = set(profile.get('skills', []))
        
        # Skill match score (35%)
        skill_match = len(required_skills & dev_skills) / max(len(required_skills), 1)
        skill_score = skill_match * 0.35
        
        # Experience level score (15%)
        exp_map = {"junior": 0.5, "intermediate": 0.75, "senior": 0.9, "expert": 1.0}
        exp_score = exp_map.get(profile.get('experience_level', 'intermediate'), 0.75) * 0.15
        
        # Trust score (20%)
        trust_score = (profile.get('trust_score', 50) / 100) * 0.20
        
        # Availability (10%)
        availability_score = 0.10  # Always available in Phase 1
        
        # Past similar projects (10%) - simplified
        past_projects_score = min(profile.get('completed_projects', 0) / 10, 1.0) * 0.10
        
        # Response speed (10%)
        response_score = max(0, 1 - (profile.get('response_time', 2) / 24)) * 0.10
        
        total_score = skill_score + exp_score + trust_score + availability_score + past_projects_score + response_score
        
        matched.append(MatchedDeveloper(
            developer_id=dev_data['id'],
            name=dev_data['name'],
            skills=profile.get('skills', []),
            trust_score=profile.get('trust_score', 50),
            experience_level=profile.get('experience_level', 'intermediate'),
            hourly_rate=profile.get('hourly_rate', 50),
            match_score=round(total_score * 100, 2),
            match_reason=f"Matches {len(required_skills & dev_skills)} required skills"
        ))
    
    # Sort by match score
    matched.sort(key=lambda x: x.match_score, reverse=True)
    return matched[:10]

# ============ API ROUTES ============

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    print(f"Registering user: {user_data.email}")
    # Check if user exists
    for user in users.values():
        if user['email'] == user_data.email:
            print(f"User already exists: {user_data.email}")
            raise HTTPException(status_code=400, detail="Email already registered")

    # Hash password
    hashed_pw = pwd_context.hash(user_data.password)

    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )

    user_doc = user.model_dump()
    user_doc['password_hash'] = hashed_pw
    user_doc['created_at'] = user_doc['created_at'].isoformat()

    users[user.id] = user_doc
    print(f"User registered: {user.id}, {user_data.email}")

    # Create developer profile if role is developer
    if user_data.role == "developer":
        profile = DeveloperProfile(user_id=user.id)
        developer_profiles[user.id] = profile.model_dump()

    token = create_token(user.id, user.role)

    return {
        "token": token,
        "user": user.model_dump()
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = None
    for u in users.values():
        if u['email'] == credentials.email:
            user = u
            break
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not pwd_context.verify(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token(user['id'], user['role'])

    user_copy = {k: v for k, v in user.items() if k != 'password_hash'}

    return {
        "token": token,
        "user": user_copy
    }

@api_router.get("/auth/me")
async def get_me(current_user: Dict = Depends(get_current_user)):
    user_copy = {k: v for k, v in current_user.items() if k != 'password_hash'}
    return user_copy

@api_router.post("/tickets", response_model=Ticket)
async def create_ticket(ticket_data: TicketCreate, current_user: Dict = Depends(get_current_user)):
    if current_user['role'] != 'client':
        raise HTTPException(status_code=403, detail="Only clients can create tickets")
    
    # AI Analysis
    ai_analysis = await ai_analyze_ticket(ticket_data.title, ticket_data.description)
    
    ticket = Ticket(
        client_id=current_user['id'],
        client_name=current_user['name'],
        title=ticket_data.title,
        description=ticket_data.description,
        budget=ticket_data.budget,
        urgent=ticket_data.urgent,
        category=ticket_data.category or ai_analysis.get('category'),
        complexity=ai_analysis.get('complexity'),
        ai_analysis=ai_analysis,
        status="clarifying" if ai_analysis.get('clarification_questions') else "open"
    )
    
    ticket_doc = ticket.model_dump()
    ticket_doc['created_at'] = ticket_doc['created_at'].isoformat()
    
    await db.tickets.insert_one(ticket_doc)
    
    return ticket

@api_router.get("/tickets", response_model=List[Ticket])
async def get_tickets(current_user: Dict = Depends(get_current_user)):
    if current_user['role'] == 'client':
        tickets = await db.tickets.find({"client_id": current_user['id']}, {"_id": 0}).to_list(1000)
    elif current_user['role'] == 'developer':
        # Show open tickets or tickets assigned to this developer
        tickets = await db.tickets.find(
            {"$or": [
                {"status": {"$in": ["open", "clarifying"]}},
                {"assigned_developer_id": current_user['id']}
            ]},
            {"_id": 0}
        ).to_list(1000)
    else:  # admin
        tickets = await db.tickets.find({}, {"_id": 0}).to_list(1000)
    
    for ticket in tickets:
        if isinstance(ticket.get('created_at'), str):
            ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
    
    return tickets

@api_router.get("/tickets/{ticket_id}", response_model=Ticket)
async def get_ticket(ticket_id: str, current_user: Dict = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if isinstance(ticket.get('created_at'), str):
        ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
    
    return ticket

@api_router.get("/developers/match/{ticket_id}", response_model=List[MatchedDeveloper])
async def match_developers(ticket_id: str, current_user: Dict = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Get all developers
    developers = await db.users.find({"role": "developer"}, {"_id": 0}).to_list(1000)
    
    matched = await ai_match_developers(ticket, developers)
    
    return matched

@api_router.get("/developers", response_model=List[Dict])
async def get_developers():
    developers = await db.users.find({"role": "developer"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    for dev in developers:
        profile = await db.developer_profiles.find_one({"user_id": dev['id']}, {"_id": 0})
        dev['profile'] = profile
    
    return developers

@api_router.get("/developers/profile")
async def get_my_profile(current_user: Dict = Depends(get_current_user)):
    if current_user['role'] != 'developer':
        raise HTTPException(status_code=403, detail="Only developers have profiles")

    profile = await db.developer_profiles.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not profile:
        # Create default profile if it doesn't exist
        profile = DeveloperProfile(user_id=current_user['id'])
        await db.developer_profiles.insert_one(profile.model_dump())
        profile = profile.model_dump()
    return profile

@api_router.put("/developers/profile")
async def update_profile(profile_data: DeveloperProfileUpdate, current_user: Dict = Depends(get_current_user)):
    if current_user['role'] != 'developer':
        raise HTTPException(status_code=403, detail="Only developers can update profile")

    update_data = {k: v for k, v in profile_data.model_dump().items() if v is not None}

    if update_data:
        if current_user['id'] not in developer_profiles:
            developer_profiles[current_user['id']] = DeveloperProfile(user_id=current_user['id']).model_dump()
        developer_profiles[current_user['id']].update(update_data)

    profile = developer_profiles.get(current_user['id'])
    return profile

@api_router.post("/bids", response_model=Bid)
async def create_bid(bid_data: BidCreate, current_user: Dict = Depends(get_current_user)):
    if current_user['role'] != 'developer':
        raise HTTPException(status_code=403, detail="Only developers can submit bids")
    
    profile = await db.developer_profiles.find_one({"user_id": current_user['id']}, {"_id": 0})
    
    bid = Bid(
        ticket_id=bid_data.ticket_id,
        developer_id=current_user['id'],
        developer_name=current_user['name'],
        developer_trust_score=profile.get('trust_score', 50) if profile else 50,
        proposed_price=bid_data.proposed_price,
        proposed_timeline=bid_data.proposed_timeline,
        message=bid_data.message
    )
    
    bid_doc = bid.model_dump()
    bid_doc['created_at'] = bid_doc['created_at'].isoformat()
    
    await db.bids.insert_one(bid_doc)
    
    return bid

@api_router.get("/bids/ticket/{ticket_id}", response_model=List[Bid])
async def get_ticket_bids(ticket_id: str):
    bids = await db.bids.find({"ticket_id": ticket_id}, {"_id": 0}).to_list(1000)
    
    for bid in bids:
        if isinstance(bid.get('created_at'), str):
            bid['created_at'] = datetime.fromisoformat(bid['created_at'])
    
    return bids

@api_router.post("/escrow/create", response_model=EscrowTransaction)
async def create_escrow(escrow_data: EscrowCreate, current_user: Dict = Depends(get_current_user)):
    if current_user['role'] != 'client':
        raise HTTPException(status_code=403, detail="Only clients can create escrow")
    
    # Get bid details
    bid = await db.bids.find_one({"id": escrow_data.bid_id}, {"_id": 0})
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found")
    
    # Create Stripe PaymentIntent (test mode)
    try:
        payment_intent = stripe.PaymentIntent.create(
            amount=int(escrow_data.amount * 100),  # Convert to cents
            currency="usd",
            metadata={"ticket_id": escrow_data.ticket_id, "bid_id": escrow_data.bid_id}
        )
    except Exception as e:
        logging.error(f"Stripe error: {e}")
        payment_intent = {"id": f"pi_test_{uuid.uuid4().hex[:20]}"}
    
    escrow = EscrowTransaction(
        ticket_id=escrow_data.ticket_id,
        bid_id=escrow_data.bid_id,
        client_id=current_user['id'],
        developer_id=bid['developer_id'],
        amount=escrow_data.amount,
        status="held",
        stripe_payment_intent_id=payment_intent.get('id')
    )
    
    escrow_doc = escrow.model_dump()
    escrow_doc['created_at'] = escrow_doc['created_at'].isoformat()
    
    await db.escrow_transactions.insert_one(escrow_doc)
    
    # Update ticket and bid status
    await db.tickets.update_one(
        {"id": escrow_data.ticket_id},
        {"$set": {"status": "in_progress", "assigned_developer_id": bid['developer_id']}}
    )
    await db.bids.update_one({"id": escrow_data.bid_id}, {"$set": {"status": "accepted"}})
    
    return escrow

@api_router.post("/escrow/{escrow_id}/release")
async def release_escrow(escrow_id: str, current_user: Dict = Depends(get_current_user)):
    escrow = await db.escrow_transactions.find_one({"id": escrow_id}, {"_id": 0})
    if not escrow:
        raise HTTPException(status_code=404, detail="Escrow not found")
    
    if current_user['role'] not in ['client', 'admin']:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    # Update escrow status
    await db.escrow_transactions.update_one(
        {"id": escrow_id},
        {"$set": {"status": "released"}}
    )
    
    # Update ticket status
    await db.tickets.update_one(
        {"id": escrow['ticket_id']},
        {"$set": {"status": "completed"}}
    )
    
    # Update developer stats
    await db.developer_profiles.update_one(
        {"user_id": escrow['developer_id']},
        {
            "$inc": {"completed_projects": 1},
            "$set": {"trust_score": 85.0}  # Simplified for Phase 1
        }
    )
    
    return {"message": "Payment released successfully"}

@api_router.get("/admin/analytics")
async def get_analytics(current_user: Dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admin only")
    
    total_tickets = await db.tickets.count_documents({})
    total_developers = await db.users.count_documents({"role": "developer"})
    total_clients = await db.users.count_documents({"role": "client"})
    
    # Get tickets by status
    tickets_by_status = {}
    for status in ["open", "clarifying", "matched", "in_progress", "completed"]:
        count = await db.tickets.count_documents({"status": status})
        tickets_by_status[status] = count
    
    # Get average budget
    tickets = await db.tickets.find({"budget": {"$exists": True, "$ne": None}}, {"_id": 0, "budget": 1}).to_list(1000)
    avg_budget = sum(t.get('budget', 0) for t in tickets) / max(len(tickets), 1)
    
    return {
        "total_tickets": total_tickets,
        "total_developers": total_developers,
        "total_clients": total_clients,
        "tickets_by_status": tickets_by_status,
        "average_budget": round(avg_budget, 2)
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3003"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()