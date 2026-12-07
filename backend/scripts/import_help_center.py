from _common import create_all_tables, get_session, load_envelope
from app.models import HelpCenterArticle, HelpCenterCategory, HelpCenterSection, User


def run():
    create_all_tables()
    categories = load_envelope("help_center_categories.json", "categories")
    sections = load_envelope("help_center_sections.json", "sections")
    articles = load_envelope("help_center_articles.json", "articles")

    db = get_session()
    try:
        for it in categories:
            row = db.query(HelpCenterCategory).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = HelpCenterCategory(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("name", "")
            row.description = it.get("description")
            row.position = it.get("position", 0)
            row.locale = it.get("locale")
            row.raw = it
        db.flush()

        category_by_zid = {c.zendesk_id: c.id for c in db.query(HelpCenterCategory).all()}

        for it in sections:
            row = db.query(HelpCenterSection).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = HelpCenterSection(zendesk_id=it["id"])
                db.add(row)
            row.name = it.get("name", "")
            row.description = it.get("description")
            row.position = it.get("position", 0)
            row.locale = it.get("locale")
            row.category_id = category_by_zid.get(it.get("category_id"))
            row.raw = it
        db.flush()

        section_by_zid = {s.zendesk_id: s.id for s in db.query(HelpCenterSection).all()}
        user_by_zid = {u.zendesk_id: u.id for u in db.query(User).all()}

        for it in articles:
            row = db.query(HelpCenterArticle).filter_by(zendesk_id=it["id"]).one_or_none()
            if row is None:
                row = HelpCenterArticle(zendesk_id=it["id"])
                db.add(row)
            row.title = it.get("title") or it.get("name") or ""
            row.body = it.get("body")
            row.position = it.get("position", 0)
            row.draft = it.get("draft", False)
            row.promoted = it.get("promoted", False)
            row.vote_sum = it.get("vote_sum", 0)
            row.vote_count = it.get("vote_count", 0)
            row.locale = it.get("locale")
            row.section_id = section_by_zid.get(it.get("section_id"))
            row.author_id = user_by_zid.get(it.get("author_id"))
            row.raw = it

        db.commit()
        print(f"help_center_categories imported: {len(categories)}")
        print(f"help_center_sections imported: {len(sections)}")
        print(f"help_center_articles imported: {len(articles)}")
    finally:
        db.close()


if __name__ == "__main__":
    run()
