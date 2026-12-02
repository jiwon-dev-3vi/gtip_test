import os
from pathlib import Path

import mariadb
from flask import Flask, jsonify, request, send_from_directory


app = Flask(__name__, static_folder=None)
static_root = Path(__file__).resolve().parents[1] / "frontend" / "dist"
measurements = {"temperature": {"label": "온도"}}


@app.post("/api/errors/<kind>")
def trigger_error(kind: str):
    if kind == "server":
        measurement = measurements[request.args.get("metric", "")]
        return jsonify(label=measurement["label"])
    if kind != "database":
        return jsonify(error="Unknown action"), 404

    url = os.getenv("DATABASE_URL") or os.getenv("MARIADB_URL")
    if not url:
        return jsonify(error="Database connection is not configured"), 503
    if url.startswith("mysql://"):
        url = "mariadb://" + url[len("mysql://"):]
    with mariadb.connect(url, connect_timeout=5) as db:
        with db.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) FROM measurments")
            return jsonify(total=cursor.fetchone()[0])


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
