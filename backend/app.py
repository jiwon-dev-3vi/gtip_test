import os
import traceback
from pathlib import Path
from urllib.parse import unquote, urlsplit

import pymysql
import sentry_sdk
from flask import Flask, jsonify, send_from_directory


if os.getenv("SENTRY_DSN") and not sentry_sdk.is_initialized():
    sentry_sdk.init(dsn=os.environ["SENTRY_DSN"], send_default_pii=False, traces_sample_rate=0.0)
sentry_sdk.set_tag("fixture", "fullstack-vue-flask-mariadb")
sentry_sdk.set_tag("layer", "server")

app = Flask(__name__, static_folder=None)
static_root = Path(__file__).resolve().parents[1] / "frontend" / "dist"


@app.post("/api/errors/<kind>")
def trigger_error(kind: str):
    if kind not in {"database", "server"}:
        return jsonify(error="Unknown error case"), 404
    if kind == "database" and not os.getenv("MARIADB_URL"):
        return jsonify(kind=kind, error="DatabaseConfigurationError", message="Set MARIADB_URL before triggering the MariaDB error."), 503
    try:
        if kind == "server":
            raise RuntimeError("fullstack-vue-flask-mariadb: server exception")
        database_url = urlsplit(os.environ["MARIADB_URL"])
        db = pymysql.connect(
            host=database_url.hostname,
            port=database_url.port or 3306,
            user=unquote(database_url.username or ""),
            password=unquote(database_url.password or ""),
            database=unquote(database_url.path.lstrip("/")),
            connect_timeout=5,
        )
        try:
            with db.cursor() as cursor:
                cursor.execute("SELECT id FROM gtip_missing_measurements")
        finally:
            db.close()
    except Exception as error:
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
