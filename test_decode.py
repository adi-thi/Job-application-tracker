import base64
import hmac
import hashlib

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

secret = os.environ.get('SUPABASE_JWT_SECRET')

if not secret:
    raise ValueError(
        "SUPABASE_JWT_SECRET is missing! "
        "Please set it in your environment or in a .env file (e.g. backend/.env)."
    )

try:
    decoded = base64.b64decode(secret)
    print("Base64 decode length:", len(decoded))
except Exception as e:
    print("Base64 decode error:", e)

# Now check JWT signature with pyjwt if we can install it
