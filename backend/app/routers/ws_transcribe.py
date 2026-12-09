import asyncio
import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.speech_service import SAMPLE_RATE, speech_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websocket"])

# Run incremental partial transcription every ~2.0 seconds of new audio
BYTES_PER_SECOND = SAMPLE_RATE * 2  # 16kHz * 2 bytes per int16 sample
PARTIAL_INTERVAL_BYTES = int(BYTES_PER_SECOND * 2.0)
# Keep a sliding window of up to 30 seconds for fast partial updates
MAX_PARTIAL_WINDOW_BYTES = BYTES_PER_SECOND * 30


@router.websocket("/ws/transcribe")
async def websocket_transcribe(websocket: WebSocket) -> None:
    """Real-time audio streaming WebSocket endpoint.

    Protocol:
    - Client sends binary frames containing 16kHz mono PCM16 little-endian audio.
    - Client sends JSON text frames for control messages:
      - {"type": "config", "language": "auto" | "en" | "hi" | "hi-en"}
      - {"type": "stop"}
      - {"type": "reset"}
    - Server sends JSON text frames:
      - {"type": "ready", "message": "..."}
      - {"type": "partial", "text": "...", "language": "...", "duration": float}
      - {"type": "final", "text": "...", "language": "...", "duration": float}
      - {"type": "error", "message": "..."}
    """
    await websocket.accept()
    audio_buffer = bytearray()
    last_transcribed_len = 0
    language_option = "auto"
    is_processing = False

    await websocket.send_json(
        {
            "type": "ready",
            "message": "Connected to VoiceFlow AI speech recognition stream.",
        }
    )

    try:
        while True:
            message = await websocket.receive()

            if message.get("type") == "websocket.disconnect":
                break

            if "bytes" in message and message["bytes"] is not None:
                chunk = message["bytes"]
                audio_buffer.extend(chunk)

                # Trigger chunk-based partial transcription if enough new audio arrived
                if (
                    not is_processing
                    and len(audio_buffer) - last_transcribed_len >= PARTIAL_INTERVAL_BYTES
                ):
                    is_processing = True
                    last_transcribed_len = len(audio_buffer)
                    window_bytes = bytes(audio_buffer[-MAX_PARTIAL_WINDOW_BYTES:])
                    total_duration = round(len(audio_buffer) / BYTES_PER_SECOND, 2)

                    try:
                        result = await asyncio.to_thread(
                            speech_service.transcribe_pcm16,
                            window_bytes,
                            language_option,
                            1,  # fast greedy/beam=1 for partial updates
                        )
                        await websocket.send_json(
                            {
                                "type": "partial",
                                "text": result.text,
                                "language": result.detected_language,
                                "duration": total_duration,
                            }
                        )
                    except Exception as exc:
                        logger.exception("Partial transcription failed")
                        await websocket.send_json(
                            {
                                "type": "error",
                                "message": f"Transcription error: {exc}",
                            }
                        )
                    finally:
                        is_processing = False

            elif "text" in message and message["text"] is not None:
                try:
                    data = json.loads(message["text"])
                except json.JSONDecodeError:
                    await websocket.send_json(
                        {"type": "error", "message": "Invalid JSON control message."}
                    )
                    continue

                msg_type = data.get("type")

                if msg_type == "config":
                    requested_lang = data.get("language", "auto")
                    if requested_lang in ("auto", "en", "hi", "hi-en"):
                        language_option = requested_lang

                elif msg_type == "reset":
                    audio_buffer.clear()
                    last_transcribed_len = 0

                elif msg_type == "stop":
                    total_duration = round(len(audio_buffer) / BYTES_PER_SECOND, 2)
                    try:
                        result = await asyncio.to_thread(
                            speech_service.transcribe_pcm16,
                            bytes(audio_buffer),
                            language_option,
                            5,  # higher accuracy beam_size=5 for final pass
                        )
                        await websocket.send_json(
                            {
                                "type": "final",
                                "text": result.text,
                                "language": result.detected_language,
                                "duration": total_duration,
                            }
                        )
                    except Exception as exc:
                        logger.exception("Final transcription failed")
                        await websocket.send_json(
                            {
                                "type": "error",
                                "message": f"Final transcription failed: {exc}",
                            }
                        )
                    finally:
                        audio_buffer.clear()
                        last_transcribed_len = 0

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected.")
    except Exception as exc:
        logger.exception("Unexpected WebSocket error: %s", exc)
        try:
            await websocket.send_json(
                {"type": "error", "message": "WebSocket connection encountered an error."}
            )
        except Exception:
            pass
