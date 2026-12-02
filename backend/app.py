import os
import sqlite3
import traceback
from contextlib import closing
from pathlib import Path

import sentry_sdk
from flask import Flask, jsonify, send_from_directory


if os.getenv("SENTRY_DSN") and not sentry_sdk.is_initialized():
    sentry_sdk.init(dsn=os.environ["SENTRY_DSN"], send_default_pii=False, traces_sample_rate=0.0)
sentry_sdk.set_tag("fixture", "fullstack-vue-flask")
sentry_sdk.set_tag("layer", "server")

app = Flask(__name__, static_folder=None)
static_root = Path(__file__).resolve().parents[1] / "frontend" / "dist"


@app.post("/api/errors/<kind>")
def trigger_error(kind: str):
    if kind not in {"database", "server"}:
        return jsonify(error="Unknown error case"), 404
    try:
        if kind == "server":
            raise RuntimeError("fullstack-vue-flask: server exception")
        with closing(sqlite3.connect(":memory:")) as db:
            db.execute("SELECT id FROM gtip_missing_measurements").fetchall()
    except (sqlite3.DatabaseError, RuntimeError) as error:
        with sentry_sdk.new_scope() as scope:
            scope.set_tag("error_case", kind)
            event_id = sentry_sdk.capture_exception(error) if sentry_sdk.is_initialized() else None
        traceback.print_exception(type(error), error, error.__traceback__)
        body = {"kind": kind, "error": type(error).__name__, "message": str(error), "eventId": event_id}
        return jsonify(body), 500
    return jsonify(kind=kind, message="Expected failure did not occur")


@app.get("/")
def index():
    if not (static_root / "index.html").is_file():
        return "Build the frontend with npm run build, or start its Vite dev server.", 503
    return send_from_directory(static_root, "index.html")


@app.get("/<path:filename>")
def asset(filename: str):
    return send_from_directory(static_root, filename)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8000")), debug=False)
