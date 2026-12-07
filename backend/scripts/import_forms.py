from _common import create_all_tables, get_session, load_envelope
from app.models import TicketForm


def run():
    create_all_tables()
    items = load_envelope("tickets_Forms.txt", "ticket_forms")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(TicketForm).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = TicketForm(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("raw_name") or it.get("name") or ""
            row.display_name = it.get("raw_display_name") or it.get("display_name")
            row.end_user_visible = it.get("end_user_visible", True)
            row.active = it.get("active", True)
            row.position = it.get("position", 0)
            row.ticket_field_ids = it.get("ticket_field_ids", [])
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"ticket_forms imported: {n}")


if __name__ == "__main__":
    run()
