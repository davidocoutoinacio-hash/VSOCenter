import json
import os

FIELD_MAP: dict[int, str] = {int(k): v for k, v in json.loads(os.getenv("FIELD_MAP_JSON") or "{}").items()}
