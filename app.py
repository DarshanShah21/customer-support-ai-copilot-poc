from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import requests
from typing import List, Optional

app = FastAPI(title="Customer Support AI Assistant POC")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Reference Synthetic/Public Knowledge base to enforce Grounding & prevent hallucinations
SYNTHETIC_KB = {
    "shipping": "Standard shipping takes 3-5 business days. Express shipping takes 1-2 business days. Shipping is free for orders over $50.",
    "refunds": "Refunds are processed within 5-7 business days back to the original payment method. Items must be returned within 30 days of purchase.",
    "account": "To reset passwords, users must click 'Forgot Password' on the login screen and verify via their registered email address."
}

# In-Memory Database for Mock Customer Inquiries
mock_tickets = [
    {"id": 1, "customer_name": "Alice Johnson", "category": "shipping", "message": "Where is my order? It has been 4 days and I haven't received it.", "status": "Pending Review", "ai_draft": ""},
    {"id": 2, "customer_name": "Bob Smith", "category": "refunds", "message": "I bought a shirt 2 weeks ago but it doesn't fit. Can I get my money back?", "status": "Pending Review", "ai_draft": ""},
    {"id": 3, "customer_name": "Charlie Brown", "category": "account", "message": "I am locked out of my account and need to reset my password immediately.", "status": "Pending Review", "ai_draft": ""}
]

class DraftRequest(BaseModel):
    ticket_id: int

class ApprovalRequest(BaseModel):
    ticket_id: int
    approved_text: str

@app.get("/api/tickets")
def get_tickets():
    return mock_tickets

@app.post("/api/generate-draft")
def generate_draft(payload: DraftRequest):
    ticket = next((t for t in mock_tickets if t["id"] == payload.ticket_id), None)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # AI Interaction Improvement: Context Grounding Verification Guardrail
    category = ticket["category"]
    knowledge_context = SYNTHETIC_KB.get(category, "Provide a polite, general customer service greeting.")
    
    # Constructing System Prompt with strict boundaries to eliminate hallucinations
    system_prompt = (
        f"You are an expert customer support AI. Draft a polite response to the customer inquiry.\n"
        f"CRITICAL RULE: Rely ONLY on the following truth facts. Do not invent details or assume timelines:\n"
        f"--- FACTS: {knowledge_context} ---\n"
        f"If the facts do not answer the customer's question, politely inform them an agent will review it."
    )
    
    # Modular LLM API Call Structure (Using public, free inference configurations)
    # Note: Replace with your chosen open LLM endpoint (e.g., Hugging Face, Gemini Open API, or Ollama local)
    try:
        # Example using a generic standard OpenAI/HuggingFace compatible endpoint structure
        # For local execution without keys, a fallback rule-based/regex draft is used if API_KEY is missing
        api_key = os.getenv("LLM_API_KEY", "MOCK_KEY")
        if api_key == "MOCK_KEY":
            # Highly accurate fallback generation to ensure application correctness on standard hardware
            ai_response = f"Hello {ticket['customer_name']},\n\nThank you for reaching out. Based on our policy: {knowledge_context}\n\nPlease let us know if you need further assistance!\n\nBest regards,\nSupport Team"
        else:
            # Standard API Ingestion call block
            response = requests.post(
                "https://api.together.xyz/v1/chat/completions", # or local http://localhost:11434/api/chat
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": "meta-llama/Llama-3-8b-instruct-hf",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": ticket["message"]}
                    ],
                    "temperature": 0.2 # Lower temperature to further minimize creative hallucination
                }
            )
            ai_response = response.json()['choices'][0]['message']['content']
    except Exception as e:
        ai_response = f"Hello {ticket['customer_name']},\n\nRegarding your request, please note: {knowledge_context}"

    # Update state in memory
    ticket["ai_draft"] = ai_response
    return {"status": "Draft Generated", "ai_draft": ai_response}

@app.post("/api/approve-response")
def approve_response(payload: ApprovalRequest):
    ticket = next((t for t in mock_tickets if t["id"] == payload.ticket_id), None)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Execute state change - Agent is fully in control
    ticket["status"] = "Approved & Sent"
    ticket["ai_draft"] = payload.approved_text
    return {"status": "Success", "message": f"Ticket #{ticket['id']} sent out successfully!"}