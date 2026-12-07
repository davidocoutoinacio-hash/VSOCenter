from _common import create_all_tables, get_session, load_many
from app.models import Tag

FILES = [f"tags_{i}.txt" for i in range(1, 21)]


def run():
    create_all_tables()
    items = load_many(FILES, "tags")
    db = get_session()
    n = 0
    try:
        for it in items:
            name = it.get("name")
            if not name:
                continue
            row = db.query(Tag).filter_by(name=name).one_or_none()
            if row is None:
                row = Tag(name=name)
                db.add(row)
            row.count = it.get("count", 0)
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"tags imported: {n}")


if __name__ == "__main__":
    run()
