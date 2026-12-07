from _common import create_all_tables, get_session, load_envelope
from app.models import Brand


def run():
    create_all_tables()
    items = load_envelope("brands.txt", "brands")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(Brand).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = Brand(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("name", "")
            row.subdomain = it.get("subdomain")
            row.brand_url = it.get("brand_url")
            row.active = it.get("active", True)
            row.is_default = it.get("default", False)
            row.ticket_form_ids = it.get("ticket_form_ids", [])
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"brands imported: {n}")


if __name__ == "__main__":
    run()
