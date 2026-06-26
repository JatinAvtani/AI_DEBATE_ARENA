from typing import Literal

from pydantic import BaseModel, Field


AgentRole = Literal["pro", "against", "fact_checker", "judge"]


class Message(BaseModel):
    session_id: str
    agent_role: AgentRole
    content: str
    round_number: int


class FactCheckResult(BaseModel):
    claim: str
    verdict: Literal["true", "false", "unverified"]
    explanation: str


class DebaterScore(BaseModel):
    logic_score: int = Field(..., ge=1, le=10)
    rhetoric_score: int = Field(..., ge=1, le=10)
    evidence_score: int = Field(..., ge=1, le=10)
    feedback: str


class RoundScore(BaseModel):
    session_id: str
    round_number: int
    pro_score: DebaterScore
    against_score: DebaterScore
    winner: Literal["pro", "against", "tie"]


class DebateRoundResult(BaseModel):
    pro_argument: str
    against_argument: str
    fact_checks: list[FactCheckResult]
    score: RoundScore
