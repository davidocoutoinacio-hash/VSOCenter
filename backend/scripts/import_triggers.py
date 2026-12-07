from _common import create_all_tables, get_session, load_many
from app.models import Trigger

FILES = [f"tiggers_{i}.txt" for i in range(1, 17)]


def run():
    create_all_tables()
    items = load_many(FILES, "triggers")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(Trigger).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = Trigger(zendesk_id=it["id"])
                db.add(row)
            row.title = it.get("title", "") or ""
            row.active = it.get("active", True)
            row.position = it.get("position", 0)
            row.category_id = it.get("category_id")
            row.conditions = it.get("conditions", {}) or {}
            row.actions = it.get("actions", []) or []
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"triggers imported: {n}")


if __name__ == "__main__":
    run()
