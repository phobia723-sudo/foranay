import hashlib
import hmac
import json
import os
import sqlite3
import time
from urllib.parse import parse_qsl

from flask import Flask, jsonify, request, send_from_directory

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("STARLIGHT_DB", os.path.join(APP_DIR, "starlight.sqlite3"))
BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()

app = Flask(__name__, static_folder=None)


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("""
        CREATE TABLE IF NOT EXISTS game_state (
            player_key TEXT PRIMARY KEY,
            current_level INTEGER NOT NULL DEFAULT 0,
            heart_count INTEGER NOT NULL DEFAULT 0,
            inventory_json TEXT NOT NULL DEFAULT '[]',
            updated_at INTEGER NOT NULL
        )
    """)
    conn.commit()
    return conn


def telegram_user_key(init_data):
    """Validate Telegram Mini App initData and return a stable Telegram user key."""
    if not BOT_TOKEN or not init_data:
        return None
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = pairs.pop("hash", None)
        if not received_hash:
            return None

        auth_date = int(pairs.get("auth_date", "0"))
        # Reject stale launch data (24 hours).
        if abs(int(time.time()) - auth_date) > 86400:
            return None

        data_check_string = "\n".join(
            f"{key}={value}" for key, value in sorted(pairs.items())
        )
        secret_key = hmac.new(
            b"WebAppData", BOT_TOKEN.encode("utf-8"), hashlib.sha256
        ).digest()
        calculated = hmac.new(
            secret_key, data_check_string.encode("utf-8"), hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(calculated, received_hash):
            return None

        user = json.loads(pairs.get("user", "{}"))
        user_id = user.get("id")
        return f"telegram:{user_id}" if user_id else None
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


def player_key():
    init_data = request.headers.get("X-Telegram-Init-Data", "")
    verified = telegram_user_key(init_data)
    if verified:
        return verified

    # Guest IDs are for local testing / non-Telegram preview only.
    guest_id = request.args.get("guestId") or (request.get_json(silent=True) or {}).get("guestId")
    if guest_id and len(guest_id) <= 100:
        return f"guest:{guest_id}"
    return None


def read_state(key):
    if not key:
        return None
    with db() as conn:
        row = conn.execute(
            "SELECT current_level, heart_count, inventory_json FROM game_state WHERE player_key=?",
            (key,),
        ).fetchone()
    if not row:
        return None
    try:
        inventory = json.loads(row["inventory_json"])
    except json.JSONDecodeError:
        inventory = []
    return {
        "currentLevel": row["current_level"],
        "heartCount": row["heart_count"],
        "inventory": inventory if isinstance(inventory, list) else [],
    }


@app.get("/")
def index():
    return send_from_directory(APP_DIR, "index.html")


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "STARLIGHT Python backend"})


@app.get("/api/state")
def get_state():
    key = player_key()
    if not key:
        return jsonify({"state": None, "storage": "local"}), 200
    return jsonify({"state": read_state(key), "storage": "sqlite"})


@app.post("/api/state")
def save_state():
    data = request.get_json(silent=True) or {}
    key = player_key()
    if not key:
        return jsonify({"ok": False, "error": "No valid player session"}), 400

    try:
        current_level = max(0, min(5, int(data.get("currentLevel", 0))))
        heart_count = max(0, min(1000000, int(data.get("heartCount", 0))))
        inventory = data.get("inventory", [])
        if not isinstance(inventory, list):
            inventory = []
        inventory = inventory[:20]
        inventory_json = json.dumps(inventory, ensure_ascii=False)

        with db() as conn:
            conn.execute("""
                INSERT INTO game_state(player_key, current_level, heart_count, inventory_json, updated_at)
                VALUES(?,?,?,?,?)
                ON CONFLICT(player_key) DO UPDATE SET
                    current_level=excluded.current_level,
                    heart_count=excluded.heart_count,
                    inventory_json=excluded.inventory_json,
                    updated_at=excluded.updated_at
            """, (key, current_level, heart_count, inventory_json, int(time.time())))
        return jsonify({"ok": True})
    except (ValueError, TypeError):
        return jsonify({"ok": False, "error": "Invalid game state"}), 400


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    app.run(host="0.0.0.0", port=port, debug=False)
