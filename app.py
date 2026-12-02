import os
import sqlite3
import traceback
from contextlib import closing
from pathlib import Path

import sentry_sdk
import uvicorn
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles


if os.getenv("SENTRY_DSN") and not sentry_sdk.is_initialized():
    sentry_sdk.init(dsn=os.environ["SENTRY_DSN"], send_default_pii=False, traces_sample_rate=0.0)
sentry_sdk.set_tag("fixture", "backend-fastapi")
sentry_sdk.set_tag("layer", "server")

app = FastAPI()
static_root = Path(__file__).resolve().parent / "public"


@app.post("/api/errors/{kind}")
def trigger_error(kind: str):
    if kind not in {"database", "server"}:
        return JSONResponse({"error": "Unknown error case"}, status_code=404)
    try:
        if kind == "server":
            raise RuntimeError("backend-fastapi: server exception")
        with closing(sqlite3.connect(":memory:")) as db:
            db.execute("SELECT id FROM gtip_missing_measurements").fetchall()
    except (sqlite3.DatabaseError, RuntimeError) as error:
        with sentry_sdk.new_scope() as scope:
            scope.set_tag("error_case", kind)
            event_id = sentry_sdk.capture_exception(error) if sentry_sdk.is_initialized() else None
        traceback.print_exception(type(error), error, error.__traceback__)
        body = {"kind": kind, "error": type(error).__name__, "message": str(error), "eventId": event_id}
        return JSONResponse(body, status_code=500)
    return {"kind": kind, "message": "Expected failure did not occur"}


app.mount("/", StaticFiles(directory=static_root, html=True), name="panel")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
