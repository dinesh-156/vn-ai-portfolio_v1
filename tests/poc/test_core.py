"""
Dhvani Punjabi Poetry Studio – Core POC Test

Tests in one script:
  1. Gemini Vision OCR on handwritten Punjabi (Gurmukhi) samples
  2. Gemini translation Punjabi -> Hindi, English, Urdu, Shahmukhi, Pashto
  3. Sarvam TTS Punjabi recitation (multiple voices)
  4. FFmpeg slideshow video (poem text + audio)

Usage:  python test_core.py
Outputs land in ./out/<sample>/...
"""
import os
import sys
import re
import json
import base64
import time
import asyncio
import subprocess
from pathlib import Path
from typing import List, Dict, Any
import httpx
from PIL import Image, ImageDraw, ImageFont
from dotenv import load_dotenv

# Load env from /app/backend/.env
load_dotenv("/app/backend/.env")

from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")
SARVAM_API_KEY = os.environ.get("SARVAM_API_KEY")

ROOT = Path(__file__).parent
SAMPLES = ROOT / "samples"
OUT = ROOT / "out"
OUT.mkdir(exist_ok=True)

FONT_GURMUKHI = "/usr/share/fonts/truetype/noto/NotoSansGurmukhi-Regular.ttf"
FONT_ARABIC = "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf"
FONT_DEVA = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf"

LANGS = {
    "hindi": "Hindi (Devanagari script)",
    "english": "English",
    "urdu": "Urdu (Perso-Arabic script)",
    "shahmukhi": "Shahmukhi — Punjabi written in Perso-Arabic script (Sufi tradition like Bulleh Shah / Waris Shah)",
    "pashto": "Pashto (Perso-Arabic script)",
}

# Sarvam voice catalog (Bulbul v2 voices — most stable). 
# Per Sarvam docs Bulbul v2 supports: anushka, manisha, vidya, arya (female); abhilash, karun, hitesh (male)
SARVAM_VOICES_BULBUL_V2 = {
    "female": ["anushka", "manisha", "vidya", "arya"],
    "male": ["abhilash", "karun", "hitesh"],
}

# ---------- OCR ----------
async def gemini_ocr(image_path: Path) -> Dict[str, Any]:
    """Extract Gurmukhi text from handwritten poem image."""
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"ocr-{image_path.stem}-{int(time.time())}",
        system_message=(
            "You are an expert Punjabi (Gurmukhi script) handwriting OCR system. "
            "You preserve every line break and every character exactly as written. "
            "You output ONLY valid JSON with no markdown fences and no commentary."
        ),
    ).with_model("gemini", "gemini-2.5-pro")

    img = FileContentWithMimeType(file_path=str(image_path), mime_type="image/jpeg")
    prompt = (
        "Transcribe this handwritten Punjabi poem image into Gurmukhi text.\n"
        "Rules:\n"
        "1. Output Gurmukhi script only (no transliteration).\n"
        "2. Preserve original line breaks. Each line of the poem = one element in 'lines'.\n"
        "3. If a poet signature is at the bottom (e.g. ਰੂਪੀ ਕੌਰ ਭੱਟੀ), put it in 'author'.\n"
        "4. If a title is visible at top, put it in 'title'. Otherwise null.\n"
        "5. Use your best judgement for unclear characters — never invent verses.\n"
        "Return JSON ONLY in this exact shape:\n"
        '{\n  \"title\": string|null,\n  \"author\": string|null,\n  \"lines\": [string, string, ...],\n  \"confidence\": \"high\"|\"medium\"|\"low\"\n}'
    )

    resp = await chat.send_message(UserMessage(text=prompt, file_contents=[img]))
    # Strip code fences if any
    text = resp.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except Exception as e:
        print(f"   ! JSON parse failed: {e}\nRaw: {text[:500]}")
        return {"title": None, "author": None, "lines": [text], "confidence": "low"}


# ---------- TRANSLATION ----------
async def gemini_translate(punjabi_text: str, langs: List[str]) -> Dict[str, Dict[str, str]]:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"trans-{int(time.time())}",
        system_message=(
            "You are a master literary translator specialising in Punjabi Sufi/folk poetry. "
            "You preserve metaphor, rhythm and emotional tone while translating into the target language. "
            "You output ONLY valid JSON with no markdown fences."
        ),
    ).with_model("gemini", "gemini-2.5-pro")

    lang_specs = "\n".join([f"- {k}: {LANGS[k]}" for k in langs])
    prompt = (
        f"Translate the following Punjabi (Gurmukhi) poem into the languages below.\n"
        f"For each language, produce TWO outputs:\n"
        f"  - 'translation': a faithful literary translation in that language's native script\n"
        f"  - 'meaning': a one-paragraph explanation of the poem's deeper meaning in that language\n\n"
        f"Languages:\n{lang_specs}\n\n"
        f"POEM:\n{punjabi_text}\n\n"
        "Return JSON ONLY in this exact shape:\n"
        '{\n'
        '  \"hindi\": {\"translation\": \"...\", \"meaning\": \"...\"},\n'
        '  \"english\": {\"translation\": \"...\", \"meaning\": \"...\"},\n'
        '  ...\n'
        '}\n'
        "Only include the keys for the languages listed above."
    )
    resp = await chat.send_message(UserMessage(text=prompt))
    text = resp.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except Exception as e:
        print(f"   ! Translation JSON parse failed: {e}\nRaw: {text[:500]}")
        return {}


# ---------- SARVAM TTS ----------
def sarvam_tts(text: str, speaker: str, out_path: Path, model: str = "bulbul:v2") -> bool:
    """Call Sarvam TTS API. Returns True on success."""
    url = "https://api.sarvam.ai/text-to-speech"
    headers = {
        "api-subscription-key": SARVAM_API_KEY,
        "Content-Type": "application/json",
    }
    # Sarvam v2 supports up to 500 chars per input chunk in 'inputs' array.
    # Split into ≤450-char chunks at sentence/line boundaries.
    chunks = []
    cur = ""
    for line in text.split("\n"):
        if len(cur) + len(line) + 1 > 450 and cur:
            chunks.append(cur.strip())
            cur = line
        else:
            cur = (cur + "\n" + line) if cur else line
    if cur.strip():
        chunks.append(cur.strip())

    if not chunks:
        return False

    payload = {
        "inputs": chunks,
        "target_language_code": "pa-IN",
        "speaker": speaker,
        "pitch": 0.0,
        "pace": 1.0,
        "loudness": 1.0,
        "speech_sample_rate": 22050,
        "enable_preprocessing": True,
        "model": model,
    }

    try:
        with httpx.Client(timeout=120) as client:
            r = client.post(url, headers=headers, json=payload)
        if r.status_code != 200:
            print(f"   ! Sarvam {r.status_code}: {r.text[:400]}")
            return False
        data = r.json()
        audios_b64 = data.get("audios", [])
        if not audios_b64:
            print(f"   ! Sarvam returned no audio. Resp: {str(data)[:300]}")
            return False
        # Sarvam returns WAV base64 (not MP3 by default in v2). Concat WAV bytes naively works
        # for same-format chunks usually; safer to convert via ffmpeg.
        tmp_dir = out_path.parent / f".tmp_{out_path.stem}"
        tmp_dir.mkdir(exist_ok=True)
        wav_files = []
        for i, b64 in enumerate(audios_b64):
            wav_path = tmp_dir / f"chunk_{i}.wav"
            wav_path.write_bytes(base64.b64decode(b64))
            wav_files.append(str(wav_path))

        # Use ffmpeg concat to build clean MP3
        concat_list = tmp_dir / "concat.txt"
        concat_list.write_text("\n".join([f"file '{p}'" for p in wav_files]))
        cmd = [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0",
            "-i", str(concat_list),
            "-c:a", "libmp3lame", "-b:a", "192k",
            str(out_path),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode != 0:
            print(f"   ! ffmpeg merge failed: {proc.stderr[:400]}")
            return False
        # cleanup tmp
        for w in wav_files:
            try: os.remove(w)
            except: pass
        try: os.remove(str(concat_list))
        except: pass
        try: os.rmdir(str(tmp_dir))
        except: pass
        return True
    except Exception as e:
        print(f"   ! Sarvam call exception: {e}")
        return False


# ---------- VIDEO ----------
def _wrap_lines(text: str, font: ImageFont.FreeTypeFont, max_width: int) -> List[str]:
    """Wrap each line so it fits within max_width pixels."""
    out = []
    for raw_line in text.split("\n"):
        if not raw_line.strip():
            out.append("")
            continue
        words = raw_line.split(" ")
        cur = ""
        for w in words:
            cand = (cur + " " + w).strip()
            bbox = font.getbbox(cand)
            if bbox[2] - bbox[0] <= max_width:
                cur = cand
            else:
                if cur:
                    out.append(cur)
                cur = w
        if cur:
            out.append(cur)
    return out


def make_poem_card(text: str, out_image: Path, title: str = "ਧੁਨੀ") -> None:
    """Render a 1080x1920 (9:16) image card with Gurmukhi poem text on a warm paper bg."""
    W, H = 1080, 1920
    img = Image.new("RGB", (W, H), (252, 244, 226))  # warm cream paper
    draw = ImageDraw.Draw(img)
    # decorative border
    draw.rectangle([40, 40, W-40, H-40], outline=(166, 90, 30), width=4)
    draw.rectangle([60, 60, W-60, H-60], outline=(212, 152, 80), width=2)

    title_font = ImageFont.truetype(FONT_GURMUKHI, 72)
    body_font = ImageFont.truetype(FONT_GURMUKHI, 50)

    # title centered
    tb = draw.textbbox((0, 0), title, font=title_font)
    draw.text(((W - (tb[2]-tb[0])) // 2, 130), title, fill=(120, 50, 20), font=title_font)

    # wrap body
    wrapped = _wrap_lines(text, body_font, W - 200)
    # truncate to fit ~22 visible lines
    max_lines = 22
    if len(wrapped) > max_lines:
        wrapped = wrapped[:max_lines-1] + ["..."]
    line_h = 70
    total = len(wrapped) * line_h
    y = (H - total) // 2 + 40
    for ln in wrapped:
        bbox = draw.textbbox((0, 0), ln, font=body_font)
        x = (W - (bbox[2]-bbox[0])) // 2
        draw.text((x, y), ln, fill=(40, 25, 15), font=body_font)
        y += line_h

    img.save(out_image, quality=92)


def make_slideshow_video(card_image: Path, audio_path: Path, out_video: Path) -> bool:
    cmd = [
        "ffmpeg", "-y",
        "-loop", "1", "-i", str(card_image),
        "-i", str(audio_path),
        "-c:v", "libx264", "-tune", "stillimage", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest",
        str(out_video),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        print(f"   ! ffmpeg video failed: {proc.stderr[:400]}")
        return False
    return True


# ---------- DRIVER ----------
async def process_sample(image_path: Path, full_pipeline: bool = True) -> Dict[str, Any]:
    name = image_path.stem
    print(f"\n=== Processing {name} ===")
    sample_out = OUT / name
    sample_out.mkdir(exist_ok=True)

    report: Dict[str, Any] = {"sample": name}

    # 1. OCR
    print("1) Gemini OCR...")
    t0 = time.time()
    ocr = await gemini_ocr(image_path)
    report["ocr"] = ocr
    report["ocr_seconds"] = round(time.time() - t0, 2)
    pa_text = "\n".join(ocr.get("lines", []))
    (sample_out / "poem_pa.txt").write_text(pa_text, encoding="utf-8")
    print(f"   ✓ {len(ocr.get('lines', []))} lines, confidence={ocr.get('confidence')}, {report['ocr_seconds']}s")
    print(f"   First line: {ocr.get('lines', [''])[0][:80] if ocr.get('lines') else '(none)'}")

    if not full_pipeline:
        return report

    # 2. Translation
    print("2) Gemini Translation (5 langs)...")
    t0 = time.time()
    trans = await gemini_translate(pa_text, list(LANGS.keys()))
    report["translation_seconds"] = round(time.time() - t0, 2)
    (sample_out / "translations.json").write_text(json.dumps(trans, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"   ✓ langs returned: {list(trans.keys())} in {report['translation_seconds']}s")
    if "english" in trans:
        print(f"   English preview: {trans['english'].get('translation','')[:100]}...")

    # 3. Sarvam TTS — two voices (one male, one female)
    print("3) Sarvam TTS (2 voices)...")
    tts_results = {}
    for label, speaker in [("female_anushka", "anushka"), ("male_abhilash", "abhilash")]:
        t0 = time.time()
        mp3 = sample_out / f"audio_{label}.mp3"
        ok = sarvam_tts(pa_text, speaker, mp3)
        tts_results[label] = {"ok": ok, "seconds": round(time.time() - t0, 2),
                              "path": str(mp3) if ok else None,
                              "size_kb": round(mp3.stat().st_size / 1024, 1) if ok and mp3.exists() else 0}
        print(f"   {'✓' if ok else '✗'} {label} ({speaker}) in {tts_results[label]['seconds']}s, "
              f"{tts_results[label]['size_kb']} KB")
    report["tts"] = tts_results

    # 4. Video (use first successful audio)
    print("4) Slideshow video...")
    first_ok = next((p["path"] for p in tts_results.values() if p["ok"]), None)
    if first_ok:
        card = sample_out / "card.jpg"
        make_poem_card(pa_text, card, title=ocr.get("title") or "ਧੁਨੀ")
        video = sample_out / "video.mp4"
        ok_v = make_slideshow_video(card, Path(first_ok), video)
        report["video"] = {"ok": ok_v, "path": str(video) if ok_v else None,
                           "size_kb": round(video.stat().st_size / 1024, 1) if ok_v and video.exists() else 0}
        print(f"   {'✓' if ok_v else '✗'} video {report['video']['size_kb']} KB")
    else:
        report["video"] = {"ok": False, "reason": "no audio"}
        print("   ✗ skipped — no audio")

    return report


async def main():
    samples = sorted(SAMPLES.glob("*.jpg"))
    if not samples:
        print(f"No samples in {SAMPLES}")
        return

    print(f"EMERGENT_LLM_KEY: {'set' if EMERGENT_LLM_KEY else 'MISSING'}")
    print(f"SARVAM_API_KEY:   {'set' if SARVAM_API_KEY else 'MISSING'}")
    print(f"Samples found: {[s.name for s in samples]}")

    all_reports = []
    for s in samples:
        r = await process_sample(s, full_pipeline=True)
        all_reports.append(r)

    summary_path = OUT / "report.json"
    summary_path.write_text(json.dumps(all_reports, ensure_ascii=False, indent=2), encoding="utf-8")

    # Quick pass/fail summary
    print("\n========== SUMMARY ==========")
    for r in all_reports:
        ocr_ok = bool(r.get("ocr", {}).get("lines"))
        tr = r.get("translation_seconds") is not None
        tts_ok = any(v.get("ok") for v in r.get("tts", {}).values())
        vid_ok = r.get("video", {}).get("ok", False)
        print(f"{r['sample']}: OCR={'✓' if ocr_ok else '✗'} TR={'✓' if tr else '✗'} "
              f"TTS={'✓' if tts_ok else '✗'} VIDEO={'✓' if vid_ok else '✗'}")
    print(f"\nFull report: {summary_path}")


if __name__ == "__main__":
    asyncio.run(main())
