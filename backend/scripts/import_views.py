from _common import create_all_tables, get_session, load_many
from app.models import View

FILES = ["views_1.txt", "views_2.txt"]


def run():
    create_all_tables()
    items = load_many(FILES, "views")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(View).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = View(zendesk_id=it["id"])
                db.add(row)
            row.title = it.get("title", "") or ""
            row.active = it.get("active", True)
            row.position = it.get("position", 0)
            row.conditions = it.get("conditions", {}) or {}
            row.execution = it.get("execution", {}) or {}
            row.restriction = it.get("restriction")
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"views imported: {n}")


if __name__ == "__main__":
    run()
