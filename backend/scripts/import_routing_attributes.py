from _common import create_all_tables, get_session, load_envelope
from app.models import RoutingAttribute


def run():
    create_all_tables()
    items = load_envelope("atributtes_1.txt", "attributes")
    db = get_session()
    n = 0
    try:
        for it in items:
            zid = str(it["id"])
            row = db.query(RoutingAttribute).filter_by(zendesk_id=zid).one_or_none()
            if row is None:
                row = RoutingAttribute(zendesk_id=zid)
                db.add(row)
            row.name = it.get("name", "") or ""
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"routing_attributes imported: {n}")


if __name__ == "__main__":
    run()
