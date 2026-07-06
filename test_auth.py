import urllib.request
import json
import ssl

import os

def load_env():
    # Simple manual parser to avoid extra dependencies like python-dotenv
    for path in ['.env', 'backend/.env']:
        if os.path.exists(path):
            with open(path, 'r') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#') and '=' in line:
                        k, v = line.split('=', 1)
                        os.environ.setdefault(k.strip(), v.strip())

load_env()

SUPABASE_URL = os.environ.get('SUPABASE_URL_API') or 'https://tsecjuewgssefnmmeiqc.supabase.co'
SUPABASE_ANON_KEY = os.environ.get('SUPABASE_ANON_KEY')

if not SUPABASE_ANON_KEY:
    raise ValueError(
        "SUPABASE_ANON_KEY is missing! "
        "Please set it in your environment or in a .env file (e.g. backend/.env)."
    )

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

# 1. Sign Up
req = urllib.request.Request(f"{SUPABASE_URL}/auth/v1/signup", 
    data=json.dumps({"email":"test3@test.com", "password":"password123"}).encode('utf-8'),
    headers={"apikey": SUPABASE_ANON_KEY, "Content-Type": "application/json"})
try:
    res = urllib.request.urlopen(req, context=ctx)
    data = json.loads(res.read())
except urllib.error.HTTPError as e:
    # If already registered
    req = urllib.request.Request(f"{SUPABASE_URL}/auth/v1/token?grant_type=password", 
        data=json.dumps({"email":"test3@test.com", "password":"password123"}).encode('utf-8'),
        headers={"apikey": SUPABASE_ANON_KEY, "Content-Type": "application/json"})
    res = urllib.request.urlopen(req, context=ctx)
    data = json.loads(res.read())

access_token = data.get('access_token')

if access_token:
    print("Got access token")
    # 2. Curl Spring
    req_spring = urllib.request.Request("http://localhost:8080/api/jobs",
        headers={"Authorization": f"Bearer {access_token}"})
    try:
        res_spring = urllib.request.urlopen(req_spring)
        print("Spring Boot status:", res_spring.status)
    except urllib.error.HTTPError as e:
        print("Spring Boot error:", e.code)

