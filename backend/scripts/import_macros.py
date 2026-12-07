from _common import create_all_tables, get_session, load_many
from app.models import Macro, MacroAction

FILES = [
    "macros_1.txt",
    "mc_2.txt",
    "mc_3.txt",
    "mc_4.txt",
    "mc_5.txt",
    "mc_6.txt",
    "mc_7.txt",
    "mc_8.txt",
    "mc_9.txt",
    "mc_10.txt",
    "mc_11.txt",
    "mc_12.txt",
    "mc_13.txt",
    "mc_14.txt",
]


def run():
    create_all_tables()
    items = load_many(FILES, "macros")
    db = get_session()
    n = 0
    try:
        for it in items:
            row = db.query(Macro).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = Macro(zendesk_id=it["id"])
                db.add(row)
            row.title = it.get("title", "") or ""
            row.active = it.get("active", True)
            row.position = it.get("position", 0)
            row.description = it.get("description")
            row.restriction = it.get("restriction")
            actions = it.get("actions", []) or []
            row.actions = actions
            row.raw = it
            db.flush()

            db.query(MacroAction).filter_by(macro_id=row.id).delete()
            for pos, action in enumerate(actions):
                db.add(
                    MacroAction(
                        macro_id=row.id,
                        position=pos,
                        field=action.get("field", ""),
                        value=action.get("value"),
                    )
                )
            n += 1
        db.commit()
    finally:
        db.close()
    print(f"macros imported: {n}")


if __name__ == "__main__":
    run()
