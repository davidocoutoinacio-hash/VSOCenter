import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.security import StaffRole, hash_password  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models import User  # noqa: E402


def main():
    if len(sys.argv) != 4:
        print('Uso: python scripts/bootstrap_admin.py email "Nome" senha')
        sys.exit(1)
    email, name, password = sys.argv[1], sys.argv[2], sys.argv[3]

    db = SessionLocal()
    try:
        user = db.query(User).filter_by(email=email).one_or_none()
        if user is None:
            user = User(name=name, email=email, role="agent", zendesk_id=0)
            db.add(user)
            db.flush()
            user.zendesk_id = 9_000_000_000_000 + user.id
        user.staff_role = StaffRole.admin.value
        user.password_hash = hash_password(password)
        user.must_change_password = False
        user.active = True
        db.commit()
        print(f"OK: {email} (user id {user.id}) is now admin.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
