# POC Assignment: Human-In-The-Loop Customer Support AI Assistant

This repository holds an end-to-end Proof of Concept (POC) demonstrating an intelligent support co-pilot application. The system processes incoming customer support text queries, matches them against a bounded knowledge baseline to prevent model hallucinations, and generates editable responses inside a workspace that keeps human operators strictly in control.

## Core Engineering Features Implemented
1. **Human-in-the-Loop Architecture:** Agents can freely review, completely alter, rewrite, or reject AI outputs before any message leaves the network boundary.
2. **Anti-Hallucination Grounding Guardrail:** Prompts are anchored into strict facts contexts. The model is explicitly barred from making up corporate rules or custom timelines.
3. **Data Safety Compliance:** The solution operates entirely on de-identified, open synthetic customer care datasets, containing absolutely zero PII or protected health attributes.

---

## Local Development Setup & Execution

The application is built to run entirely on baseline development hardware using standard, free open-source packages.

### 1. Backend API (FastAPI) Setup
Ensure you have Python 3.9+ installed on your computer.

```bash
# Navigate to the backend directory
cd backend

# Install necessary libraries
pip install fastapi uvicorn requests pydantic

# Launch the server locally
uvicorn app:app --reload --host 127.0.0.1 --port 8000