#!/usr/bin/env python3
"""
Comprehensive backend API test for Dhvani Punjabi Poetry Studio.
Tests all endpoints with ONE full pipeline run using sample3.jpg.
"""
import requests
import sys
import time
from pathlib import Path

# Public endpoint
BASE_URL = "https://dhvani-punjab.preview.emergentagent.com/api"
SAMPLE_IMAGE = "/app/tests/poc/samples/sample3.jpg"

class DhvaniTester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.poem_id = None
        self.audio_take_id = None
        self.video_id = None
        
    def log(self, msg, level="INFO"):
        print(f"[{level}] {msg}")
        
    def test(self, name, func):
        """Run a test and track results."""
        self.tests_run += 1
        self.log(f"\n{'='*60}")
        self.log(f"TEST {self.tests_run}: {name}")
        self.log('='*60)
        try:
            func()
            self.tests_passed += 1
            self.log(f"✅ PASSED: {name}", "PASS")
            return True
        except AssertionError as e:
            self.log(f"❌ FAILED: {name} - {e}", "FAIL")
            return False
        except Exception as e:
            self.log(f"❌ ERROR: {name} - {e}", "ERROR")
            return False
    
    def assert_status(self, response, expected, msg=""):
        if response.status_code != expected:
            raise AssertionError(f"Expected {expected}, got {response.status_code}. {msg} Response: {response.text[:500]}")
    
    def assert_in(self, key, data, msg=""):
        if key not in data:
            raise AssertionError(f"Key '{key}' not found in response. {msg}")
    
    def assert_true(self, condition, msg=""):
        if not condition:
            raise AssertionError(msg)
    
    # ========== TESTS ==========
    
    def test_health(self):
        """GET /api/health - Check health endpoint."""
        r = requests.get(f"{BASE_URL}/health", timeout=10)
        self.assert_status(r, 200)
        data = r.json()
        self.assert_in('ok', data)
        self.assert_true(data['ok'] == True, "Health check should return ok=true")
        self.assert_in('emergent_llm_key', data)
        self.assert_in('sarvam_key', data)
        self.assert_true(data['emergent_llm_key'], "Emergent LLM key should be present")
        self.assert_true(data['sarvam_key'], "Sarvam key should be present")
        self.assert_in('voices', data)
        self.assert_in('languages', data)
        self.assert_true(len(data['voices']) > 0, "Should have voices listed")
        self.assert_true(len(data['languages']) > 0, "Should have languages listed")
        self.log(f"Health OK. Voices: {len(data['voices'])}, Languages: {len(data['languages'])}")
    
    def test_create_poem(self):
        """POST /api/poems - Upload sample image and create poem."""
        if not Path(SAMPLE_IMAGE).exists():
            raise AssertionError(f"Sample image not found: {SAMPLE_IMAGE}")
        
        with open(SAMPLE_IMAGE, 'rb') as f:
            files = {'file': ('sample3.jpg', f, 'image/jpeg')}
            data = {'title': 'Test Poem from Backend Test'}
            r = requests.post(f"{BASE_URL}/poems", files=files, data=data, timeout=30)
        
        self.assert_status(r, 200, "Failed to create poem")
        poem = r.json()
        self.assert_in('id', poem)
        self.assert_in('image_url', poem)
        self.poem_id = poem['id']
        self.log(f"Created poem: {self.poem_id}")
        self.log(f"Image URL: {poem['image_url']}")
        
        # Verify image_url format
        self.assert_true(f"/api/files/{self.poem_id}/" in poem['image_url'], 
                        f"Image URL should contain /api/files/{{id}}/. Got: {poem['image_url']}")
    
    def test_fetch_image(self):
        """GET /api/files/{id}/original.jpg - Fetch uploaded image."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        # Get poem to find image filename
        r = requests.get(f"{BASE_URL}/poems/{self.poem_id}", timeout=10)
        self.assert_status(r, 200)
        poem = r.json()
        image_url = poem['image_url']
        
        # Fetch the image
        full_url = f"https://dhvani-punjab.preview.emergentagent.com{image_url}"
        r = requests.get(full_url, timeout=10)
        self.assert_status(r, 200, f"Failed to fetch image from {full_url}")
        self.assert_true('image/jpeg' in r.headers.get('content-type', '').lower() or 
                        'image/jpg' in r.headers.get('content-type', '').lower(),
                        f"Content-Type should be image/jpeg, got: {r.headers.get('content-type')}")
        self.assert_true(len(r.content) > 1000, "Image should be non-empty")
        self.log(f"Image fetched successfully. Size: {len(r.content)} bytes")
    
    def test_list_poems(self):
        """GET /api/poems - List all poems."""
        r = requests.get(f"{BASE_URL}/poems", timeout=10)
        self.assert_status(r, 200)
        poems = r.json()
        self.assert_true(isinstance(poems, list), "Should return a list")
        self.assert_true(len(poems) > 0, "Should have at least one poem")
        # Find our poem
        found = any(p['id'] == self.poem_id for p in poems)
        self.assert_true(found, f"Our poem {self.poem_id} should be in the list")
        self.log(f"Found {len(poems)} poems in library")
    
    def test_ocr(self):
        """POST /api/poems/{id}/ocr - Run OCR on the poem."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        self.log("Starting OCR... (this may take 30-90 seconds)")
        start = time.time()
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/ocr", timeout=180)
        elapsed = time.time() - start
        
        self.assert_status(r, 200, "OCR failed")
        poem = r.json()
        self.assert_in('lines', poem)
        self.assert_in('ocr_confidence', poem)
        self.assert_in('status', poem)
        self.assert_true(len(poem['lines']) > 0, "Should have extracted lines")
        self.assert_true(poem['status'] == 'ocr', f"Status should be 'ocr', got: {poem['status']}")
        self.log(f"OCR completed in {elapsed:.1f}s. Lines: {len(poem['lines'])}, Confidence: {poem.get('ocr_confidence')}")
        self.log(f"Punjabi text preview: {poem.get('punjabi_text', '')[:100]}...")
    
    def test_update_text(self):
        """PUT /api/poems/{id}/text - Update poem text (when unlocked)."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        payload = {
            'punjabi_text': 'ਟੈਸਟ ਟੈਕਸਟ\nਦੂਜੀ ਲਾਈਨ',
            'title': 'Updated Test Title'
        }
        r = requests.put(f"{BASE_URL}/poems/{self.poem_id}/text", json=payload, timeout=10)
        self.assert_status(r, 200, "Failed to update text")
        poem = r.json()
        self.assert_true(poem['title'] == 'Updated Test Title', "Title should be updated")
        self.log("Text updated successfully")
    
    def test_lock(self):
        """POST /api/poems/{id}/lock - Lock the poem."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/lock", timeout=10)
        self.assert_status(r, 200, "Failed to lock poem")
        poem = r.json()
        self.assert_true(poem['locked'] == True, "Poem should be locked")
        self.assert_true(poem['status'] == 'locked', f"Status should be 'locked', got: {poem['status']}")
        self.log("Poem locked successfully")
    
    def test_edit_locked_fails(self):
        """PUT /api/poems/{id}/text - Verify editing locked poem fails."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        payload = {'punjabi_text': 'Should fail'}
        r = requests.put(f"{BASE_URL}/poems/{self.poem_id}/text", json=payload, timeout=10)
        self.assert_status(r, 400, "Should return 400 for locked poem")
        self.assert_true('locked' in r.text.lower(), "Error message should mention 'locked'")
        self.log("Correctly rejected edit on locked poem")
    
    def test_unlock(self):
        """POST /api/poems/{id}/unlock - Unlock the poem."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/unlock", timeout=10)
        self.assert_status(r, 200, "Failed to unlock poem")
        poem = r.json()
        self.assert_true(poem['locked'] == False, "Poem should be unlocked")
        self.log("Poem unlocked successfully")
        
        # Lock it again for translation
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/lock", timeout=10)
        self.assert_status(r, 200)
        self.log("Re-locked poem for translation")
    
    def test_translate(self):
        """POST /api/poems/{id}/translate - Translate to all 5 languages."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        self.log("Starting translation... (this may take 40-80 seconds)")
        start = time.time()
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/translate", json={}, timeout=180)
        elapsed = time.time() - start
        
        self.assert_status(r, 200, "Translation failed")
        poem = r.json()
        self.assert_in('translations', poem)
        trans = poem['translations']
        
        # Check all 5 languages
        required_langs = ['hindi', 'english', 'urdu', 'shahmukhi', 'pashto']
        for lang in required_langs:
            self.assert_in(lang, trans, f"Missing translation for {lang}")
            self.assert_in('translation', trans[lang], f"Missing 'translation' field for {lang}")
            self.assert_in('meaning', trans[lang], f"Missing 'meaning' field for {lang}")
            self.assert_true(len(trans[lang]['translation']) > 0, f"Translation for {lang} is empty")
            self.assert_true(len(trans[lang]['meaning']) > 0, f"Meaning for {lang} is empty")
        
        self.log(f"Translation completed in {elapsed:.1f}s. All 5 languages present.")
        self.log(f"English translation preview: {trans['english']['translation'][:100]}...")
    
    def test_update_translation(self):
        """PUT /api/poems/{id}/translations/english - Edit English translation."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        payload = {
            'translation': 'Custom English translation',
            'meaning': 'Custom meaning explanation'
        }
        r = requests.put(f"{BASE_URL}/poems/{self.poem_id}/translations/english", json=payload, timeout=10)
        self.assert_status(r, 200, "Failed to update translation")
        poem = r.json()
        self.assert_true(poem['translations']['english']['translation'] == 'Custom English translation',
                        "Translation should be updated")
        self.assert_true(poem['translations']['english']['meaning'] == 'Custom meaning explanation',
                        "Meaning should be updated")
        self.log("Translation updated successfully")
    
    def test_generate_audio(self):
        """POST /api/poems/{id}/audio - Generate audio with Sarvam TTS."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        self.log("Starting TTS audio generation... (this may take 5-15 seconds)")
        start = time.time()
        payload = {'voice': 'anushka', 'pace': 1.0}
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/audio", json=payload, timeout=60)
        elapsed = time.time() - start
        
        self.assert_status(r, 200, "Audio generation failed")
        poem = r.json()
        self.assert_in('audio_takes', poem)
        self.assert_true(len(poem['audio_takes']) > 0, "Should have at least one audio take")
        
        take = poem['audio_takes'][0]
        self.audio_take_id = take['id']
        self.assert_in('url', take)
        self.assert_in('voice', take)
        self.assert_in('characters', take)
        self.assert_true('/api/files/' in take['url'], f"Audio URL should contain /api/files/. Got: {take['url']}")
        
        self.log(f"Audio generated in {elapsed:.1f}s. Take ID: {self.audio_take_id}")
        self.log(f"Voice: {take['voice']}, Characters: {take['characters']}, URL: {take['url']}")
        
        # Fetch the audio file
        full_url = f"https://dhvani-punjab.preview.emergentagent.com{take['url']}"
        r = requests.get(full_url, timeout=10)
        self.assert_status(r, 200, f"Failed to fetch audio from {full_url}")
        content_type = r.headers.get('content-type', '').lower()
        self.assert_true('audio' in content_type or 'mpeg' in content_type or 'mp3' in content_type,
                        f"Content-Type should be audio/mpeg, got: {content_type}")
        self.assert_true(len(r.content) > 1000, "Audio file should be non-empty")
        self.log(f"Audio file fetched successfully. Size: {len(r.content)} bytes")
    
    def test_generate_video(self):
        """POST /api/poems/{id}/video - Generate video with ffmpeg."""
        if not self.poem_id or not self.audio_take_id:
            raise AssertionError("No poem_id or audio_take_id available")
        
        self.log("Starting video generation... (this may take 2-5 seconds)")
        start = time.time()
        payload = {
            'audio_take_id': self.audio_take_id,
            'theme': 'paper',
            'ratio': '9:16'
        }
        r = requests.post(f"{BASE_URL}/poems/{self.poem_id}/video", json=payload, timeout=60)
        elapsed = time.time() - start
        
        self.assert_status(r, 200, "Video generation failed")
        poem = r.json()
        self.assert_in('videos', poem)
        self.assert_true(len(poem['videos']) > 0, "Should have at least one video")
        
        video = poem['videos'][0]
        self.video_id = video['id']
        self.assert_in('url', video)
        self.assert_in('theme', video)
        self.assert_in('ratio', video)
        self.assert_true('/api/files/' in video['url'], f"Video URL should contain /api/files/. Got: {video['url']}")
        
        self.log(f"Video generated in {elapsed:.1f}s. Video ID: {self.video_id}")
        self.log(f"Theme: {video['theme']}, Ratio: {video['ratio']}, URL: {video['url']}")
        
        # Fetch the video file
        full_url = f"https://dhvani-punjab.preview.emergentagent.com{video['url']}"
        r = requests.get(full_url, timeout=10)
        self.assert_status(r, 200, f"Failed to fetch video from {full_url}")
        content_type = r.headers.get('content-type', '').lower()
        self.assert_true('video' in content_type or 'mp4' in content_type,
                        f"Content-Type should be video/mp4, got: {content_type}")
        self.assert_true(len(r.content) > 1000, "Video file should be non-empty")
        self.log(f"Video file fetched successfully. Size: {len(r.content)} bytes")
    
    def test_captions(self):
        """GET /api/poems/{id}/captions - Get social media captions."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        r = requests.get(f"{BASE_URL}/poems/{self.poem_id}/captions", timeout=10)
        self.assert_status(r, 200, "Failed to get captions")
        captions = r.json()
        
        required_keys = ['instagram', 'youtube', 'facebook', 'combined_text', 'hashtags']
        for key in required_keys:
            self.assert_in(key, captions, f"Missing caption key: {key}")
            if key != 'hashtags':
                self.assert_true(len(captions[key]) > 0, f"Caption {key} is empty")
        
        self.assert_true(isinstance(captions['hashtags'], list), "Hashtags should be a list")
        self.log(f"Captions generated. Keys: {list(captions.keys())}")
        self.log(f"Instagram caption preview: {captions['instagram'][:100]}...")
    
    def test_export(self):
        """GET /api/poems/{id}/export - Export zip bundle."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        self.log("Exporting zip bundle...")
        r = requests.get(f"{BASE_URL}/poems/{self.poem_id}/export", timeout=30)
        self.assert_status(r, 200, "Failed to export")
        
        content_type = r.headers.get('content-type', '').lower()
        self.assert_true('application/zip' in content_type,
                        f"Content-Type should be application/zip, got: {content_type}")
        self.assert_true(len(r.content) > 1000, "Zip file should be non-empty")
        
        self.log(f"Export successful. Zip size: {len(r.content)} bytes")
    
    def test_cost_summary(self):
        """GET /api/cost/summary - Get cost summary."""
        r = requests.get(f"{BASE_URL}/cost/summary", timeout=10)
        self.assert_status(r, 200, "Failed to get cost summary")
        cost = r.json()
        
        required_keys = ['total_usd', 'by_step', 'poems_by_status', 'poem_count']
        for key in required_keys:
            self.assert_in(key, cost, f"Missing cost key: {key}")
        
        # Check by_step has expected keys
        by_step = cost['by_step']
        expected_steps = ['ocr', 'translation', 'tts', 'video']
        for step in expected_steps:
            self.assert_in(step, by_step, f"Missing step in by_step: {step}")
            self.assert_true(by_step[step] > 0, f"Step {step} should have non-zero cost")
        
        self.log(f"Cost summary: Total ${cost['total_usd']:.4f}, Poems: {cost['poem_count']}")
        self.log(f"By step: {cost['by_step']}")
    
    def test_delete_audio(self):
        """DELETE /api/poems/{id}/audio/{take_id} - Delete audio take."""
        if not self.poem_id or not self.audio_take_id:
            raise AssertionError("No poem_id or audio_take_id available")
        
        r = requests.delete(f"{BASE_URL}/poems/{self.poem_id}/audio/{self.audio_take_id}", timeout=10)
        self.assert_status(r, 200, "Failed to delete audio")
        poem = r.json()
        
        # Verify take is removed
        take_ids = [t['id'] for t in poem.get('audio_takes', [])]
        self.assert_true(self.audio_take_id not in take_ids, "Audio take should be removed")
        self.log(f"Audio take {self.audio_take_id} deleted successfully")
    
    def test_delete_poem(self):
        """DELETE /api/poems/{id} - Delete the poem."""
        if not self.poem_id:
            raise AssertionError("No poem_id available")
        
        r = requests.delete(f"{BASE_URL}/poems/{self.poem_id}", timeout=10)
        self.assert_status(r, 200, "Failed to delete poem")
        
        # Verify poem is gone
        r = requests.get(f"{BASE_URL}/poems/{self.poem_id}", timeout=10)
        self.assert_status(r, 404, "Poem should return 404 after deletion")
        self.log(f"Poem {self.poem_id} deleted successfully")
    
    def run_all(self):
        """Run all tests in order."""
        self.log("\n" + "="*60)
        self.log("DHVANI BACKEND API TEST SUITE")
        self.log("="*60)
        
        # Health check
        self.test("Health Check", self.test_health)
        
        # Create poem and verify image
        self.test("Create Poem", self.test_create_poem)
        self.test("Fetch Uploaded Image", self.test_fetch_image)
        self.test("List Poems", self.test_list_poems)
        
        # OCR pipeline
        self.test("Run OCR", self.test_ocr)
        self.test("Update Text (Unlocked)", self.test_update_text)
        
        # Lock/unlock
        self.test("Lock Poem", self.test_lock)
        self.test("Edit Locked Poem (Should Fail)", self.test_edit_locked_fails)
        self.test("Unlock Poem", self.test_unlock)
        
        # Translation
        self.test("Translate to 5 Languages", self.test_translate)
        self.test("Update Translation", self.test_update_translation)
        
        # Audio
        self.test("Generate Audio (TTS)", self.test_generate_audio)
        
        # Video
        self.test("Generate Video", self.test_generate_video)
        
        # Captions & Export
        self.test("Get Captions", self.test_captions)
        self.test("Export Zip Bundle", self.test_export)
        
        # Cost
        self.test("Cost Summary", self.test_cost_summary)
        
        # Cleanup
        self.test("Delete Audio Take", self.test_delete_audio)
        self.test("Delete Poem", self.test_delete_poem)
        
        # Summary
        self.log("\n" + "="*60)
        self.log("TEST SUMMARY")
        self.log("="*60)
        self.log(f"Total tests: {self.tests_run}")
        self.log(f"Passed: {self.tests_passed}")
        self.log(f"Failed: {self.tests_run - self.tests_passed}")
        self.log(f"Success rate: {100 * self.tests_passed / self.tests_run:.1f}%")
        
        return 0 if self.tests_passed == self.tests_run else 1

if __name__ == '__main__':
    tester = DhvaniTester()
    sys.exit(tester.run_all())
