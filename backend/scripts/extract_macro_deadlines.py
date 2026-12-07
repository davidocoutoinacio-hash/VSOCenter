import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db.session import SessionLocal  # noqa: E402
from app.models import Macro  # noqa: E402

_TAG_RE = re.compile(r"<[^>]+>")
_PRAZO_RE = re.compile(r"prazo\b.{0,60}?(\d+)\s*(dias?|horas?)\b(\s*(úteis?|corridos?))?", re.IGNORECASE)

_HOURS_PER_BUSINESS_DAY = 8.0


def extract_deadline(comment_html: str) -> tuple[str, float] | None:
    if not comment_html:
        return None
    text = _TAG_RE.sub(" ", comment_html)
    match = _PRAZO_RE.search(text)
    if not match:
        return None
    n = int(match.group(1))
    unit = match.group(2).lower()
    qualifier = (match.group(4) or "").strip().lower()
    is_hours = unit.startswith("hora")
    hours = float(n) if is_hours else float(n) * _HOURS_PER_BUSINESS_DAY
    unit_label = ("hora" if n == 1 else "horas") if is_hours else ("dia" if n == 1 else "dias")
    label = f"{n} {unit_label}"
    if qualifier:
        label += f" {qualifier}"
    return label, hours


def main():
    db = SessionLocal()
    try:
        macros = db.query(Macro).all()
        updated = 0
        for macro in macros:
            comment_html = next(
                (a.get("value") for a in (macro.actions or []) if a.get("field") == "comment_value_html"), None
            )
            result = extract_deadline(comment_html)
            if result:
                macro.deadline_text, macro.deadline_hours = result
                updated += 1
            else:
                macro.deadline_text, macro.deadline_hours = None, None
        db.commit()
        print(f"{updated} de {len(macros)} macros com prazo extraído do texto de orientação.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
