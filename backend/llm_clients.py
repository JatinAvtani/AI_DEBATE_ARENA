import asyncio
import os

import groq
from google import genai
from google.genai import types


GROQ_MODEL = "llama-3.3-70b-versatile"
GEMINI_MODEL = "models/gemini-2.5-flash"


def _get_groq_api_key() -> str:
    return os.environ.get("GROQ_API_KEY", "")


def _get_gemini_api_key() -> str:
    return os.environ.get("GEMINI_API_KEY", "")


async def get_groq_response(system_prompt: str, user_prompt: str) -> str:
    try:
        client = groq.Groq(api_key=_get_groq_api_key())
        loop = asyncio.get_running_loop()
        response = await loop.run_in_executor(
            None,
            lambda: client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            ),
        )
        return response.choices[0].message.content
    except Exception as e:
        print(f"Groq error: {e}")
        return ""


async def stream_groq_response(system_prompt: str, user_prompt: str):
    try:
        client = groq.AsyncGroq(api_key=os.environ.get("GROQ_API_KEY"))
        stream = await client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            stream=True,
        )
        async for chunk in stream:
            content = chunk.choices[0].delta.content
            if content:
                yield content
    except Exception as e:
        print(f"Groq streaming error: {e}")
        yield ""


async def get_gemini_response(system_prompt: str, user_prompt: str) -> str:
    try:
        client = genai.Client(api_key=os.environ.get("GOOGLE_API_KEY"))
        loop = asyncio.get_running_loop()
        response = await loop.run_in_executor(
            None,
            lambda: client.models.generate_content(
                model=GEMINI_MODEL,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                )
            )
        )
        return response.text
    except Exception as e:
        print(f"Gemini error: {e}")
        return ""
