"""Gemini Vision OCR for handwritten Punjabi (Gurmukhi)."""
import os, re, json, time
from pathlib import Path
from typing import Dict, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

async def run_ocr(image_path: Path) -> Dict[str, Any]:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f'ocr-{image_path.stem}-{int(time.time())}',
        system_message=(
            'You are an expert Punjabi (Gurmukhi script) handwriting OCR system. '
            'You preserve every line break and every character exactly as written. '
            'You output ONLY valid JSON with no markdown fences and no commentary.'
        ),
    ).with_model('gemini', 'gemini-2.5-pro')

    mime = 'image/jpeg' if image_path.suffix.lower() in {'.jpg', '.jpeg'} else ('image/png' if image_path.suffix.lower() == '.png' else 'image/webp')
    img = FileContentWithMimeType(file_path=str(image_path), mime_type=mime)
    prompt = (
        'Transcribe this handwritten Punjabi poem image into Gurmukhi text.\n'
        'Rules:\n'
        '1. Output Gurmukhi script only (no transliteration).\n'
        '2. Preserve original line breaks. Each line of the poem = one element in "lines".\n'
        '3. If a poet signature is at the bottom (e.g. ਰੂਪੀ ਕੌਰ ਭੱਟੀ), put it in "author".\n'
        '4. If a title is visible at the top, put it in "title". Otherwise null.\n'
        '5. Use your best judgement for unclear characters \u2014 never invent verses.\n'
        'Return JSON ONLY in this exact shape:\n'
        '{\n  "title": string|null,\n  "author": string|null,\n  "lines": [string, string, ...],\n  "confidence": "high"|"medium"|"low"\n}'
    )
    resp = await chat.send_message(UserMessage(text=prompt, file_contents=[img]))
    text = resp.strip()
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    try:
        return json.loads(text)
    except Exception:
        return {'title': None, 'author': None, 'lines': [text], 'confidence': 'low'}
