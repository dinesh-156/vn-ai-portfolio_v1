# Dhvani (Punjabi Poetry Studio) — Updated Development Plan

## 1) Objectives (Current)
- ✅ Accurately **OCR handwritten Punjabi (Gurmukhi)** poems into editable text (core).
- ✅ Produce **high-quality translations** preserving poetic meaning: **Hindi, English, Urdu, Shahmukhi, Pashto**.
- ✅ Generate **Punjabi recitation audio** with multiple voice options via **Sarvam AI** ("various artists" feel).
- ✅ Generate **export-ready** assets per poem: **MP3, MP4 slideshow, captions pack** for social posting.
- ✅ Keep workflow efficient + budget aware for **150+ poems** with per-poem and monthly **cost tracking**.
- 🔜 Next objective: **Scale + automation** (batch ops, job queue, caching), and optional premium outputs (AI video, singing) when requested.

---

## 2) Implementation Steps

### Phase 1 — Core Workflow POC (Isolation)
**Status:** ✅ Complete

**What was delivered**
1. Integration playbooks confirmed for:
   - Gemini 2.5 Pro Vision OCR for Gurmukhi handwriting
   - Gemini 2.5 Pro translation for poetic/literary meaning
   - Sarvam AI TTS (Bulbul v2)
2. Built `/app/tests/poc/test_core.py`:
   - OCR JSON output `{title, author, lines[], confidence}`
   - Translation JSON output for 5 languages with `{translation, meaning}`
   - Sarvam TTS generation (multiple voices)
   - FFmpeg slideshow MP4 generation
3. Ran POC on all 3 provided images:
   - ✅ OCR + translations + audio + video created for each
4. Tooling additions validated:
   - Installed FFmpeg
   - Installed Noto fonts for Gurmukhi/Arabic/Devanagari rendering

**Exit gate:** ✅ Passed

---

### Phase 2 — V1 App Development (FastAPI + React + MongoDB + shadcn/ui)
**Status:** ✅ Complete (E2E tested)

**Goal (achieved):** Self-serve UI around the proven core flow (no auth in v1).

#### Backend (FastAPI)
**Delivered**
1. MongoDB persistence:
   - `poems` collection: poem metadata + locked text + translations + audio takes + videos
   - `cost_events` collection: per-step spend events
2. API surface (final):
   - `POST   /api/poems` (upload image)
   - `GET    /api/poems` (list)
   - `GET    /api/poems/{id}` (detail)
   - `DELETE /api/poems/{id}` (delete poem + storage)
   - `POST   /api/poems/{id}/ocr`
   - `PUT    /api/poems/{id}/text` (manual edits; blocked when locked)
   - `POST   /api/poems/{id}/lock`
   - `POST   /api/poems/{id}/unlock`
   - `POST   /api/poems/{id}/translate`
   - `PUT    /api/poems/{id}/translations/{lang}` (manual translation edits)
   - `POST   /api/poems/{id}/audio` (Sarvam voice + pace)
   - `DELETE /api/poems/{id}/audio/{take_id}`
   - `POST   /api/poems/{id}/video` (theme + ratio + audio_take_id)
   - `DELETE /api/poems/{id}/video/{video_id}`
   - `GET    /api/poems/{id}/captions` (IG/YT/FB packs)
   - `GET    /api/poems/{id}/export` (zip bundle)
   - `GET    /api/cost/summary`
   - `GET    /api/cost/events`
   - `GET    /api/health`
3. Storage:
   - Files saved under `/app/storage/{poem_id}/...`
   - **Architecture note:** media served via **`/api/files/{poem_id}/{filename}`** (required because ingress routes only `/api/*`)
4. Core services implemented:
   - `services/ocr.py` (Gemini Vision)
   - `services/translate.py` (Gemini translation)
   - `services/tts.py` (Sarvam Bulbul v2; chunking + MP3 merge)
   - `services/video.py` (PIL card rendering + ffmpeg slideshow)
   - `services/captions.py` (social caption pack)
5. Voices available (Sarvam Bulbul v2):
   - Female: `anushka`, `manisha`, `vidya`, `arya`
   - Male: `abhilash`, `karun`, `hitesh`

#### Frontend (React + shadcn/ui)
**Delivered**
1. Pages:
   - Dashboard (hero + KPIs + workflow strip + recent poems)
   - Upload (drag/drop + preview)
   - Library (search + status filter)
   - Poem Detail workspace with 5 tabs:
     - Transcribe (side-by-side image viewer + Gurmukhi editor + OCR + lock/unlock)
     - Translate (5 language cards; editable; save per language)
     - Audio (voice cards + pace slider + generate takes + waveform player)
     - Video (theme + ratio + audio take selection + preview)
     - Export (zip download + copyable captions)
   - Cost & Insights (charts + recent events)
   - Settings (integration key status)
2. Design language (Punjabi cultural feel):
   - Warm saffron/mustard/maroon palette on cream “paper” background
   - Gurmukhi typographic hero + subtle phulkari strip + paper grain texture

#### Phase 2 User Stories
**Status:** ✅ Complete
1. Upload poem image → saved in library.
2. Side-by-side OCR correction + lock.
3. Generate/edit translations in all 5 languages.
4. Generate Punjabi recitation audio with multiple voices.
5. Generate slideshow video + export bundle for posting.

#### End of Phase 2 Gate
**Status:** ✅ Passed
- Testing agent results: **24/24 tests passed** (18 backend + 6 frontend).
- Full pipeline verified on sample image:
  - OCR ~22s, translation ~29s, TTS ~2s, video ~2s, export zip OK.

---

### Phase 3 — Efficiency, Batch Ops, Reliability (Next when requested)
**Status:** 🔜 Planned

**Goal:** Make 150-poem workflow fast, cheap, and resilient.

**Planned Steps**
1. **Batch processing UI:** select many poems → OCR/translate/TTS/video in bulk.
2. **Job queue:** Redis + RQ/Celery for retries, progress, concurrency control.
3. **Caching + dedupe:** avoid reruns if locked Punjabi text unchanged.
4. **Advanced cost controls:**
   - monthly cap, warnings, per-poem estimate, per-step toggles
5. **Search + tagging:** tags, keywords, mood/theme, status quick filters.
6. **Operational hardening:** timeouts, backoff, dead-letter queue, audit log.

**Phase 3 User Stories**
1. Batch-run OCR for 20 poems overnight with progress tracking.
2. Regenerate only audio without redoing translations.
3. Set a monthly cap to avoid accidental overspend.
4. Search poems by keywords across Punjabi + translations.
5. View failures with retry actions and clear messages.

**End of Phase 3 Gate**
- 1 E2E test including batch job + retry + export.

---

### Phase 4 — AI Video (On-demand) + Distribution Pack Enhancements (Future)
**Status:** 🔜 Planned

**Goal:** Higher-impact visuals for selected poems; better social output.

**Planned Steps**
1. Integrate optional premium AI video generation (Veo/Runway/Kling).
2. Add motion templates: animated captions, watermark/branding, intro/outro.
3. Export platform packs: YouTube (16:9), Reels/Shorts (9:16), Square (1:1) + auto-cropped safe zones.

**Phase 4 User Stories**
1. Generate AI video only when chosen (cost-aware).
2. Export 9:16 with readable captions.
3. Apply Dhvani branding/watermark automatically.
4. Pick visual themes matching poem mood (folk/sufi/romantic).
5. Keep slideshow as default and AI video as “premium output”.

---

## 3) Next Actions (Immediate)
**Status:** ✅ Completed for V1

If you want to proceed now, recommended next actions are:
1. **Batch ops (Phase 3):** add multi-select + background job runner.
2. **Singing (Phase 4/5):** integrate Suno/Udio as an experimental “song mode”.
3. **Direct posting:** generate platform-specific packs and optionally integrate posting APIs.
4. **Auth/multi-user:** only if you plan to share Dhvani with others.

---

## 4) Success Criteria
- ✅ **POC:** For each of 3 samples, produce Punjabi text + 5 translations + 2+ voice MP3s + 1 MP4 slideshow + cost report.
- ✅ **V1 App:** User can complete full workflow from upload → export for at least 5 poems without manual backend work.
- ✅ **Quality:** Punjabi recitation is clear and publishable; translations preserve meaning.
- 🔜 **Efficiency:** Batch ops + caching + queue enable processing 150 poems with predictable monthly spend.

---

## Appendix — Key Architecture Notes (Persist for future sessions)
- All media must be served via **`/api/files/{poem_id}/{filename}`** (ingress only routes `/api/*`).
- Sarvam TTS uses Bulbul v2 with header `api-subscription-key`; voices:
  - female: anushka, manisha, vidya, arya
  - male: abhilash, karun, hitesh
- Cost tracking stored in `cost_events` collection; summary available at `/api/cost/summary`.
- Canonical workflow: **draft → ocr → locked → translated → audio → video → exported**.
