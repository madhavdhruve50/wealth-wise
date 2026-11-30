from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List
import json
from services.claude_service import stream_advisor_response

router = APIRouter(prefix="/advisor", tags=["advisor"])


class HistoryItem(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[HistoryItem] = []


@router.post("/chat")
async def chat(request: ChatRequest):
    history = [{"role": h.role, "content": h.content} for h in request.history]

    async def event_generator():
        try:
            async for text in stream_advisor_response(request.message, history):
                data = json.dumps({"text": text})
                yield f"data: {data}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
