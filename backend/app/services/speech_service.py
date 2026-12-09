import logging
import threading
from dataclasses import dataclass
import numpy as np

from app.config import get_settings

logger = logging.getLogger(__name__)

SAMPLE_RATE = 16000
SILENCE_RMS_THRESHOLD = 0.005

HINGLISH_INITIAL_PROMPT = (
    "नमस्ते, today we are discussing the project update, meeting agenda, "
    "और client deliverables के बारे में बात कर रहे हैं।"
)


@dataclass
class TranscriptionResult:
    text: str
    detected_language: str
    duration: float


class SpeechRecognitionService:
    """Self-hosted speech-to-text service backed by faster-whisper.

    Note: Whisper is an encoder-decoder model rather than a native token-by-token
    streaming model. Real-time updates are produced via chunk-based incremental
    transcription over buffered 16kHz mono PCM audio.
    """

    def __init__(self) -> None:
        self._model = None
        self._lock = threading.Lock()

    def _get_model(self):
        if self._model is not None:
            return self._model

        with self._lock:
            if self._model is None:
                from faster_whisper import WhisperModel

                settings = get_settings()
                logger.info(
                    "Loading faster-whisper model '%s' on %s (%s)...",
                    settings.whisper_model_size,
                    settings.whisper_device,
                    settings.whisper_compute_type,
                )
                self._model = WhisperModel(
                    settings.whisper_model_size,
                    device=settings.whisper_device,
                    compute_type=settings.whisper_compute_type,
                )
                logger.info("Whisper model loaded successfully.")
        return self._model

    def preload(self) -> None:
        """Warm up the model at startup if desired."""
        self._get_model()

    @staticmethod
    def pcm16_to_float32(pcm_bytes: bytes) -> np.ndarray:
        """Convert 16-bit signed little-endian PCM bytes to float32 [-1.0, 1.0]."""
        if not pcm_bytes:
            return np.array([], dtype=np.float32)
        usable_len = len(pcm_bytes) - (len(pcm_bytes) % 2)
        if usable_len <= 0:
            return np.array([], dtype=np.float32)
        int16_audio = np.frombuffer(pcm_bytes[:usable_len], dtype=np.int16)
        return int16_audio.astype(np.float32) / 32768.0

    @staticmethod
    def has_speech_energy(audio: np.ndarray) -> bool:
        """Simple RMS energy check to avoid running inference on pure silence."""
        if audio.size == 0:
            return False
        rms = float(np.sqrt(np.mean(np.square(audio))))
        return rms >= SILENCE_RMS_THRESHOLD

    def transcribe_pcm16(
        self,
        pcm_bytes: bytes,
        language_option: str = "auto",
        beam_size: int = 1,
    ) -> TranscriptionResult:
        """Transcribe 16kHz mono PCM16 audio bytes using faster-whisper."""
        audio = self.pcm16_to_float32(pcm_bytes)
        duration = round(len(audio) / SAMPLE_RATE, 2)

        if audio.size < SAMPLE_RATE * 0.3 or not self.has_speech_energy(audio):
            return TranscriptionResult(
                text="",
                detected_language=language_option if language_option != "auto" else "auto",
                duration=duration,
            )

        model = self._get_model()

        whisper_lang: str | None = None
        initial_prompt: str | None = None

        if language_option == "en":
            whisper_lang = "en"
        elif language_option == "hi":
            whisper_lang = "hi"
        elif language_option == "hi-en":
            # For Hinglish code-switching, let Whisper auto-detect per segment
            # while priming it with a bilingual Hindi-English prompt.
            whisper_lang = None
            initial_prompt = HINGLISH_INITIAL_PROMPT
        else:
            whisper_lang = None

        segments, info = model.transcribe(
            audio,
            language=whisper_lang,
            task="transcribe",
            beam_size=beam_size,
            initial_prompt=initial_prompt,
            condition_on_previous_text=True,
            vad_filter=False,
        )

        text_parts = [segment.text.strip() for segment in segments if segment.text.strip()]
        full_text = " ".join(text_parts).strip()

        if language_option == "hi-en":
            resolved_language = "hi-en"
        elif language_option in ("en", "hi"):
            resolved_language = language_option
        else:
            resolved_language = getattr(info, "language", None) or "auto"

        return TranscriptionResult(
            text=full_text,
            detected_language=resolved_language,
            duration=duration,
        )


speech_service = SpeechRecognitionService()
