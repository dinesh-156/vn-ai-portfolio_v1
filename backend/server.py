from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException, Body
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, uuid, json, io, zipfile, asyncio
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Storage root
STORAGE_DIR = Path(os.environ.get('STORAGE_DIR', '/app/storage'))
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# Local imports (services)
from services.ocr import run_ocr
from services.translate import run_translation, LANGS
from services.tts import sarvam_tts_to_mp3, SARVAM_VOICES
from services.video import make_card_image, make_slideshow_video
from services.captions import build_captions_pack

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger('dhvani')

# Mongo
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
poems = db.poems
cost_events = db.cost_events

app = FastAPI(title='Dhvani Punjabi Poetry Studio')
api = APIRouter(prefix='/api')

# Mount static storage at /api/files so it routes through k8s ingress (/api/*)
app.mount('/api/files', StaticFiles(directory=str(STORAGE_DIR)), name='files')

# ----------------- helpers -----------------
def now_iso():
    return datetime.now(timezone.utc).isoformat()

def serialize_doc(d: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if d is None: return None
    d = {k: v for k, v in d.items() if k != '_id'}
    return d

async def get_poem_or_404(poem_id: str) -> Dict[str, Any]:
    doc = await poems.find_one({'id': poem_id}, {'_id': 0})
    if not doc:
        raise HTTPException(404, f'Poem {poem_id} not found')
    return doc

async def log_cost(poem_id: Optional[str], step: str, est_usd: float, meta: Dict[str, Any] = None):
    evt = {
        'id': str(uuid.uuid4()),
        'poem_id': poem_id,
        'step': step,           # ocr / translation / tts / video / export
        'estimated_usd': round(float(est_usd), 6),
        'meta': meta or {},
        'timestamp': now_iso(),
    }
    await cost_events.insert_one(evt)
    return evt

def poem_dir(poem_id: str) -> Path:
    p = STORAGE_DIR / poem_id
    p.mkdir(parents=True, exist_ok=True)
    return p

def public_url(rel_path: str) -> str:
    # Frontend will prepend REACT_APP_BACKEND_URL. Files served via FastAPI StaticFiles at /api/files
    return f"/api/files/{rel_path.lstrip('/')}"

# Approx pricing (USD)
OCR_USD = 0.008
TRANSLATION_USD = 0.012
TTS_USD_PER_CHAR = 0.0000175  # ~₹15/10k chars Bulbul v2 ≈ $0.175/10k chars
VIDEO_USD = 0.001

# ----------------- routes -----------------
@api.get('/')
async def root():
    return {'app': 'Dhvani', 'version': '1.0'}

@api.get('/health')
async def health():
    return {
        'ok': True,
        'emergent_llm_key': bool(os.environ.get('EMERGENT_LLM_KEY')),
        'sarvam_key': bool(os.environ.get('SARVAM_API_KEY')),
        'voices': SARVAM_VOICES,
        'languages': LANGS,
    }

# ---------- Poems CRUD ----------
@api.post('/poems')
async def create_poem(file: UploadFile = File(...), title: Optional[str] = Form(None)):
    """Upload a handwritten poem image and create a draft poem."""
    if not file.filename:
        raise HTTPException(400, 'No file')
    ext = Path(file.filename).suffix.lower() or '.jpg'
    if ext not in {'.jpg', '.jpeg', '.png', '.webp'}:
        raise HTTPException(400, f'Unsupported image type {ext}')

    pid = str(uuid.uuid4())
    pdir = poem_dir(pid)
    img_path = pdir / f'original{ext}'
    content = await file.read()
    img_path.write_bytes(content)

    doc = {
        'id': pid,
        'title': title or 'Untitled poem',
        'author': None,
        'status': 'draft',                 # draft / ocr / locked / translated / audio / video / exported
        'image_url': public_url(f'{pid}/{img_path.name}'),
        'image_filename': img_path.name,
        'punjabi_text': '',
        'lines': [],
        'locked': False,
        'translations': {},                # { hindi: {translation, meaning}, ... }
        'audio_takes': [],                 # [{id, voice, voice_label, pace, url, characters, created_at}]
        'videos': [],                      # [{id, theme, ratio, url, audio_take_id, created_at}]
        'created_at': now_iso(),
        'updated_at': now_iso(),
    }
    await poems.insert_one(doc)
    return serialize_doc(doc)

@api.get('/poems')
async def list_poems():
    docs = await poems.find({}, {'_id': 0}).sort('created_at', -1).to_list(2000)
    return docs

@api.get('/poems/{poem_id}')
async def get_poem(poem_id: str):
    return await get_poem_or_404(poem_id)

@api.delete('/poems/{poem_id}')
async def delete_poem(poem_id: str):
    await get_poem_or_404(poem_id)
    await poems.delete_one({'id': poem_id})
    import shutil
    try: shutil.rmtree(STORAGE_DIR / poem_id)
    except: pass
    return {'ok': True}

# ---------- OCR ----------
@api.post('/poems/{poem_id}/ocr')
async def ocr_poem(poem_id: str):
    doc = await get_poem_or_404(poem_id)
    img_path = STORAGE_DIR / poem_id / doc['image_filename']
    if not img_path.exists():
        raise HTTPException(404, 'Image missing')
    try:
        result = await run_ocr(img_path)
    except Exception as e:
        logger.exception('OCR failed')
        raise HTTPException(500, f'OCR error: {e}')

    lines = result.get('lines') or []
    new_status = 'ocr' if not doc.get('locked') else doc['status']
    update = {
        'lines': lines,
        'punjabi_text': '\n'.join(lines),
        'author': result.get('author') or doc.get('author'),
        'title': result.get('title') or doc.get('title'),
        'ocr_confidence': result.get('confidence'),
        'status': new_status,
        'updated_at': now_iso(),
    }
    await poems.update_one({'id': poem_id}, {'$set': update})
    await log_cost(poem_id, 'ocr', OCR_USD, {'lines': len(lines)})
    return await get_poem_or_404(poem_id)

@api.put('/poems/{poem_id}/text')
async def update_text(poem_id: str, payload: Dict[str, Any] = Body(...)):
    doc = await get_poem_or_404(poem_id)
    if doc.get('locked'):
        raise HTTPException(400, 'Poem is locked. Unlock to edit.')
    text = payload.get('punjabi_text', '')
    title = payload.get('title')
    lines = [l for l in text.split('\n')]
    update = {'punjabi_text': text, 'lines': lines, 'updated_at': now_iso()}
    if title is not None: update['title'] = title
    await poems.update_one({'id': poem_id}, {'$set': update})
    return await get_poem_or_404(poem_id)

@api.post('/poems/{poem_id}/lock')
async def lock_text(poem_id: str):
    doc = await get_poem_or_404(poem_id)
    if not doc.get('punjabi_text'):
        raise HTTPException(400, 'Cannot lock empty text. Run OCR or write text first.')
    await poems.update_one({'id': poem_id}, {'$set': {'locked': True, 'status': 'locked', 'updated_at': now_iso()}})
    return await get_poem_or_404(poem_id)

@api.post('/poems/{poem_id}/unlock')
async def unlock_text(poem_id: str):
    await get_poem_or_404(poem_id)
    await poems.update_one({'id': poem_id}, {'$set': {'locked': False, 'updated_at': now_iso()}})
    return await get_poem_or_404(poem_id)

# ---------- Translation ----------
@api.post('/poems/{poem_id}/translate')
async def translate(poem_id: str, payload: Dict[str, Any] = Body(default={})):
    doc = await get_poem_or_404(poem_id)
    if not doc.get('punjabi_text'):
        raise HTTPException(400, 'No Punjabi text to translate.')
    langs = payload.get('languages') or list(LANGS.keys())
    try:
        result = await run_translation(doc['punjabi_text'], langs)
    except Exception as e:
        logger.exception('Translation failed')
        raise HTTPException(500, f'Translation error: {e}')
    translations = doc.get('translations') or {}
    translations.update(result)
    new_status = 'translated' if doc.get('status') in ('locked', 'translated') else doc.get('status')
    await poems.update_one({'id': poem_id}, {'$set': {'translations': translations, 'status': new_status, 'updated_at': now_iso()}})
    await log_cost(poem_id, 'translation', TRANSLATION_USD, {'languages': list(result.keys())})
    return await get_poem_or_404(poem_id)

@api.put('/poems/{poem_id}/translations/{lang}')
async def update_translation(poem_id: str, lang: str, payload: Dict[str, Any] = Body(...)):
    doc = await get_poem_or_404(poem_id)
    translations = doc.get('translations') or {}
    translations.setdefault(lang, {})
    translations[lang]['translation'] = payload.get('translation', translations[lang].get('translation', ''))
    translations[lang]['meaning'] = payload.get('meaning', translations[lang].get('meaning', ''))
    await poems.update_one({'id': poem_id}, {'$set': {'translations': translations, 'updated_at': now_iso()}})
    return await get_poem_or_404(poem_id)

# ---------- Audio (Sarvam TTS) ----------
@api.post('/poems/{poem_id}/audio')
async def generate_audio(poem_id: str, payload: Dict[str, Any] = Body(...)):
    doc = await get_poem_or_404(poem_id)
    if not doc.get('punjabi_text'):
        raise HTTPException(400, 'No Punjabi text for TTS.')
    voice = payload.get('voice', 'anushka')
    pace = float(payload.get('pace', 1.0))
    # Validate voice
    all_voices = {v['id'] for v in SARVAM_VOICES}
    if voice not in all_voices:
        raise HTTPException(400, f'Unknown voice {voice}')
    take_id = str(uuid.uuid4())
    pdir = poem_dir(poem_id)
    mp3_path = pdir / f'audio_{take_id}.mp3'
    try:
        ok, chars = sarvam_tts_to_mp3(doc['punjabi_text'], voice, mp3_path, pace=pace)
    except Exception as e:
        logger.exception('TTS failed')
        raise HTTPException(500, f'TTS error: {e}')
    if not ok:
        raise HTTPException(500, 'Sarvam returned no audio. Check API key / quota.')

    voice_label = next((v['label'] for v in SARVAM_VOICES if v['id'] == voice), voice)
    take = {
        'id': take_id,
        'voice': voice,
        'voice_label': voice_label,
        'pace': pace,
        'url': public_url(f'{poem_id}/{mp3_path.name}'),
        'characters': chars,
        'size_kb': round(mp3_path.stat().st_size / 1024, 1),
        'created_at': now_iso(),
    }
    new_status = 'audio' if doc.get('status') in ('translated', 'locked', 'audio', 'video') else doc.get('status') or 'audio'
    await poems.update_one({'id': poem_id}, {'$push': {'audio_takes': take}, '$set': {'status': new_status, 'updated_at': now_iso()}})
    await log_cost(poem_id, 'tts', TTS_USD_PER_CHAR * chars, {'voice': voice, 'characters': chars})
    return await get_poem_or_404(poem_id)

@api.delete('/poems/{poem_id}/audio/{take_id}')
async def delete_audio(poem_id: str, take_id: str):
    doc = await get_poem_or_404(poem_id)
    takes = [t for t in doc.get('audio_takes', []) if t['id'] != take_id]
    # delete file
    try: (STORAGE_DIR / poem_id / f'audio_{take_id}.mp3').unlink()
    except: pass
    await poems.update_one({'id': poem_id}, {'$set': {'audio_takes': takes, 'updated_at': now_iso()}})
    return await get_poem_or_404(poem_id)

# ---------- Video ----------
@api.post('/poems/{poem_id}/video')
async def generate_video(poem_id: str, payload: Dict[str, Any] = Body(...)):
    doc = await get_poem_or_404(poem_id)
    take_id = payload.get('audio_take_id')
    theme = payload.get('theme', 'paper')
    ratio = payload.get('ratio', '9:16')
    if not take_id:
        raise HTTPException(400, 'audio_take_id is required')
    take = next((t for t in doc.get('audio_takes', []) if t['id'] == take_id), None)
    if not take:
        raise HTTPException(404, f'audio take {take_id} not found')
    pdir = poem_dir(poem_id)
    audio_path = pdir / f'audio_{take_id}.mp3'
    if not audio_path.exists():
        raise HTTPException(404, 'Audio file missing on disk')

    vid_id = str(uuid.uuid4())
    card_path = pdir / f'card_{vid_id}.jpg'
    video_path = pdir / f'video_{vid_id}.mp4'
    try:
        make_card_image(doc['punjabi_text'], doc.get('title') or 'ਧੁਨੀ', doc.get('author'), card_path, theme=theme, ratio=ratio)
        ok = make_slideshow_video(card_path, audio_path, video_path)
    except Exception as e:
        logger.exception('Video failed')
        raise HTTPException(500, f'Video error: {e}')
    if not ok:
        raise HTTPException(500, 'FFmpeg render failed')

    vid = {
        'id': vid_id,
        'theme': theme,
        'ratio': ratio,
        'audio_take_id': take_id,
        'url': public_url(f'{poem_id}/{video_path.name}'),
        'card_url': public_url(f'{poem_id}/{card_path.name}'),
        'size_kb': round(video_path.stat().st_size / 1024, 1),
        'created_at': now_iso(),
    }
    new_status = 'video' if doc.get('status') in ('audio', 'video') else doc.get('status') or 'video'
    await poems.update_one({'id': poem_id}, {'$push': {'videos': vid}, '$set': {'status': new_status, 'updated_at': now_iso()}})
    await log_cost(poem_id, 'video', VIDEO_USD, {'theme': theme, 'ratio': ratio})
    return await get_poem_or_404(poem_id)

@api.delete('/poems/{poem_id}/video/{video_id}')
async def delete_video(poem_id: str, video_id: str):
    doc = await get_poem_or_404(poem_id)
    vids = [v for v in doc.get('videos', []) if v['id'] != video_id]
    for fname in (f'video_{video_id}.mp4', f'card_{video_id}.jpg'):
        try: (STORAGE_DIR / poem_id / fname).unlink()
        except: pass
    await poems.update_one({'id': poem_id}, {'$set': {'videos': vids, 'updated_at': now_iso()}})
    return await get_poem_or_404(poem_id)

# ---------- Captions ----------
@api.get('/poems/{poem_id}/captions')
async def captions(poem_id: str):
    doc = await get_poem_or_404(poem_id)
    return build_captions_pack(doc)

# ---------- Export bundle ----------
@api.get('/poems/{poem_id}/export')
async def export_bundle(poem_id: str):
    doc = await get_poem_or_404(poem_id)
    pdir = STORAGE_DIR / poem_id
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as zf:
        # poem text
        zf.writestr('poem_punjabi.txt', doc.get('punjabi_text', ''))
        zf.writestr('translations.json', json.dumps(doc.get('translations', {}), ensure_ascii=False, indent=2))
        # captions
        cap = build_captions_pack(doc)
        zf.writestr('captions_pack.json', json.dumps(cap, ensure_ascii=False, indent=2))
        zf.writestr('captions_pack.txt', cap.get('combined_text', ''))
        # original image
        img = pdir / doc.get('image_filename', '')
        if img.exists():
            zf.write(img, arcname=f'original{img.suffix}')
        # audio
        for t in doc.get('audio_takes', []):
            fp = pdir / f"audio_{t['id']}.mp3"
            if fp.exists():
                zf.write(fp, arcname=f"audio/{t['voice_label']}_{t['id'][:6]}.mp3")
        # video
        for v in doc.get('videos', []):
            fp = pdir / f"video_{v['id']}.mp4"
            if fp.exists():
                zf.write(fp, arcname=f"video/{v['theme']}_{v['ratio'].replace(':','x')}_{v['id'][:6]}.mp4")
    buf.seek(0)
    await poems.update_one({'id': poem_id}, {'$set': {'status': 'exported', 'updated_at': now_iso()}})
    fname = f"dhvani_{(doc.get('title') or 'poem').replace(' ','_')[:24]}.zip"
    return StreamingResponse(buf, media_type='application/zip', headers={'Content-Disposition': f'attachment; filename="{fname}"'})

# ---------- Cost & Insights ----------
@api.get('/cost/summary')
async def cost_summary():
    events = await cost_events.find({}, {'_id': 0}).to_list(20000)
    total = sum(e['estimated_usd'] for e in events)
    by_step: Dict[str, float] = {}
    for e in events:
        by_step[e['step']] = round(by_step.get(e['step'], 0) + e['estimated_usd'], 6)
    # by date
    by_day: Dict[str, float] = {}
    for e in events:
        day = e['timestamp'][:10]
        by_day[day] = round(by_day.get(day, 0) + e['estimated_usd'], 6)
    # status distribution
    all_poems = await poems.find({}, {'_id': 0, 'status': 1}).to_list(20000)
    by_status: Dict[str, int] = {}
    for p in all_poems:
        s = p.get('status') or 'draft'
        by_status[s] = by_status.get(s, 0) + 1
    return {
        'total_usd': round(total, 4),
        'event_count': len(events),
        'by_step': by_step,
        'by_day': by_day,
        'poems_by_status': by_status,
        'poem_count': len(all_poems),
    }

@api.get('/cost/events')
async def list_cost_events():
    return await cost_events.find({}, {'_id': 0}).sort('timestamp', -1).limit(200).to_list(200)

# Include router
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=['*'],
    allow_headers=['*'],
)

@app.on_event('shutdown')
async def shutdown_db_client():
    client.close()
