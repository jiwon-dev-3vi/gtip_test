import os
from pathlib import Path
from uuid import uuid4

import redis
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles


app = FastAPI()
static_root = Path(__file__).resolve().parent / "public"
measurements = {"temperature": {"label": "온도"}}


@app.post("/api/errors/{kind}")
def trigger_error(kind: str, metric: str = ""):
    if kind == "server":
        return {"label": measurements[metric]["label"]}
    if kind != "database":
        raise HTTPException(status_code=404, detail="Unknown action")
    if not os.getenv("REDIS_URL"):
        raise HTTPException(status_code=503, detail="Redis connection is not configured")

    key = "measurements:recent:" + str(uuid4())
    with redis.Redis.from_url(os.environ["REDIS_URL"], socket_connect_timeout=5, socket_timeout=5) as client:
        client.set(key, '["temperature"]', ex=30)
        try:
            return {"measurements": client.lrange(key, 0, 9)}
        finally:
            try:
                client.delete(key)
            except redis.exceptions.RedisError:
                pass


app.mount("/", StaticFiles(directory=static_root, html=True), name="panel")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
