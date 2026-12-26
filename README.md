# GBR Tracker

GBR Tracker measures a business's position on the first page of local map results across a local grid. Consumer Maps and Google Search can order results differently.

## Requirements

Choose one setup. Commands below use Windows PowerShell and start in the repository root unless otherwise stated.

| Setup | What to install |
| --- | --- |
| Local development | Python 3.11 with the Windows `py` launcher, Node.js 24 with npm, PostgreSQL 16 or 17 with `psql` and `createdb` on PATH |
| Docker | Docker Desktop with Compose v2 and Linux containers. The images include the runtimes, PostgreSQL and Redis. |

Both setups need internet access for downloads and live maps. Supply a SerpApi key or a Google Places key for business search, nearby competitors and ranking scans. Redis and Celery are optional for local manual scans. Scheduled jobs require them. Email delivery requires SMTP.

## Configure the environment

Copy the templates once. These commands preserve existing files.

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Edit `backend/.env`, the copy of the [backend template](backend/.env.example), before starting the app.

| Setting | What to enter |
| --- | --- |
| `SECRET_KEY` | A unique random signing secret. Generate it once with the command below or a password manager. Keep the same value across API and worker processes. |
| `DB_USER`, `DB_PASSWORD` | Local PostgreSQL login and password. For a fresh Docker volume, choose a new password before first startup. |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Local defaults are `localhost`, `5434`, `gbr_tracker`. Use `5432` if that is your PostgreSQL port. Compose sets the internal address to `db:5432`. |
| `SerpApiKey` or `GOOGLE_API_KEY` | Paste one provider key and leave the other empty. Keep credentials out of Git and all `VITE_*` variables. |
| `FRONTEND_URL` | Use `http://localhost:5173` for Vite or `http://localhost:8080` for Docker. |

```powershell
py -3.11 -c "import secrets; print(secrets.token_urlsafe(48))"
```

The [frontend template](frontend/.env.example) uses `VITE_API_URL=/api`. Keep this value for the development proxy. Restart affected processes after editing environment files.

## Local setup

### 1. Create an empty database

Start PostgreSQL first. Match the port, login and database name to `backend/.env`. Enter the PostgreSQL password when prompted. The role needs permission to create databases. You can also create the database in pgAdmin. **For an existing installation, follow the upgrade section before running migrations.**

```powershell
createdb -h localhost -p 5434 -U postgres gbr_tracker
```

### 2. Install and start the API

```powershell
Set-Location backend
py -3.11 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m alembic upgrade head
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Keep this terminal open. Check [database readiness](http://localhost:8000/ready) for `{"status":"ready"}` and open [API documentation](http://localhost:8000/docs).

### 3. Start the frontend

Open a second terminal in the repository root.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open [the local app](http://localhost:5173). On subsequent starts, run the Uvicorn and Vite commands from their respective directories. Use Ctrl+C in each terminal to stop them.

## Docker setup

After configuring `backend/.env`, run these commands from the repository root. Compose creates its own database and queue volumes, runs migrations and starts the API, worker, Beat scheduler and web server. Host database records are not imported.

```powershell
docker compose --env-file backend/.env config --quiet
docker compose --env-file backend/.env up --build -d
docker compose --env-file backend/.env ps
```

Open [the Docker app](http://localhost:8080) and [check readiness](http://localhost:8080/api/ready). To stop the stack while keeping named volumes, run `docker compose --env-file backend/.env down`. Changing `DB_PASSWORD` in the file does not change the password in an initialized PostgreSQL volume.

## First use

Register, sign in and add a business by searching for its name and city. Select the business and add a keyword. Opening Rankings can trigger a nearby Maps search for the business category. The nearby list shows up to 20 positions within 5 km. Review the grid size and available provider credits before choosing **Scan now**.

## Business search

Set SerpApiKey in backend/.env and restart the API and any Celery workers. SerpApi Google Maps is used for search, profile details, refresh, competitor discovery and grid lookups. Clearing the key selects the Google Places provider using GOOGLE_API_KEY. Errors do not trigger a second provider. Use a business name and city, press Search and select a result. Saving reuses complete SerpApi search results for up to five minutes on the same server process. A cache miss or refresh makes a details request. Each grid point costs up to one search per keyword before retries. The default grid has 81 points. Historical rankings from different providers may differ.

## Upgrade an existing installation

The API and frontend require the new schema. Check `python -m alembic current` from backend using the project virtual environment. If the revision is already 20261226tracking, skip the upgrade.

For an existing local PostgreSQL database on 76bd4a55c6d1, `python backup_upgrade.py` creates a private-data dump under backend/backups, verifies it in a temporary PostgreSQL instance, and rehearses the migration there. Adding `--apply` performs the actual migration only after the rehearsal succeeds. Keep application writes paused throughout. The dump is excluded from Git and the backend Docker image. Protect it like the original database.

Stop writes and scheduled jobs, take a backup, and check for duplicate keywords first. Run the commands from the repository root in PowerShell. Substitute your actual database settings in the PostgreSQL commands. Keep the backup outside the repository.

```powershell
pg_dump -h localhost -p 5434 -U postgres -d gbr_tracker -Fc -f "$HOME/gbr-before-tracking.dump"
pg_restore --list "$HOME/gbr-before-tracking.dump"
psql -h localhost -p 5434 -U postgres -d gbr_tracker -c "SELECT business_id,lower(trim(text)),array_agg(id) FROM keywords GROUP BY 1,2 HAVING count(*)>1"
```

For each duplicate group the migration keeps the most recently ranked copy active, using the lowest ID for ties. Extra copies stay available for historical filters with an archived label. The partial unique index prevents new active duplicates. The migration preserves historical reports and rankings. Legacy scans have no scan ID and omit unranked points. Legacy reports are marked in the UI because they may contain sample values. Regenerate them for export. A downgrade can fail if new records violate old constraints. Restore a verified backup into a separate database when necessary.

```powershell
Set-Location backend
venv/Scripts/python.exe -m pip install -r requirements.txt
venv/Scripts/python.exe -m alembic current
venv/Scripts/python.exe -m alembic upgrade head
venv/Scripts/python.exe -m uvicorn app.main:app --port 8000
```

Use a second terminal for the web app.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173. The Vite proxy uses /api and port 8000. If your existing frontend/.env sets VITE_API_URL to a different port, align it with Uvicorn. Keep the Google key on the backend.

## Deployment precautions

For public deployment use HTTPS, lock down allowed origins and proxy access, configure shared throttling at the ingress and protect backups. The API login limiter is process-local. Configure a trusted forwarded client IP at the proxy before serving multiple users. Never expose Redis or PostgreSQL publicly.

## Operations

- GET /health checks the API process. GET /ready checks the schema and, in worker mode, Redis. Use /api/ready through Nginx. Check worker availability separately with `celery -A app.workers.celery_worker:celery_app inspect ping`.
- Manual scans run in FastAPI background tasks by default. Set USE_CELERY=true and start Redis, a worker and a single Beat instance for persistent queuing and schedules. Worker commands are in compose.yaml. A local background scan may be interrupted by a server restart. Cancel stale jobs in Ranking and retry.
- Daily scans are opt-in at 01:00 UTC. Weekly reports cover the preceding seven complete dates and run Monday at 04:00 UTC. Configure SMTP with STARTTLS and verify your account email under Profile before turning on email delivery. Logout and password changes revoke all existing sessions. Password recovery is outside this release.
- Grid defaults are 5 km radius and 1 km spacing, or 81 requests per keyword. A business grid overrides account defaults. MAX_SCAN_REQUESTS caps planned lookups per run. Network retries can increase actual requests. Scheduled scans cover all businesses on the account. Use provider billing alerts and quotas.
- Limit API and database logs to operational events. Inspect the last 30 scans from Ranking. In Compose use `docker compose --env-file backend/.env logs --tail 100 worker beat api`. Schedule encrypted off-host backups and test restores on a separate database.

## Measurements and data flow

```mermaid
flowchart LR
    UI[React] --> API[FastAPI]
    API --> DB[(PostgreSQL)]
    API --> Queue[Redis]
    Beat[Celery Beat] --> Queue
    Queue --> Worker[Celery worker]
    Worker --> DB
    Worker --> SMTP
    API --> Places[SerpApi or Google Places]
    Worker --> Places
    API --> SMTP
```

```mermaid
erDiagram
    USERS ||--o{ BUSINESSES : tracks
    BUSINESSES ||--o{ KEYWORDS : has
    BUSINESSES ||--o{ SCANS : runs
    BUSINESSES ||--o{ COMPARISONS : saves
    BUSINESSES ||--o{ REPORTS : generates
    KEYWORDS ||--o{ RANKINGS : measures
    SCANS o|--o{ RANKINGS : contains
```

```mermaid
flowchart TD
    Grid[Grid and keyword snapshot] --> Search[Places requests in batches of four]
    Search --> Check{All lookups completed?}
    Check -->|No| Abort[Fail or cancel without saving partial rankings]
    Check -->|Yes| Save[Store positions and competitor coverage atomically]
    Save --> Daily[Latest scan per keyword per date]
    Daily --> Report[Coverage, visibility and moving average]
    Daily --> Match[Match the latest grid for keyword forecasts]
    Match --> Fit[Date-based linear regression and rolling backtest]
```

Average rank excludes absent businesses. Coverage divides ranked observations by all sampled points. Each unranked location contributes zero visibility. Ranked points score exp(-0.08 × (rank − 1)). A third-party search volume estimate may be entered per keyword and is copied into subsequent scans. Suggestions come from business categories.

The Predictions page requires at least three ranked dates with the latest grid. A 95% fitted-mean interval assumes independent regression errors. The rolling backtest uses up to 30 held-out observations after the first three dates. MAE and RMSE depend on the business's history. Reports include a descriptive trend across the selected period, which can combine grids and keywords. Avoid comparing different keyword sets as if they were identical.

Competitor search uses nearest neighbors on rating, log review count, normalized distance and a category mismatch indicator. Similarity is 100/(1+distance) in that feature space. The separate geographic comparison uses actual scan placements. TF-IDF clustering groups terms whose pairwise cosine similarities meet a 0.30 threshold.

## Verification

From backend, run `venv/Scripts/python.exe -B test_tracking.py --integration`. It needs initdb and pg_ctl on PATH and a non-administrator account able to start a temporary loopback-only cluster. It supplies test credentials, uses synthetic Places responses and a mocked mail sender, applies both migrations, and cleans up the temporary database.

From frontend run `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`, then `node smoke.mjs`. The browser smoke test uses a temporary profile and local API fixtures. Set BROWSER_BIN to a Chromium executable outside the default Windows Edge installation. The GitHub Actions workflow runs checks on push and pull request. Test actual provider credentials, email delivery, queue recovery and production ingress separately before rollout.
