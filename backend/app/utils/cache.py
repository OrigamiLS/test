import json
from typing import Any, Optional
from app.core.redis import get_redis

def get_cache(key: str) -> Optional[Any]:
    redis_client = get_redis()
    try:
        data = redis_client.get(key)
        if data:
            return json.loads(data)
        return None
    except Exception:
        return None

def set_cache(key: str, value: Any, expire: int = 300) -> bool:
    redis_client = get_redis()
    try:
        redis_client.setex(key, expire, json.dumps(value, default=str))
        return True
    except Exception:
        return False

def delete_cache(key: str) -> bool:
    redis_client = get_redis()
    try:
        redis_client.delete(key)
        return True
    except Exception:
        return False

def clear_pattern(pattern: str) -> bool:
    redis_client = get_redis()
    try:
        keys = redis_client.scan_iter(match=pattern)
        for key in keys:
            redis_client.delete(key)
        return True
    except Exception:
        return False
