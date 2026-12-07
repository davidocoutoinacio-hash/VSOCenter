# VSO Center

Central de atendimento (help desk) com tickets, filas e automações, com interface e modelo de dados
inspirados no Zendesk.

> Projeto independente, sem vínculo, patrocínio ou endosso da Zendesk. Marcas citadas pertencem aos
> seus titulares.

**Status: em desenvolvimento. Não use em produção** (ver [Limitações](#limitações)).

## Funcionalidades

- Tickets com comentários públicos e internos, campos personalizados e anexos
- Macros, visualizações, gatilhos, automações e políticas de SLA
- Login com perfis (atendente, supervisor, coordenador, gerente, analista, admin)
- Central de administração, base de conhecimento e painéis de análise

## Stack

- **Backend:** Python 3.12, FastAPI, SQLAlchemy, PostgreSQL 16
- **Frontend:** Next.js 14 (App Router), Tailwind, NextAuth

O `docker-compose.yml` também sobe Redis, MinIO e Keycloak, ainda não utilizados pela aplicação.

## Rodando localmente

Requer PostgreSQL 16. As credenciais do `.env.example` e do `docker-compose.yml` são apenas para
desenvolvimento.

```bash
cp .env.example .env   # defina JWT_SECRET_KEY e NEXTAUTH_SECRET

# backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgresql+psycopg://vsocenter:vsocenter@localhost:5432/vsocenter
export JWT_SECRET_KEY=troque-este-valor
uvicorn app.main:app --reload

# frontend, em outro terminal
cd frontend
npm install
npm run dev
```

Backend em `http://localhost:8000` (Swagger em `/docs`) e frontend em `http://localhost:3000`.

Para criar o primeiro administrador:

```bash
cd backend && python scripts/bootstrap_admin.py voce@exemplo.com "Seu Nome" sua-senha
```

## Configuração opcional

| Variável | Efeito |
|---|---|
| `ESCALATED_GROUP_IDS` | IDs locais de grupos tratados como escalados, separados por vírgula |
| `RESTRICTED_TEAM_MARKER` | Times com esse texto no nome não editam tickets escalados |
| `FIELD_MAP_JSON` | JSON que associa IDs de campos personalizados a nomes semânticos |

Sem configuração, essas regras ficam desativadas.

## Importação de dados

`backend/scripts/run_all_imports.py` importa arquivos no formato de exportação da API do Zendesk,
lidos de `data/zendesk_export/`. Use apenas dados próprios ou que você tenha autorização para usar,
e não os versione.

## Limitações

- A maior parte dos endpoints fora de `/api/auth` e `/api/team` não verifica o perfil no backend; o
  controle de acesso está principalmente no middleware do Next.js
- A busca de pedidos usa dados fictícios (`MockOrderProvider`)
- Anexos e fotos são gravados em disco local
- A avaliação de visualizações carrega todos os tickets em memória e não escala
- O calendário de horas úteis é simplificado (sem feriados)
- Não há integração com canais (e-mail, chat, voz) nem SSO
