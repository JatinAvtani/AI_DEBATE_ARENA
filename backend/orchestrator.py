import json

from fastapi import WebSocket

from models import DebateRoundResult, FactCheckResult, RoundScore
from llm_clients import get_gemini_response, get_groq_response, stream_groq_response


def _strip_markdown_code_block(raw: str) -> str:
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return raw.strip()


async def run_debate_round(topic: str, round_number: int, session_id: str) -> DebateRoundResult:
    pro_system = (
        "You are a professional debater arguing FOR the following topic. "
        "Be concise, make 2-3 strong points. Max 150 words."
    )
    pro_user = f"Topic: {topic}. This is round {round_number}."
    pro_argument = await get_groq_response(pro_system, pro_user)

    against_system = (
        "You are a professional debater arguing AGAINST the following topic. "
        "Be concise, directly counter the Pro's points. Max 150 words."
    )
    against_user = f"Topic: {topic}. Pro's argument: {pro_argument}"
    against_argument = await get_groq_response(against_system, against_user)

    fact_checker_system = (
        "You are a fact checker. Analyse both arguments and identify "
        "any factual claims. Return ONLY a JSON array of objects with keys: "
        "claim, verdict (true/false/unverified), explanation. No markdown."
    )
    fact_checker_user = f"Pro: {pro_argument}\nAgainst: {against_argument}"
    fact_check_raw = _strip_markdown_code_block(
        await get_gemini_response(fact_checker_system, fact_checker_user)
    )
    try:
        fact_checks = [FactCheckResult(**item) for item in json.loads(fact_check_raw)]
    except Exception:
        fact_checks = []

    judge_system = (
        "You are a debate judge. Score the Pro and Against debaters separately. "
        "You will be provided with a Fact-Check Report; if a debater's claim is marked FALSE, "
        "you MUST significantly lower their specific evidence_score.\n"
        "Finally, review the scores you assigned and use your core knowledge of the debate "
        "to declare a winner. The winner should generally have the higher total score, "
        "unless a critical flaw in their argument justifies an upset.\n"
        "Return ONLY a JSON object with keys: pro_score (object with logic_score, rhetoric_score, evidence_score 1-10, feedback 1-sentence string), "
        "against_score (same), winner (pro/against/tie). "
        "No markdown."
    )
    
    fact_check_summary = "\n".join([
        f"- Claim: '{fc.claim}' | Verdict: {fc.verdict.upper()} | Explanation: {fc.explanation}" 
        for fc in fact_checks
    ]) if fact_checks else "No factual claims detected."

    judge_user = f"Topic: {topic}\nPro: {pro_argument}\nAgainst: {against_argument}\n\nFact-Check Report:\n{fact_check_summary}"
    judge_raw = _strip_markdown_code_block(
        await get_gemini_response(judge_system, judge_user)
    )
    try:
        score_data = json.loads(judge_raw)
        score_data["session_id"] = session_id
        score_data["round_number"] = round_number
        if "judge_feedback" in score_data:
            del score_data["judge_feedback"]
        if "feedback" not in score_data.get("pro_score", {}):
            score_data.setdefault("pro_score", {})["feedback"] = "No feedback provided."
        if "feedback" not in score_data.get("against_score", {}):
            score_data.setdefault("against_score", {})["feedback"] = "No feedback provided."
        score = RoundScore(**score_data)
    except Exception:
        score = RoundScore(
            session_id=session_id,
            round_number=round_number,
            pro_score={"logic_score": 1, "rhetoric_score": 1, "evidence_score": 1, "feedback": "Parsing error"},
            against_score={"logic_score": 1, "rhetoric_score": 1, "evidence_score": 1, "feedback": "Parsing error"},
            winner="tie",
        )

    return DebateRoundResult(
        pro_argument=pro_argument,
        against_argument=against_argument,
        fact_checks=fact_checks,
        score=score,
    )


async def run_debate_round_streaming(
    topic: str,
    round_number: int,
    session_id: str,
    websocket: WebSocket,
    previous_rounds: list[dict] = [],
) -> DebateRoundResult:
    pro_system = (
        "You are a professional debater arguing FOR the following topic. "
        "Be concise, make 2-3 strong points. Max 150 words."
    )
    if previous_rounds:
        history = "\n".join([
            f"Round {r['round']}: Pro said: {r['pro'][:200]}... Against said: {r['against'][:200]}..."
            for r in previous_rounds
        ])
        pro_user = f"Topic: {topic}. This is round {round_number}. Previous rounds:\n{history}\nNow make your round {round_number} argument, building on previous points."
    else:
        pro_user = f"Topic: {topic}. This is round {round_number}."

    pro_argument = ""
    async for chunk in stream_groq_response(pro_system, pro_user):
        pro_argument += chunk
        await websocket.send_json({
            "type": "pro_chunk",
            "content": chunk,
            "round": round_number,
        })

    against_system = (
        "You are a professional debater arguing AGAINST the following topic. "
        "Be concise, directly counter the Pro's points. Max 150 words."
    )
    if previous_rounds:
        against_user = f"Topic: {topic}. Round {round_number}. Previous rounds:\n{history}\nPro's current argument: {pro_argument}\nNow counter directly, referencing earlier points."
    else:
        against_user = f"Topic: {topic}. Pro's argument: {pro_argument}"

    against_argument = ""
    async for chunk in stream_groq_response(against_system, against_user):
        against_argument += chunk
        await websocket.send_json({
            "type": "against_chunk",
            "content": chunk,
            "round": round_number,
        })

    fact_checker_system = (
        "You are a fact checker. Analyse both arguments and identify "
        "any factual claims. Return ONLY a JSON array of objects with keys: "
        "claim, verdict (true/false/unverified), explanation. No markdown."
    )
    fact_checker_user = f"Pro: {pro_argument}\nAgainst: {against_argument}"
    fact_check_raw = _strip_markdown_code_block(
        await get_gemini_response(fact_checker_system, fact_checker_user)
    )
    try:
        fact_checks = [FactCheckResult(**item) for item in json.loads(fact_check_raw)]
    except Exception:
        fact_checks = []

    await websocket.send_json({
        "type": "fact_checks",
        "data": [f.model_dump() for f in fact_checks],
        "round": round_number,
    })

    judge_system = (
        "You are a debate judge. Score the Pro and Against debaters separately. "
        "You will be provided with a Fact-Check Report; if a debater's claim is marked FALSE, "
        "you MUST significantly lower their specific evidence_score.\n"
        "Finally, review the scores you assigned and use your core knowledge of the debate "
        "to declare a winner. The winner should generally have the higher total score, "
        "unless a critical flaw in their argument justifies an upset.\n"
        "Return ONLY a JSON object with keys: pro_score (object with logic_score, rhetoric_score, evidence_score 1-10, feedback 1-sentence string), "
        "against_score (same), winner (pro/against/tie). "
        "No markdown."
    )
    
    fact_check_summary = "\n".join([
        f"- Claim: '{fc.claim}' | Verdict: {fc.verdict.upper()} | Explanation: {fc.explanation}" 
        for fc in fact_checks
    ]) if fact_checks else "No factual claims detected."

    judge_user = f"Topic: {topic}\nPro: {pro_argument}\nAgainst: {against_argument}\n\nFact-Check Report:\n{fact_check_summary}"
    judge_raw = _strip_markdown_code_block(
        await get_gemini_response(judge_system, judge_user)
    )
    try:
        score_data = json.loads(judge_raw)
        score_data["session_id"] = session_id
        score_data["round_number"] = round_number
        if "judge_feedback" in score_data:
            del score_data["judge_feedback"]
        if "feedback" not in score_data.get("pro_score", {}):
            score_data.setdefault("pro_score", {})["feedback"] = "No feedback provided."
        if "feedback" not in score_data.get("against_score", {}):
            score_data.setdefault("against_score", {})["feedback"] = "No feedback provided."
        score = RoundScore(**score_data)
    except Exception:
        score = RoundScore(
            session_id=session_id,
            round_number=round_number,
            pro_score={"logic_score": 1, "rhetoric_score": 1, "evidence_score": 1, "feedback": "Parsing error"},
            against_score={"logic_score": 1, "rhetoric_score": 1, "evidence_score": 1, "feedback": "Parsing error"},
            winner="tie",
        )

    await websocket.send_json({
        "type": "scores",
        "data": score.model_dump(),
        "round": round_number,
    })

    return DebateRoundResult(
        pro_argument=pro_argument,
        against_argument=against_argument,
        fact_checks=fact_checks,
        score=score,
    )
