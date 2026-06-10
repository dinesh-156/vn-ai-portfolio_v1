"""Gemini-based translation Punjabi -> Hindi, English, Urdu, Shahmukhi, Pashto."""
import os, re, json, time
from typing import Dict, List
from emergentintegrations.llm.chat import LlmChat, UserMessage

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

LANGS: Dict[str, str] = {
    'hindi': 'Hindi (Devanagari script)',
    'english': 'English',
    'urdu': 'Urdu (Perso-Arabic script)',
    'shahmukhi': 'Shahmukhi \u2014 Punjabi written in Perso-Arabic script (Sufi tradition like Bulleh Shah / Waris Shah)',
    'pashto': 'Pashto (Perso-Arabic script)',
}

LANG_LABELS: Dict[str, str] = {
    'hindi': 'हिंदी',
    'english': 'English',
    'urdu': 'اُردُو',
    'shahmukhi': 'شاہ مکھی',
    'pashto': 'پښتو',
}

async def run_translation(punjabi_text: str, langs: List[str]) -> Dict[str, Dict[str, str]]:
    langs = [l for l in langs if l in LANGS]
    if not langs:
        return {}
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f'trans-{int(time.time())}',
        system_message=(
            'You are a master literary translator specialising in Punjabi Sufi/folk poetry. '
            'You preserve metaphor, rhythm and emotional tone while translating into the target language. '
            'You output ONLY valid JSON with no markdown fences.'
        ),
    ).with_model('gemini', 'gemini-2.5-pro')

    lang_specs = '\n'.join([f'- {k}: {LANGS[k]}' for k in langs])
    prompt = (
        f'Translate the following Punjabi (Gurmukhi) poem into the languages below.\n'
        f'For each language, produce TWO outputs:\n'
        f'  - "translation": a faithful literary translation in that language\'s native script\n'
        f'  - "meaning": a one-paragraph explanation of the poem\'s deeper meaning in that language\n\n'
        f'Languages:\n{lang_specs}\n\n'
        f'POEM:\n{punjabi_text}\n\n'
        'Return JSON ONLY where each key is the lowercase English language code from the list above.\n'
        '{\n  "hindi": {"translation": "...", "meaning": "..."},\n  ...\n}'
    )
    resp = await chat.send_message(UserMessage(text=prompt))
    text = resp.strip()
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    try:
        return json.loads(text)
    except Exception:
        return {}
