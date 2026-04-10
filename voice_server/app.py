import io
import os
import socket
import aiohttp
import asyncio  # <--- FIXED: Added missing import
import edge_tts
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Use Pydantic for better data validation
class TTSPayload(BaseModel):
    text: str

# Validate this voice exists using "edge-tts --list-voices" in your terminal
BN_VOICE = os.getenv("BN_VOICE", "bn-BD-NabanitaNeural")

@app.post("/tts")
async def tts(payload: TTSPayload):
    text = payload.text.strip()
    
    if not text:
        return JSONResponse({"error": "text missing"}, status_code=400)

    last_err = None
    for attempt in range(3):
        try:
            communicate = edge_tts.Communicate(text, voice=BN_VOICE)
            mp3_bytes = b""

            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    mp3_bytes += chunk["data"]

            if not mp3_bytes:
                raise Exception("No audio data received from Edge TTS")

            return StreamingResponse(io.BytesIO(mp3_bytes), media_type="audio/mpeg")

        except Exception as e:
            last_err = str(e)
            print(f"Attempt {attempt + 1} failed: {last_err}") # Log to console for debugging
            await asyncio.sleep(0.8 * (attempt + 1))

    return JSONResponse(
        {"error": "Edge TTS failed after 3 attempts", "details": last_err}, 
        status_code=502
    )