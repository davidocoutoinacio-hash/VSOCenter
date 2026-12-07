from _common import create_all_tables, get_session, load_many
from app.models import Group

FILES = ["gb_1.txt", "gb_2.txt", "gb_3.txt", "gb_4.txt", "gb_5.txt"]


def run():
    create_all_tables()
    items = load_many(FILES, "groups")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(Group).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = Group(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("name", "")
            row.description = it.get("description")
            row.is_public = it.get("is_public", True)
            row.default = it.get("default", False)
            row.deleted = it.get("deleted", False)
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"groups imported: {n}")


if __name__ == "__main__":
    run()
