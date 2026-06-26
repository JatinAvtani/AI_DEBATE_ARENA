from dotenv import load_dotenv
load_dotenv()

import uuid
from collections import Counter

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


from models import DebateRoundResult
from orchestrator import run_debate_round, run_debate_round_streaming


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class StartDebateRequest(BaseModel):
    topic: str
    num_rounds: int


class StartDebateResponse(BaseModel):
    session_id: str
    topic: str
    num_rounds: int


class RunRoundRequest(BaseModel):
    session_id: str
    topic: str
    round_number: int


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/debate/start")
async def start_debate(request: StartDebateRequest) -> StartDebateResponse:
    return StartDebateResponse(
        session_id=str(uuid.uuid4()),
        topic=request.topic,
        num_rounds=request.num_rounds,
    )


@app.post("/debate/round")
async def run_round(request: RunRoundRequest) -> DebateRoundResult:
    return await run_debate_round(
        topic=request.topic,
        round_number=request.round_number,
        session_id=request.session_id,
    )


@app.websocket("/debate/ws/{session_id}")
async def debate_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()
    try:
        data = await websocket.receive_json()
        topic = data["topic"]
        num_rounds = data["num_rounds"]

        previous_rounds = []
        for round_number in range(1, num_rounds + 1):
            await websocket.send_json({
                "type": "round_start",
                "round": round_number,
            })
            result = await run_debate_round_streaming(
                topic=topic,
                round_number=round_number,
                session_id=session_id,
                websocket=websocket,
                previous_rounds=previous_rounds
            )
            previous_rounds.append({
                "round": round_number,
                "pro": result.pro_argument,
                "against": result.against_argument,
                "winner": result.score.winner
            })
            await websocket.send_json({
                "type": "round_end",
                "round": round_number,
            })

        winners = [r["winner"] for r in previous_rounds]
        winner_count = Counter(winners)
        if winner_count.get("pro", 0) > winner_count.get("against", 0):
            overall_winner = "pro"
        elif winner_count.get("against", 0) > winner_count.get("pro", 0):
            overall_winner = "against"
        else:
            overall_winner = "tie"

        await websocket.send_json({
            "type": "overall_winner",
            "winner": overall_winner,
            "tally": dict(winner_count)
        })

        await websocket.send_json({"type": "debate_complete"})
    except WebSocketDisconnect:
        print(f"Client disconnected: {session_id}")
    except Exception as e:
        print(f"WebSocket error: {e}")
        await websocket.send_json({
            "type": "error",
            "message": str(e),
        })
    finally:
        await websocket.close()


@app.get("/suggest-topics")
async def suggest_topics():
    import asyncio
    from llm_clients import get_groq_response

    system = "You are a debate topic generator."
    user = """Generate exactly 3 interesting, controversial debate
topics. Return ONLY a JSON object like this:
{"topics": ["topic 1", "topic 2", "topic 3"]}
No markdown. No extra text. Topics should be short,
clear, and debatable."""

    raw = await get_groq_response(system, user)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    try:
        import json
        data = json.loads(raw)
        return data
    except Exception:
        return {"topics": [
            "AI will replace human creativity",
            "Remote work is better than office work",
            "Social media does more harm than good"
        ]}
