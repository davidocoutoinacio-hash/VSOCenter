from _common import create_all_tables, get_session, load_many
from app.models import User

FILES = ["users_1.txt", "users_2.txt"]


def run():
    create_all_tables()
    items = load_many(FILES, "users")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(User).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = User(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("name", "") or ""
            row.email = it.get("email")
            row.role = it.get("role", "end-user")
            row.active = it.get("active", True)
            row.default_group_id = it.get("default_group_id")
            row.organization_id = it.get("organization_id")
            row.tags = it.get("tags", []) or []
            row.user_fields = it.get("user_fields", {}) or {}
            row.ticket_restriction = it.get("ticket_restriction")
            row.raw = it
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"users imported: {n}")


if __name__ == "__main__":
    run()
