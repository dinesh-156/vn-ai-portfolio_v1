"""Sarvam AI Bulbul v2 TTS for Punjabi (pa-IN)."""
import os, base64, subprocess
from pathlib import Path
from typing import Tuple
import httpx

SARVAM_API_KEY = os.environ.get('SARVAM_API_KEY')
SARVAM_URL = 'https://api.sarvam.ai/text-to-speech'
SARVAM_MODEL = 'bulbul:v2'

# Voice catalog (Bulbul v2). Curated for Punjabi recitation.
SARVAM_VOICES = [
    {'id': 'anushka',  'label': 'Anushka',  'gender': 'female', 'style': 'warm storyteller'},
    {'id': 'manisha',  'label': 'Manisha',  'gender': 'female', 'style': 'gentle reciter'},
    {'id': 'vidya',    'label': 'Vidya',    'gender': 'female', 'style': 'classical'},
    {'id': 'arya',     'label': 'Arya',     'gender': 'female', 'style': 'modern soft'},
    {'id': 'abhilash', 'label': 'Abhilash', 'gender': 'male',   'style': 'baritone Sufi'},
    {'id': 'karun',    'label': 'Karun',    'gender': 'male',   'style': 'crisp narrator'},
    {'id': 'hitesh',   'label': 'Hitesh',   'gender': 'male',   'style': 'folk balladeer'},
]

MAX_CHARS_PER_CHUNK = 450


def _chunk(text: str, max_chars: int = MAX_CHARS_PER_CHUNK):
    chunks, cur = [], ''
    for line in text.split('\n'):
        if len(cur) + len(line) + 1 > max_chars and cur:
            chunks.append(cur.strip())
            cur = line
        else:
            cur = (cur + '\n' + line) if cur else line
    if cur.strip():
        chunks.append(cur.strip())
    return chunks


def sarvam_tts_to_mp3(text: str, voice: str, out_path: Path, pace: float = 1.0) -> Tuple[bool, int]:
    chunks = _chunk(text)
    if not chunks:
        return False, 0
    total_chars = sum(len(c) for c in chunks)
    payload = {
        'inputs': chunks,
        'target_language_code': 'pa-IN',
        'speaker': voice,
        'pitch': 0.0,
        'pace': float(pace),
        'loudness': 1.0,
        'speech_sample_rate': 22050,
        'enable_preprocessing': True,
        'model': SARVAM_MODEL,
    }
    headers = {
        'api-subscription-key': SARVAM_API_KEY,
        'Content-Type': 'application/json',
    }
    with httpx.Client(timeout=180) as client:
        r = client.post(SARVAM_URL, headers=headers, json=payload)
    if r.status_code != 200:
        raise RuntimeError(f'Sarvam {r.status_code}: {r.text[:400]}')
    data = r.json()
    audios_b64 = data.get('audios', []) or []
    if not audios_b64:
        raise RuntimeError(f'Sarvam returned no audio: {str(data)[:300]}')

    tmp_dir = out_path.parent / f'.tmp_{out_path.stem}'
    tmp_dir.mkdir(exist_ok=True)
    wav_files = []
    for i, b64 in enumerate(audios_b64):
        wp = tmp_dir / f'chunk_{i}.wav'
        wp.write_bytes(base64.b64decode(b64))
        wav_files.append(str(wp))

    concat_list = tmp_dir / 'concat.txt'
    concat_list.write_text('\n'.join([f"file '{p}'" for p in wav_files]))
    cmd = ['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(concat_list),
           '-c:a', 'libmp3lame', '-b:a', '192k', str(out_path)]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    # cleanup
    for w in wav_files:
        try: os.remove(w)
        except: pass
    try: os.remove(str(concat_list))
    except: pass
    try: os.rmdir(str(tmp_dir))
    except: pass
    if proc.returncode != 0:
        raise RuntimeError(f'ffmpeg merge failed: {proc.stderr[:400]}')
    return True, total_chars
