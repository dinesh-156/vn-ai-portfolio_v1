#!/usr/bin/env python3
"""Create a fully processed poem for frontend testing."""
import requests
import time

BASE_URL = "https://dhvani-punjab.preview.emergentagent.com/api"
SAMPLE_IMAGE = "/app/tests/poc/samples/sample3.jpg"

print("Creating test poem for frontend...")

# 1. Create poem
with open(SAMPLE_IMAGE, 'rb') as f:
    files = {'file': ('sample3.jpg', f, 'image/jpeg')}
    data = {'title': 'Frontend Test Poem'}
    r = requests.post(f"{BASE_URL}/poems", files=files, data=data, timeout=30)
poem = r.json()
poem_id = poem['id']
print(f"✓ Created poem: {poem_id}")

# 2. Run OCR
print("Running OCR...")
r = requests.post(f"{BASE_URL}/poems/{poem_id}/ocr", timeout=180)
print(f"✓ OCR completed")

# 3. Lock
r = requests.post(f"{BASE_URL}/poems/{poem_id}/lock", timeout=10)
print(f"✓ Locked poem")

# 4. Translate
print("Translating...")
r = requests.post(f"{BASE_URL}/poems/{poem_id}/translate", json={}, timeout=180)
print(f"✓ Translation completed")

# 5. Generate audio
print("Generating audio...")
r = requests.post(f"{BASE_URL}/poems/{poem_id}/audio", json={'voice': 'anushka', 'pace': 1.0}, timeout=60)
poem = r.json()
audio_take_id = poem['audio_takes'][0]['id']
print(f"✓ Audio generated: {audio_take_id}")

# 6. Generate video
print("Generating video...")
r = requests.post(f"{BASE_URL}/poems/{poem_id}/video", 
                 json={'audio_take_id': audio_take_id, 'theme': 'paper', 'ratio': '9:16'}, 
                 timeout=60)
print(f"✓ Video generated")

print(f"\n✅ Test poem ready: {poem_id}")
print(f"URL: https://dhvani-punjab.preview.emergentagent.com/poems/{poem_id}")
