from _common import create_all_tables, get_session, load_many
from app.models import Automation

FILES = ["automacao_!.txt", "automacao_2.txt"]


def run():
    create_all_tables()
    items = load_many(FILES, "automations")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(Automation).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = Automation(zendesk_id=it["id"])
                db.add(row)
            row.title = it.get("title", "") or ""
            row.active = it.get("active", True)
            row.position = it.get("position", 0)
            row.conditions = it.get("conditions", {}) or {}
            row.actions = it.get("actions", []) or []
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"automations imported: {n}")


if __name__ == "__main__":
    run()
