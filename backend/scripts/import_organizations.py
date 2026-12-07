from _common import create_all_tables, get_session, load_envelope
from app.models import Organization


def run():
    create_all_tables()
    items = load_envelope("org_1.txt", "organizations")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(Organization).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = Organization(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("name", "") or ""
            row.external_id = it.get("external_id")
            row.group_id = it.get("group_id")
            row.tags = it.get("tags", []) or []
            row.organization_fields = it.get("organization_fields", {}) or {}
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"organizations imported: {n}")


if __name__ == "__main__":
    run()
