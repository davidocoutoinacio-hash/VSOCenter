from _common import create_all_tables, get_session, load_envelope
from app.models import CustomStatus


def run():
    create_all_tables()
    items = load_envelope("cs.txt", "custom_statuses")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(CustomStatus).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = CustomStatus(zendesk_id=it["id"])
                db.add(row)
            row.status_category = it.get("status_category", "")
            row.agent_label = it.get("agent_label", "")
            row.end_user_label = it.get("end_user_label")
            row.description = it.get("description")
            row.active = it.get("active", True)
            row.default = it.get("default", False)
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"custom_statuses imported: {n}")


if __name__ == "__main__":
    run()
