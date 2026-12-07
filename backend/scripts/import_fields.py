from _common import create_all_tables, get_session, load_envelope
from app.models import TicketField
from app.services.field_map import FIELD_MAP


def run():
    create_all_tables()
    items = load_envelope("campo_personalizado.txt", "ticket_fields")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(TicketField).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = TicketField(zendesk_id=it["id"])
                db.add(row)
            row.type = it.get("type", "")
            row.title = it.get("title", "") or ""
            row.semantic_key = FIELD_MAP.get(it["id"])
            row.description = it.get("description")
            row.active = it.get("active", True)
            row.required = it.get("required", False)
            row.position = it.get("position", 0)
            row.custom_field_options = it.get("custom_field_options", []) or []
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"ticket_fields imported: {n}")


if __name__ == "__main__":
    run()
