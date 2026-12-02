import os
import traceback
from pathlib import Path
from uuid import uuid4

import redis
import sentry_sdk
import uvicorn
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles


if os.getenv("SENTRY_DSN") and not sentry_sdk.is_initialized():
    sentry_sdk.init(dsn=os.environ["SENTRY_DSN"], send_default_pii=False, traces_sample_rate=0.0)
sentry_sdk.set_tag("fixture", "backend-fastapi-redis")
sentry_sdk.set_tag("layer", "server")

app = FastAPI()
static_root = Path(__file__).resolve().parent / "public"


@app.post("/api/errors/{kind}")
def trigger_error(kind: str):
    if kind not in {"database", "server"}:
        return JSONResponse({"error": "Unknown error case"}, status_code=404)
    if kind == "database" and not os.getenv("REDIS_URL"):
        return JSONResponse({"kind": kind, "error": "DatabaseConfigurationError", "message": "Set REDIS_URL before triggering the Redis error."}, status_code=503)
    client = None
    key = "gtip-test:backend-fastapi:" + str(uuid4())
    try:
        if kind == "server":
            raise RuntimeError("backend-fastapi-redis: server exception")
        client = redis.Redis.from_url(os.environ["REDIS_URL"], socket_connect_timeout=5, socket_timeout=5)
        client.set(key, "fixture-value", ex=30)
        client.lpush(key, "fixture-value")
    except Exception as error:
        with sentry_sdk.new_scope() as scope:
            scope.set_tag("error_case", kind)
            event_id = sentry_sdk.capture_exception(error) if sentry_sdk.is_initialized() else None
        traceback.print_exception(type(error), error, error.__traceback__)
        body = {"kind": kind, "error": type(error).__name__, "message": str(error), "eventId": event_id}
        return JSONResponse(body, status_code=500)
    finally:
        if client:
            try:
                client.delete(key)
            except redis.exceptions.RedisError:
                pass
            client.close()
    return {"kind": kind, "message": "Expected failure did not occur"}


app.mount("/", StaticFiles(directory=static_root, html=True), name="panel")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
