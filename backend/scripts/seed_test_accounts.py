import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.security import StaffRole, hash_password  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models import Team, TeamMembership, TeamSupervisor, User  # noqa: E402

TEST_PASSWORD = os.environ["TEST_PASSWORD"]


def _upsert(
    db, name: str, email: str, staff_role: str, reports_to_id: int | None, default_group_id: int | None = None
) -> User:
    user = db.query(User).filter_by(email=email).one_or_none()
    if user is None:
        user = User(name=name, email=email, role="agent", zendesk_id=0)
        db.add(user)
        db.flush()
        user.zendesk_id = 9_000_000_000_000 + user.id
    user.name = name
    user.staff_role = staff_role
    user.reports_to_id = reports_to_id
    user.password_hash = hash_password(TEST_PASSWORD)
    user.must_change_password = False
    user.active = True
    if default_group_id is not None:
        user.default_group_id = default_group_id
    db.flush()
    return user


def _upsert_team_supervisor(db, team: Team, supervisor: User) -> None:
    exists = db.query(TeamSupervisor).filter_by(team_id=team.id, user_id=supervisor.id).one_or_none()
    if exists is None:
        db.add(TeamSupervisor(team_id=team.id, user_id=supervisor.id))


def _upsert_team_membership(db, team: Team, atendente: User) -> None:
    existing = db.query(TeamMembership).filter_by(user_id=atendente.id).one_or_none()
    if existing is None:
        db.add(TeamMembership(team_id=team.id, user_id=atendente.id))
    elif existing.team_id != team.id:
        existing.team_id = team.id


def main():
    db = SessionLocal()
    try:
        admin = _upsert(db, "Admin Teste", "admin.teste@supercenter.local", StaffRole.admin.value, None)
        gerente = _upsert(
            db, "Gerente de Operação Teste", "gerente.teste@supercenter.local", StaffRole.gerente_operacao.value, None
        )
        coordenador = _upsert(
            db, "Coordenador Teste", "coordenador.teste@supercenter.local", StaffRole.coordenador.value, gerente.id
        )
        supervisor = _upsert(
            db, "Supervisor Teste", "supervisor.teste@supercenter.local", StaffRole.supervisor.value, coordenador.id
        )
        supervisor2 = _upsert(
            db,
            "Supervisor 2 Teste",
            "supervisor2.teste@supercenter.local",
            StaffRole.supervisor.value,
            coordenador.id,
        )
        atendente = _upsert(
            db,
            "Atendente Teste",
            "atendente.teste@supercenter.local",
            StaffRole.atendente.value,
            supervisor.id,
        )
        atendente2 = _upsert(
            db,
            "Atendente 2 Teste",
            "atendente2.teste@supercenter.local",
            StaffRole.atendente.value,
            supervisor.id,
        )
        analista = _upsert(db, "Analista Teste", "analista.teste@supercenter.local", StaffRole.analista.value, None)

        team = db.query(Team).filter_by(name="Time Teste").one_or_none()
        if team is None:
            team = Team(name="Time Teste")
            db.add(team)
            db.flush()
        _upsert_team_supervisor(db, team, supervisor)
        _upsert_team_supervisor(db, team, supervisor2)
        _upsert_team_membership(db, team, atendente)
        _upsert_team_membership(db, team, atendente2)

        db.commit()

        rows = [
            ("admin", admin),
            ("gerente_operacao", gerente),
            ("coordenador", coordenador),
            ("supervisor", supervisor),
            ("supervisor (2)", supervisor2),
            ("atendente", atendente),
            ("atendente (2)", atendente2),
            ("analista", analista),
        ]
        print(f"Senha (todas as contas): {TEST_PASSWORD}\n")
        print(f"{'papel':<20} {'e-mail':<40} id")
        for role, user in rows:
            print(f"{role:<20} {user.email:<40} {user.id}")
        print("\nCadeia de comando: atendente -> supervisor -> coordenador -> gerente_operacao")
        print(f'Time "{team.name}": supervisor + supervisor (2) supervisionam atendente + atendente (2) juntos.')
        print("analista e admin não têm líder/liderados (papéis isolados).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
