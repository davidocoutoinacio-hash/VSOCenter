import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db.session import SessionLocal  # noqa: E402
from app.models import Macro, MacroFolder  # noqa: E402


def _find_or_create_folder(db, cache: dict, parent_id: int | None, name: str) -> MacroFolder:
    key = (parent_id, name)
    if key in cache:
        return cache[key]
    folder = db.query(MacroFolder).filter_by(parent_id=parent_id, name=name).one_or_none()
    if folder is None:
        folder = MacroFolder(parent_id=parent_id, name=name)
        db.add(folder)
        db.flush()
    cache[key] = folder
    return folder


def main():
    db = SessionLocal()
    try:
        cache: dict = {}
        macros = db.query(Macro).all()
        assigned = 0
        for macro in macros:
            segments = [s.strip() for s in (macro.title or "").split("::") if s.strip()]
            if len(segments) <= 1:
                macro.folder_id = None
                continue
            parent_id: int | None = None
            folder: MacroFolder | None = None
            for seg in segments[:-1]:
                folder = _find_or_create_folder(db, cache, parent_id, seg)
                parent_id = folder.id
            macro.folder_id = folder.id if folder else None
            assigned += 1
        db.commit()
        print(f"{assigned} de {len(macros)} macros com pasta atribuída ({len(cache)} pastas no total).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
