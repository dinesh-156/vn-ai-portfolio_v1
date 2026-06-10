# Dhvani (Punjabi Poetry Studio) — Development Plan

## 1) Objectives
- Accurately **OCR handwritten Punjabi (Gurmukhi)** poems into editable text (core).
- Produce **high-quality translations** preserving poetic meaning: **Hindi, English, Urdu, Shahmukhi, Pashto**.
- Generate **Punjabi recitation audio** with multiple voice options via **Sarvam AI** ("various artists" feel).
- Generate **export-ready** assets per poem: **MP3, MP4 slideshow, captions pack** for social posting.
- Keep workflow efficient + budget aware for **150+ poems** with per-poem cost tracking.

---

## 2) Implementation Steps

### Phase 1 — Core Workflow POC (Isolation) (must pass before app build)
**Goal:** Prove OCR → edit-ready text → translations → TTS → slideshow video works end-to-end on the 3 sample images.

**Steps**
1. **Websearch / integration playbooks**
   - Confirm best prompts + output schema for Gemini Vision OCR of Gurmukhi handwriting.
   - Confirm Sarvam TTS API endpoint, required headers, voice params, rate limits.
2. Build `test_core.py` (single script):
   - Input: local image path.
   - Gemini 2.5 Pro Vision: extract **Gurmukhi text** (return JSON: {title?, lines[], raw_text}).
   - Save OCR text to `./out/poem_pa.txt`.
   - Gemini 2.5 Pro: translate to 5 languages (return JSON by language).
   - Sarvam TTS: generate Punjabi recitation MP3 (at least 2 voices).
   - FFmpeg: create slideshow MP4 (bg + Gurmukhi overlay + audio).
   - Output: `./out/{poem_id}/` bundle.
3. Run POC on **all 3 provided images**; iterate prompt/schema until stable.
4. Add **cost logging** (approx tokens + TTS char count) to `./out/cost_report.json`.

**Phase 1 User Stories**
1. As a poet, I can run one command and get OCR text from a handwritten poem image.
2. As a poet, I can see translations in 5 languages generated from the locked Punjabi text.
3. As a poet, I can generate Punjabi recitation audio in at least two different voices.
4. As a poet, I can generate a simple MP4 video that plays the recitation with the poem displayed.
5. As a poet, I can view a per-poem cost summary for OCR/translation/TTS/video.

**Exit gate (don’t proceed until true)**
- OCR accuracy is good enough after light manual edits.
- Sarvam audio is intelligible Punjabi and consistent.
- MP4 renders reliably and is shareable.

---

### Phase 2 — V1 App Development (FastAPI + React + MongoDB + shadcn/ui)
**Goal:** Self-serve UI around the proven core flow (no auth in v1).

**Backend (FastAPI)**
1. Data models (Mongo): `Poem`, `Asset`, `Job`, `CostEvent`.
2. APIs:
   - `POST /poems/upload` (image upload)
   - `POST /poems/{id}/ocr` (Gemini Vision) + store draft text
   - `PUT /poems/{id}/text` (manual edits)
   - `POST /poems/{id}/lock` (locks Punjabi text)
   - `POST /poems/{id}/translate` (5 languages)
   - `POST /poems/{id}/tts` (Sarvam voice selection)
   - `POST /poems/{id}/video/slideshow`
   - `GET /poems/{id}/export` (zip bundle)
3. Async job runner (FastAPI background tasks initially; move to queue in Phase 3 if needed).
4. Store outputs on disk (or simple object storage later): `./storage/{poem_id}/...`.

**Frontend (React + shadcn/ui)**
1. Dashboard: poem list + status chips (Draft/OCR/Locked/Translated/Audio/Video).
2. Upload page: drag/drop, preview, create poem.
3. **Side-by-side editor**: image (left) + Punjabi text editor (right) + lock button.
4. Translations view: tabs for 5 languages + editable fields.
5. Audio studio: voice picker (male/female styles), generate/regenerate, player.
6. Video studio: slideshow options (background theme), generate, preview.
7. Export center: download MP3/MP4/captions + "social caption pack" text.
8. Cost panel: per-poem + monthly totals.

**Phase 2 User Stories**
1. As a poet, I can upload a handwritten poem image and see it saved in my library.
2. As a poet, I can correct OCR mistakes in a side-by-side editor and then lock the final Punjabi text.
3. As a poet, I can generate and edit translations in Hindi/English/Urdu/Shahmukhi/Pashto.
4. As a poet, I can generate Punjabi recitation audio and switch between multiple voices.
5. As a poet, I can generate a slideshow video and download an export bundle ready for posting.

**Design**
- Punjabi cultural aesthetic: saffron/mustard/maroon palette, paper/ink texture, strong Gurmukhi typography.

**End of Phase 2**
- Run 1 full E2E test: upload → OCR → edit/lock → translate → TTS → video → export.

---

### Phase 3 — Efficiency, Batch Ops, Reliability
**Goal:** Make 150-poem workflow fast, cheap, and resilient.

**Steps**
1. Batch processing UI: select many poems → run OCR/translate/TTS/video in bulk.
2. Job queue (Redis + RQ/Celery) for retries, progress, and concurrency control.
3. Caching + dedupe: don’t re-run OCR/translation if locked content unchanged.
4. Advanced cost controls:
   - per-step toggles, monthly cap, warnings, per-poem budget estimate.
5. Search + tagging: title, theme, keywords; quick filters by status.

**Phase 3 User Stories**
1. As a poet, I can batch-run OCR for 20 poems overnight with progress tracking.
2. As a poet, I can regenerate only audio without redoing translations.
3. As a poet, I can set a monthly cost cap and avoid accidental overspend.
4. As a poet, I can search poems by keywords across Punjabi and translations.
5. As a poet, I can see failures with retry actions and clear error messages.

**End of Phase 3**
- 1 E2E test including batch job + retry + export.

---

### Phase 4 — AI Video (On-demand) + Distribution Pack Enhancements
**Goal:** Higher-impact visuals for selected poems; better social output.

**Steps**
1. Integrate AI video generation (Veo/Runway/Kling) as an optional paid step per poem.
2. Add templates: reels/shorts aspect ratios, animated captions, watermark/branding.
3. Generate platform packs: YouTube (16:9), Reels/Shorts (9:16), square (1:1).

**Phase 4 User Stories**
1. As a poet, I can generate an AI video for a poem only when I choose (cost-aware).
2. As a poet, I can export in 9:16 for Reels/Shorts with readable captions.
3. As a poet, I can apply Dhvani branding/watermark automatically.
4. As a poet, I can pick visual themes matching poem mood (folk/sufi/romantic).
5. As a poet, I can keep slideshow as default and AI video as “premium output”.

---

## 3) Next Actions (Immediate)
1. Implement Phase 1 `test_core.py` using:
   - Gemini 2.5 Pro Vision (Emergent LLM key)
   - Gemini 2.5 Pro translations
   - Sarvam TTS with provided API key
   - FFmpeg slideshow output
2. Run POC on the 3 uploaded images; tune OCR prompt + translation style.
3. Once POC passes, scaffold FastAPI + React repo and build Phase 2 in one integrated push.

---

## 4) Success Criteria
- **POC:** For each of 3 samples, produce: corrected Punjabi text + 5 translations + 2 voice MP3s + 1 MP4 slideshow + cost report.
- **V1 App:** User can complete full workflow from upload → export for at least 5 poems without manual backend intervention.
- **Quality:** Punjabi recitation is clear, natural enough for publishing; translations preserve meaning.
- **Efficiency:** Batch ops + caching enable processing 150 poems with predictable monthly spend.
