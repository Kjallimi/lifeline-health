# Lifeline Health

**A calm, trustworthy clinic booking website (frontend, backend, PostgreSQL database and Redis cache), shipped safely by a CI/CD pipeline.**

[![CI/CD](https://github.com/YOUR-GITHUB-USERNAME/lifeline-health/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/YOUR-GITHUB-USERNAME/lifeline-health/actions/workflows/ci-cd.yml)

> Training project for **Class 8: CI/CD Foundations with GitHub Actions** of the
> 10Alytics DevOps Bootcamp. Lifeline Health is fictional. See the [disclaimer](#disclaimer).

Replace `YOUR-GITHUB-USERNAME` in the badge above with your own GitHub username.

---

## Contents

1. [Screenshots](#screenshots)
2. [Features](#features)
3. [How it fits together](#how-it-fits-together)
4. [The pipeline](#the-pipeline)
5. [Tech stack](#tech-stack)
6. [Prerequisites](#prerequisites)
7. [Quick start on your laptop](#quick-start-on-your-laptop)
8. [Project structure](#project-structure)
9. [Environment variables](#environment-variables)
10. [API reference](#api-reference)
11. [Database](#database)
12. [Running the tests](#running-the-tests)
13. [Set up the EC2 server](#set-up-the-ec2-server)
14. [GitHub secrets and the production environment](#github-secrets-and-the-production-environment)
15. [Protect the main branch](#protect-the-main-branch)
16. [Your first deploy](#your-first-deploy)
17. [Verify the live site](#verify-the-live-site)
18. [Troubleshooting](#troubleshooting)
19. [Security notes](#security-notes)
20. [Class exercises](#class-exercises)
21. [Glossary](#glossary)
22. [Run the pipeline in Jenkins](#run-the-pipeline-in-jenkins)
23. [Run it with Docker](#run-it-with-docker)
24. [What is coming next](#what-is-coming-next)
25. [Disclaimer](#disclaimer)

---

## Screenshots

| Home page | Our Doctors |
| --- | --- |
| ![Home page](docs/screenshots/home-d.png) | ![Doctors filtered by clinic](docs/screenshots/doctors-d.png) |

| Booking form with errors | Confirmation (mobile) |
| --- | --- |
| ![Booking form validation](docs/screenshots/bookerr-d.png) | ![Booking confirmation](docs/screenshots/confirm-m.png) |

GitHub screenshots to add after your first runs:

- `[SCREENSHOT: Actions tab showing a green CI/CD run]`
- `[SCREENSHOT: a pull request with a red backend check and the merge button blocked]`
- `[SCREENSHOT: the deploy job log ending with "deploy of ... complete"]`
- `[SCREENSHOT: the production environment waiting for review]`

---

## Features

- **Home:** hero, services, clinic locations and "why choose us".
- **Our Doctors:** filter 12 doctors by clinic and specialty. The filters are kept in the address bar, so a filtered list can be shared.
- **Book an Appointment:** a validated form with an error summary, then a confirmation page with a reference like `LH-8F3K2Q`.
- **Clinics:** addresses, opening hours and fictional phone numbers.
- **Clear states:** every page shows a loading state, an empty state and an error state with a "Try again" button.
- **Accessible:** semantic HTML, labelled fields, a skip link, visible keyboard focus and WCAG AA colour contrast.
- **Safe API:** parameterised SQL, input validation, helmet security headers, rate limiting on bookings, JSON errors, and no patient details in logs.
- **Fast lists with Redis:** clinics and doctors are cached, with an `X-Cache` header that shows HIT or MISS. A broken cache never breaks the site.
- **Automated pipeline:** lint, test against a real PostgreSQL, build, package, deploy, health check, automatic rollback and a smoke test.

---

## How it fits together

```mermaid
flowchart LR
    dev["You<br/>(laptop)"] -- "git push / pull request" --> gh["GitHub<br/>repository"]
    gh -- "triggers" --> gha["GitHub Actions<br/>runner"]
    gha -- "scp + ssh<br/>(deploy key)" --> ec2

    subgraph ec2["EC2: Ubuntu 24.04 (Elastic IP)"]
        nginx["nginx :80"] -- "/ (website files)" --> dist["React build<br/>/opt/lifeline/current/frontend/dist"]
        nginx -- "/api (proxy)" --> api["Express API<br/>127.0.0.1:3000<br/>(systemd: lifeline-api)"]
        api -- "1. cache first" --> redis[("Redis 7<br/>localhost (cache)")]
        api -- "2. on a miss" --> pg[("PostgreSQL 16<br/>localhost")]
    end

    user["Patient's browser"] -- "http://ELASTIC-IP" --> nginx
```

- **nginx** is the front door. It serves the website and passes `/api` requests to Express.
- **Express** never faces the internet directly. It listens only on `127.0.0.1`.
- **systemd** starts the API at boot and restarts it if it crashes.
- **PostgreSQL** runs on the same server and only accepts local connections.
- **Redis** is a cache on the same server, also local only. The API asks Redis first for clinics and doctors, and only asks PostgreSQL on a miss (the "cache-aside" pattern). Responses carry an `X-Cache: HIT`, `MISS` or `BYPASS` header so you can see it working. If Redis is down, the site still works, just without the cache.

---

## The pipeline

```mermaid
flowchart TD
    trigger{"Trigger<br/>.github/workflows/ci-cd.yml"}
    trigger -- "pull_request to main" --> be
    trigger -- "push to main" --> be
    trigger --> fe

    be["<b>backend</b> job<br/>scripts/ci/backend.sh<br/>npm ci, lint, migrate, seed, test<br/>(PostgreSQL 16 + Redis 7 service containers)"]
    fe["<b>frontend</b> job<br/>scripts/ci/frontend.sh<br/>npm ci, lint, test, build<br/>uploads artifact: frontend-dist"]
    pkg["<b>package</b> job<br/>scripts/ci/package.sh<br/>one tarball: release/lifeline-VERSION.tar.gz<br/>uploads artifact: release"]
    dep["<b>deploy</b> job (push to main only)<br/>environment: production, one at a time<br/>scripts/ci/deploy.sh (scp + ssh)"]
    srv["<b>on the server</b><br/>deploy/deploy.sh<br/>extract, npm ci, migrate, seed,<br/>switch symlink, restart, health check,<br/>rollback if unhealthy, keep 3 releases"]
    smoke["<b>smoke test</b><br/>scripts/smoke_test.py http://EC2_HOST"]

    be --> pkg
    fe --> pkg
    pkg --> dep --> srv --> smoke
```

| Stage | File that does the work | Runs on |
| --- | --- | --- |
| Backend checks | `scripts/ci/backend.sh` | pull requests and pushes |
| Frontend checks and build | `scripts/ci/frontend.sh` | pull requests and pushes |
| Package | `scripts/ci/package.sh` | pull requests and pushes |
| Upload and deploy | `scripts/ci/deploy.sh` then `deploy/deploy.sh` | pushes to `main` only |
| Smoke test | `scripts/smoke_test.py` | pushes to `main` only |

All real work lives in shell scripts and npm scripts. The workflow file only decides
**when** to run them. The `Jenkinsfile` runs the exact same scripts from Jenkins.

There is also a tiny first workflow, `.github/workflows/hello-actions.yml`, for Lab 2 of the lab guide. Open the
**Actions** tab, choose **Hello Actions**, then **Run workflow**.

---

## Tech stack

| Part | Choice | Version |
| --- | --- | --- |
| Website | React + Vite + React Router, plain CSS with design tokens | React 19, Vite 8 |
| API | Node.js + Express | Node.js 26 (current LTS), Express 5 |
| Database | PostgreSQL | 16 (the version in Ubuntu 24.04) |
| Cache | Redis, with the official node-redis client | Redis 7 (7.0 in Ubuntu 24.04, `redis:7` in CI), node-redis 6 |
| Tests | Vitest, Supertest, React Testing Library | Vitest 5 |
| Code quality | ESLint, Prettier | ESLint 10, Prettier 3 |
| Pipeline | GitHub Actions (official actions only) | checkout v7, setup-node v7, upload-artifact v7, download-artifact v8 |
| Server | AWS EC2, Ubuntu 24.04, nginx, systemd | nginx 1.24 |
| Scripts | Bash and Python (standard library only) | Python 3.12 on Ubuntu 24.04 |

The same major versions of Node.js, PostgreSQL and Redis are used on your laptop, in CI and on the server.

---

## Prerequisites

On your laptop:

- **Git** and a **GitHub account** (from the Git class).
- **Node.js 26.** Check with `node -v`. It should print `v26.x.x`.
- **PostgreSQL 16.** On Ubuntu or WSL: `sudo apt install postgresql`. On macOS: `brew install postgresql@16`.
- **Redis 7.** On Ubuntu or WSL: `sudo apt install redis-server`. On macOS: `brew install redis`. Check with `redis-cli ping`, which should print `PONG`.
- **Python 3** for the smoke test. Check with `python3 --version`.

For deploying:

- An **AWS account** with permission to create an EC2 instance and an Elastic IP.
- A **public** GitHub repository (Actions, branch protection and environment approvals are free on public repositories).

---

## Quick start on your laptop

These commands are for Ubuntu or WSL. On macOS, run the `psql` commands without `sudo -u postgres`.

**1. Get the code**

```bash
git clone https://github.com/YOUR-GITHUB-USERNAME/lifeline-health.git
cd lifeline-health
cp .env.example .env
```

**2. Create a database user and two databases** (one to use, one for tests)

```bash
sudo -u postgres psql -c "CREATE ROLE lifeline LOGIN PASSWORD 'lifeline';"
sudo -u postgres createdb -O lifeline lifeline_dev
sudo -u postgres createdb -O lifeline lifeline_test
```

Expected output: `CREATE ROLE`, then nothing for the two `createdb` commands (no news is good news).

Make sure Redis is running:

```bash
redis-cli ping
```

Expected output: `PONG`. If not, start it with `sudo service redis-server start` (Ubuntu or WSL) or `brew services start redis` (macOS).

**3. Start the API**

```bash
cd backend
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Expected output:

```text
applied 001_create_tables.sql
1 migration(s) applied
seed complete: 3 clinics, 12 doctors
cache cleared: 0 key(s)
Lifeline Health API dev listening on 127.0.0.1:3000
[cache] connected
```

**4. Start the website** in a second terminal

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. Vite sends every `/api` request to the API on port 3000.

**5. Check it from the terminal**

```bash
curl http://localhost:3000/api/health
python3 scripts/smoke_test.py http://localhost:3000
```

Expected output:

```text
{"status":"ok","database":"ok","cache":"ok","version":"dev"}
Smoke testing http://localhost:3000
PASS  /api/health -> HTTP 200, status=ok, cache=ok, version=dev
PASS  /api/clinics -> HTTP 200, 3 clinic(s)
All smoke tests passed.
```

---

## Project structure

```text
lifeline-health/
├── .github/workflows/
│   ├── hello-actions.yml      Lab 2: your first workflow
│   └── ci-cd.yml              The real pipeline: backend, frontend, package, deploy
├── backend/                   Express API
│   ├── src/
│   │   ├── app.js             Builds the app (helmet, CORS, rate limit, routes, errors)
│   │   ├── server.js          Starts the app; systemd runs this
│   │   ├── config.js          Reads every setting from environment variables
│   │   ├── cache.js           Redis cache-aside helper (never breaks the site)
│   │   ├── validation.js      Booking rules
│   │   └── routes/            health, clinics, doctors, appointments
│   ├── scripts/               migrate.js, seed.js, db-tools.js
│   └── tests/                 Vitest + Supertest against real PostgreSQL and Redis
├── frontend/                  React website
│   ├── src/pages/             Home, Doctors, Book, Confirmation, Clinics
│   ├── src/components/        Layout, icons and illustrations, status states
│   ├── src/styles/            tokens.css (design tokens), global.css, components.css
│   └── tests/                 React Testing Library tests
├── database/
│   ├── migrations/            Numbered SQL files, run once each, in order
│   └── seed/seed.sql          3 clinics and 12 fictional doctors (safe to re-run)
├── docker/
│   └── nginx.conf             nginx inside the web container
├── jenkins/
│   └── hello.Jenkinsfile      Class 9 Lab 3: your first Jenkins pipeline
├── deploy/
│   ├── setup-ec2.sh           One-time server setup
│   ├── setup-jenkins.sh       One-time build tools setup on the Jenkins server
│   ├── deploy.sh              Runs on the server for every release
│   ├── nginx/                 nginx site and security headers
│   └── systemd/               lifeline-api.service
├── scripts/
│   ├── ci/                    backend.sh, frontend.sh, package.sh, deploy.sh
│   ├── smoke_test.py          Python: checks the live API, exits non-zero on failure
│   └── site_check.sh          Bash: timestamped site check (a follow-up to Class 5)
├── docs/
│   ├── break-and-fix.md       Three safe class exercises
│   └── screenshots/
├── Jenkinsfile                The same pipeline for Jenkins (Class 9)
├── api.Dockerfile             The API as a Docker image (Class 10)
├── web.Dockerfile             The website as a Docker image, multi-stage (Class 10)
├── compose.yaml               The whole stack with Docker Compose (Class 10)
├── .dockerignore              Files Docker never copies into an image
├── .env.example               Copy to .env for local development
├── LICENSE                    MIT
└── README.md
```

---

## Environment variables

The API reads all settings from environment variables. On your laptop they come from `.env`.
On the server they come from `/etc/lifeline/lifeline.env`, which `setup-ec2.sh` creates.

| Variable | Example | What it does |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Address the API listens on. Keep it local; nginx is the public door. |
| `PORT` | `3000` | Port the API listens on. |
| `NODE_ENV` | `production` | `development` on laptops, `production` on the server. |
| `DATABASE_URL` | `postgres://lifeline:lifeline@localhost:5432/lifeline_dev` | How to reach PostgreSQL: `postgres://USER:PASSWORD@HOST:PORT/DATABASE`. |
| `TEST_DATABASE_URL` | `postgres://lifeline:lifeline@localhost:5432/lifeline_test` | Used by tests. The name **must** end in `_test`, or the tests refuse to run. |
| `REDIS_URL` | `redis://localhost:6379/0` | How to reach Redis. Empty switches caching off; the API still works. |
| `TEST_REDIS_URL` | `redis://localhost:6379/1` | Redis for tests. The `/1` is a separate Redis database number. |
| `CACHE_TTL_SECONDS` | `300` | How long a cached answer is kept, in seconds. |
| `CORS_ORIGIN` | *(empty)* | Comma separated list of other websites allowed to call the API from a browser. Empty means none. |
| `RATE_LIMIT_MAX` | `10` | Bookings allowed per IP address every 15 minutes. |
| `TRUST_PROXY` | `1` | Set to `1` behind nginx so rate limiting sees the real visitor IP. |
| `APP_VERSION` | `dev` | Optional. On the server the version comes from the release's `VERSION` file. |

---

## API reference

All responses are JSON. Errors always look like this:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please check the highlighted fields.", "details": [{ "field": "email", "message": "Enter a valid email address, like name@example.com." }] } }
```

| Method and path | What it does | Success | Common errors |
| --- | --- | --- | --- |
| `GET /api/health` | Checks the API and the database, and reports the cache | `200 {"status":"ok","database":"ok","cache":"ok","version":"..."}` | `503` database unreachable. A down cache still returns `200` with `"cache":"unavailable"`. |
| `GET /api/clinics` | Lists the three clinics. Cached in Redis. | `200 {"clinics":[...]}` | |
| `GET /api/doctors?clinic=lagos&specialty=Cardiology` | Lists doctors. Both filters are optional. Each filter combination is cached. | `200 {"doctors":[...]}` | `400` unknown specialty |
| `POST /api/appointments` | Creates a booking request | `201 {"reference":"LH-8F3K2Q","status":"requested"}` | `400` validation, `429` too many attempts |
| `GET /api/appointments/:reference` | Looks up a booking for the confirmation page. Never returns email or phone, and is never cached. | `200 {"appointment":{...}}` | `400` bad format, `404` not found |

Booking body for `POST /api/appointments`:

```json
{
  "fullName": "Ada Obi",
  "email": "ada@example.com",
  "phone": "+234 800 000 0000",
  "clinic": "abuja",
  "specialty": "Paediatrics",
  "doctor": "zainab-yusuf",
  "preferredDate": "2026-12-07",
  "preferredTime": "morning",
  "reason": "Routine check-up",
  "consent": true
}
```

Rules: the date must be between tomorrow and 90 days ahead and not a Sunday. `doctor` is optional
but, if given, must work at that clinic in that specialty. `consent` must be `true`.

---

## Database

```mermaid
erDiagram
    clinics ||--o{ doctors : "employs"
    clinics ||--o{ appointments : "hosts"
    doctors |o--o{ appointments : "optionally assigned"

    clinics {
        serial id PK
        text slug UK "lagos, abuja, port-harcourt"
        text name
        text city
        text address
        text phone "fictional"
        text email
        text hours_weekdays
        text hours_saturday
    }
    doctors {
        serial id PK
        text slug UK
        text full_name
        text specialty
        int clinic_id FK
        int years_experience
        text languages
        text bio
    }
    appointments {
        serial id PK
        text reference UK "LH-8F3K2Q"
        int clinic_id FK
        int doctor_id FK "nullable"
        text specialty
        text patient_name
        text patient_email
        text patient_phone
        date preferred_date
        text preferred_time "morning or afternoon"
        text reason
        text status
    }
```

- `npm run db:migrate` runs any SQL file in `database/migrations/` that has not run yet, and records it in a `schema_migrations` table.
- `npm run db:seed` loads the clinics and doctors. It is **idempotent**: running it twice gives the same result. Afterwards it empties the Redis cache, so nobody sees an old copy.
- Migrations only move forward. A rollback switches the code back but **does not undo** a migration, so always write migrations that the previous release can live with (for example, add a column; do not rename one in the same release).

---

## Running the tests

```bash
# Backend: 31 tests against the real lifeline_test database and Redis
cd backend
npm run lint
npm test

# Frontend: 13 tests in a simulated browser (jsdom)
cd ../frontend
npm run lint
npm test
npm run build
```

Expected endings:

```text
 Test Files  4 passed (4)
      Tests  31 passed (31)
```

```text
 Test Files  3 passed (3)
      Tests  13 passed (13)
```

You can also run exactly what the pipeline runs:

```bash
DATABASE_URL=postgres://lifeline:lifeline@localhost:5432/lifeline_test REDIS_URL=redis://localhost:6379/0 bash scripts/ci/backend.sh
bash scripts/ci/frontend.sh
bash scripts/ci/package.sh
```

---

## Set up the EC2 server

You do this **once**. Replace `ELASTIC-IP` with your own address in every command.

### Step 1: Launch the instance (AWS console)

1. **EC2 > Launch instance.** Name: `lifeline-health`.
2. **AMI:** Ubuntu Server 24.04 LTS (64-bit x86). Pick 24.04, not 26.04: CI uses PostgreSQL 16 and Redis 7, which are the versions 24.04 installs, and the course keeps the server and CI on the same versions.
3. **Instance type:** `t3.micro` (or `t2.micro` if that is your free tier type).
4. **Key pair:** create or choose your personal key pair, for example `lifeline.pem`. This is for **you**, not for GitHub.
5. **Security group:** create one called `lifeline-web` with two inbound rules:

   | Type | Port | Source | Why |
   | --- | --- | --- | --- |
   | SSH | 22 | `0.0.0.0/0` | GitHub-hosted runners use many changing IP addresses. See [Security notes](#security-notes). |
   | HTTP | 80 | `0.0.0.0/0` | The website. |

6. **Storage:** 20 GiB gp3. Then **Launch instance**.

### Step 2: Give it a fixed address

**EC2 > Elastic IPs > Allocate Elastic IP address > Allocate**, then **Actions > Associate Elastic IP address**, choose the `lifeline-health` instance and **Associate**.
The Elastic IP stays the same when the instance stops and starts. Note it down.

### Step 3: Create a dedicated deploy key (on your laptop)

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/lifeline_deploy -N ""
cat ~/.ssh/lifeline_deploy.pub
```

Expected output: one line starting with `ssh-ed25519 AAAA` and ending with `github-actions-deploy`.
This creates two files:

- `~/.ssh/lifeline_deploy` is the **private** key. It goes into a GitHub secret. Never share it anywhere else.
- `~/.ssh/lifeline_deploy.pub` is the **public** key. It goes onto the server.

### Step 4: Log in with your personal key

```bash
chmod 400 ~/Downloads/lifeline.pem
ssh -i ~/Downloads/lifeline.pem ubuntu@ELASTIC-IP
```

Expected output: a welcome message ending in a prompt like `ubuntu@ip-172-31-...:~$`.

### Step 5: Run the setup script (on the server)

```bash
git clone https://github.com/YOUR-GITHUB-USERNAME/lifeline-health.git
cd lifeline-health
sudo DEPLOY_PUBLIC_KEY="PASTE THE WHOLE ssh-ed25519 LINE HERE" bash deploy/setup-ec2.sh
```

It takes 2 to 4 minutes. Expected output (package lines removed):

```text
[...] Step 1/7: installing packages
[...] installing Node.js 26 from NodeSource
[...] node v26.x.x, npm x.x.x, psql (PostgreSQL) 16.x, nginx version: nginx/1.24.0 (Ubuntu), Redis server v=7.0.15
[...] Step 2/7: creating users
[...] Step 3/7: creating folders
[...] Step 4/7: database, cache and env file
[...] Step 5/7: systemd service
[...] Step 6/7: nginx
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[...] Step 7/7: sudo rules and SSH settings
[...] Setup complete. Next: add the GitHub secrets and push to main to deploy.
```

The script is safe to run again. It keeps the existing database password.

### Step 6: Check what it created (on the server)

```bash
sudo ls -l /etc/lifeline/
ls -ld /opt/lifeline /opt/lifeline/releases
sudo -l -U deployer
```

Expected output (dates will differ):

```text
-rw-r----- 1 root lifeline 274 ... lifeline.env
drwxr-xr-x 3 deployer deployer 4096 ... /opt/lifeline
drwxr-xr-x 2 deployer deployer 4096 ... /opt/lifeline/releases
User deployer may run the following commands on ip-...:
    (root) NOPASSWD: /usr/bin/systemctl restart lifeline-api
    (lifeline) NOPASSWD: /usr/local/bin/lifeline-db-task
```

Also check the database and the cache:

```bash
pg_isready
redis-cli ping
```

Expected output:

```text
/var/run/postgresql:5432 - accepting connections
PONG
```

### Step 7: Test the deploy key (back on your laptop)

```bash
ssh -i ~/.ssh/lifeline_deploy deployer@ELASTIC-IP "echo deploy key works"
```

Expected output: `deploy key works`. The first time, type `yes` to trust the server.

Before the first deploy, `http://ELASTIC-IP` returns an nginx `500` error. That is expected:
there is no release yet.

---

## GitHub secrets and the production environment

1. In your repository: **Settings > Environments > New environment**, name it `production`, then **Configure environment**.
2. Under **Environment secrets**, add these three secrets:

| Secret | Value | Where it comes from |
| --- | --- | --- |
| `EC2_HOST` | Your Elastic IP, for example `203.0.113.10` | Step 2 |
| `EC2_USER` | `deployer` | Created by `setup-ec2.sh` |
| `EC2_SSH_KEY` | The **whole** private key, including the `-----BEGIN OPENSSH PRIVATE KEY-----` and `-----END OPENSSH PRIVATE KEY-----` lines | `cat ~/.ssh/lifeline_deploy` on your laptop |

Never use your personal `.pem` file as `EC2_SSH_KEY`. If the deploy key ever leaks, you remove one line from
`/home/deployer/.ssh/authorized_keys` and your own access is untouched.

### Optional: Continuous Delivery with an approval

By default every push to `main` deploys automatically. That is **Continuous Deployment**.

To switch to **Continuous Delivery** (a human approves each release):

1. **Settings > Environments > production**.
2. Tick **Required reviewers**, add yourself, then **Save protection rules**.

Now the `deploy` job pauses with "Waiting for review". Click **Review deployments > production > Approve and deploy**.
Untick the box to go back to Continuous Deployment.

---

## Protect the main branch

This makes the pipeline a gate: nobody can merge a change that breaks the tests.

1. Open a pull request first and let the pipeline run once, so GitHub knows the check names.
2. **Settings > Branches > Add branch protection rule** (GitHub may call this a **classic** rule; **Settings > Rules > Rulesets** works too).
3. **Branch name pattern:** `main`.
4. Tick **Require a pull request before merging**.
5. Tick **Require status checks to pass before merging**, then search for and add `backend`, `frontend` and `package`.
6. Tick **Require branches to be up to date before merging**.
7. **Create** (or **Save changes**).

Button names can move slightly as GitHub updates its pages; the setting names stay the same.

---

## Your first deploy

1. Make sure the three secrets are saved in the `production` environment.
2. Push to `main` (or merge a pull request):

   ```bash
   git commit --allow-empty -m "chore: first deploy"
   git push origin main
   ```

3. Open the **Actions** tab and click the newest **CI/CD** run. You will see four jobs: `backend` and `frontend` run side by side, then `package`, then `deploy`.
4. Open `deploy` and expand **Copy the release to EC2 and run deploy.sh**. A good deploy ends like this:

   ```text
   ==> Uploading lifeline-20261129-1405-3f2a9c1.tar.gz to ***
   ==> Running deploy.sh on the server
   [2026-11-29 14:06:02] extracted 20261129-1405-3f2a9c1 into /opt/lifeline/releases/20261129140602
   added 90 packages in 3s
   applied 001_create_tables.sql
   1 migration(s) applied
   seed complete: 3 clinics, 12 doctors
   cache cleared: 0 key(s)
   [2026-11-29 14:06:06] current -> /opt/lifeline/releases/20261129140602
   [2026-11-29 14:06:08] health check passed for 20261129-1405-3f2a9c1
   [2026-11-29 14:06:08] deploy of 20261129-1405-3f2a9c1 complete
   ```

5. The **Smoke test the live site** step should end with `All smoke tests passed.`

On later deploys you will see `database is up to date` instead of `applied ...`, and after the
fourth deploy you will see `removing old release ...` because only the newest 3 are kept.

If the new release fails its health check, `deploy.sh` switches back automatically:

```text
[...] health check FAILED for 20261129-1530-9b1d2e4, rolling back
[...] rolled back to /opt/lifeline/releases/20261129140602
[...] ERROR: deploy of 20261129-1530-9b1d2e4 failed
```

The job goes red, and the previous version keeps serving patients.

---

## Verify the live site

From your laptop:

```bash
curl http://ELASTIC-IP/api/health
python3 scripts/smoke_test.py http://ELASTIC-IP
bash scripts/site_check.sh http://ELASTIC-IP ./site_check.log
curl -sI http://ELASTIC-IP/api/clinics | grep -i x-cache
```

Expected output:

```text
{"status":"ok","database":"ok","cache":"ok","version":"20261129-1405-3f2a9c1"}

Smoke testing http://ELASTIC-IP
PASS  /api/health -> HTTP 200, status=ok, cache=ok, version=20261129-1405-3f2a9c1
PASS  /api/clinics -> HTTP 200, 3 clinic(s)
All smoke tests passed.

2026-11-29 14:10:01 [INFO] Starting site check for http://ELASTIC-IP
2026-11-29 14:10:01 [OK] Home page returned 200 and contains "<div id="root">"
2026-11-29 14:10:01 [OK] API health returned 200 and contains ""status":"ok""
2026-11-29 14:10:01 [OK] Clinics API returned 200 and contains ""clinics""
2026-11-29 14:10:01 [INFO] All checks passed

X-Cache: HIT
```

`X-Cache: HIT` means Redis answered. A `MISS` means PostgreSQL answered and Redis saved the result for next time.

Then open `http://ELASTIC-IP` in a browser and make a test booking.

On the server, these commands help you look around:

```bash
readlink /opt/lifeline/current          # which release is live
ls /opt/lifeline/releases               # the last 3 releases
systemctl status lifeline-api           # is the API running?
sudo journalctl -u lifeline-api -n 50   # the API's recent log lines
systemctl status redis-server           # is the cache running?
redis-cli --scan --pattern 'lifeline:*' # what is in the cache right now
sudo tail -n 20 /var/log/nginx/access.log
```

---

## Troubleshooting

| If you see... | Do this |
| --- | --- |
| `DATABASE_URL must be set` in the backend job | The workflow `env:` block is missing or misspelt. Compare with `ci-cd.yml`. |
| `Refusing to run tests against "lifeline_dev"` | Tests only run on a database ending in `_test`. Set `TEST_DATABASE_URL` in `.env`. |
| `ECONNREFUSED 127.0.0.1:5432` locally | PostgreSQL is not running. Ubuntu: `sudo service postgresql start`. macOS: `brew services start postgresql@16`. |
| `EADDRINUSE: address already in use 127.0.0.1:3000` | Another program uses port 3000. Stop it, or set `PORT=3001` in `.env` and start Vite with `VITE_API_PROXY=http://127.0.0.1:3001 npm run dev`. |
| `Redis is not reachable at redis://localhost:6379/1` when testing | Redis is not running. Ubuntu: `sudo service redis-server start`. macOS: `brew services start redis`. |
| `"cache":"unavailable"` in `/api/health` | Redis is down, but the site still works without it. On the server: `sudo systemctl restart redis-server`. |
| `password authentication failed for user "lifeline"` | Re-run the `CREATE ROLE` command from the quick start, or fix the password in `.env`. |
| `npm ci` says the lock file is out of sync | Run `npm install` in that folder, commit `package-lock.json`, push again. |
| A lint step fails with Prettier warnings | Run `npm run format` in that folder, commit, push. |
| `Permission denied (publickey)` in the deploy job | `EC2_USER` must be `deployer`, and `EC2_SSH_KEY` must be the private half of the key you passed to `setup-ec2.sh`. |
| `Load key ... error in libcrypto` | The private key secret is incomplete. Paste it again, including the BEGIN and END lines. |
| `ssh: connect to host ... port 22: Connection timed out` | Check the security group allows port 22, the instance is running, and `EC2_HOST` is the Elastic IP. |
| `database migrate failed, live site unchanged` | Read the line above it for the SQL error. Fix the migration in a new commit. Nothing went live. |
| `health check FAILED ... rolling back` | The new code did not start. On the server run `sudo journalctl -u lifeline-api -n 50` to see why. |
| `wildcards are not allowed in command arguments` from `setup-ec2.sh` | You are running an old copy of the script on Ubuntu 26.04 (sudo-rs). Update the repository, `git pull` on the server, and run `setup-ec2.sh` again. |
| `another deploy is still running` | Two deploys overlapped for more than 5 minutes. Wait, then re-run the job. |
| Browser shows `502 Bad Gateway` | nginx is up but the API is not. Run `systemctl status lifeline-api`. |
| Browser shows `500` before the first deploy | Expected. Push to `main` to create the first release. |
| The deploy job never starts on a pull request | Correct. Deploys only run on a push to `main`. |
| The deploy job says "Waiting for review" | Required reviewers are switched on for `production`. Approve it, or untick the setting. |
| `429 Too many booking attempts` | Rate limiting works. Wait 15 minutes, or raise `RATE_LIMIT_MAX` in `/etc/lifeline/lifeline.env` and restart the service. |

---

## Security notes

- **Least privilege for the workflow.** `permissions: contents: read` means the pipeline's GitHub token can read the code and nothing more.
- **Secrets stay secret.** The deploy key, host and user live in the `production` environment. GitHub masks them as `***` in logs. Nothing secret is committed: `.env`, `*.pem` and key files are in `.gitignore`.
- **A dedicated deploy key.** GitHub logs in as `deployer`, never as `ubuntu`. `deployer` can restart one service and run two scripts as the app user. It cannot read the database password.
- **The app runs as its own user.** `lifeline` has no password and no login shell. systemd also blocks it from writing to the system.
- **Database password.** Generated randomly by `setup-ec2.sh` and stored in `/etc/lifeline/lifeline.env`, readable only by `root` and `lifeline`. PostgreSQL listens only on localhost.
- **Redis.** Ubuntu's Redis listens only on localhost with protected mode on, and `setup-ec2.sh` checks that before it continues. It holds only public clinic and doctor lists, never bookings or patient details. Never open port 6379 in the security group.
- **Patient data.** The API never logs request bodies, and the lookup endpoint never returns email or phone numbers. The booking form asks people not to type medical details.
- **Port 22 and GitHub-hosted runners: the honest trade-off.** GitHub's runners connect from a large, changing set of IP addresses, so to deploy with plain SSH we open port 22 to the whole internet. That exposes the SSH service to scanning. We reduce the risk with key-only login, no root login, no passwords and a limited `deployer` user. Safer options you will meet later: a self-hosted runner inside AWS (Jenkins next week works this way), AWS Systems Manager instead of SSH, or a VPN. For a real health service, also add HTTPS before collecting any real data.
- **A note on trust.** `deployer` can run `/usr/local/bin/lifeline-db-task` as `lifeline`. That small root-owned script only accepts a real release folder and the word `migrate` or `seed`, so the sudo rule needs no wildcards (Ubuntu 26.04's sudo-rs refuses them). It still runs code from the release, which is acceptable because `deployer` already decides what code `lifeline` runs. Protect the deploy key like a password.
- **Host key checking.** `scripts/ci/deploy.sh` trusts the server's key the first time with `ssh-keyscan`. To be stricter, add an optional `KNOWN_HOSTS` secret with the output of `ssh-keyscan ELASTIC-IP` and pass it as an environment variable to that step.

---

## Class exercises

The step-by-step **Lab Guide (Simplified)** that comes with this class walks through six labs, from pushing this repository to a live deploy.

See **[docs/break-and-fix.md](docs/break-and-fix.md)** for three safe exercises:

1. Break a validation rule and watch CI go red.
2. Fix a lint error.
3. Use a wrong secret and read the deploy logs.

---

## Glossary

| Term | Plain meaning |
| --- | --- |
| **CI (Continuous Integration)** | Every change is automatically built and tested as soon as it is pushed. |
| **CD (Continuous Delivery)** | Every change that passes is ready to release; a person clicks "approve". |
| **CD (Continuous Deployment)** | Every change that passes is released automatically, no click. |
| **Pipeline** | The ordered list of automatic steps from a code change to a live release. |
| **Workflow** | GitHub's name for a pipeline, written in a YAML file in `.github/workflows/`. |
| **Trigger** | The event that starts a workflow, such as a push or a pull request. |
| **Job** | A group of steps that runs on one runner. Jobs can run side by side or wait for each other (`needs`). |
| **Step** | One command or one action inside a job. |
| **Runner** | The temporary computer GitHub lends you to run a job. |
| **Action** | A ready-made step someone else wrote, used with `uses:`. |
| **Artifact** | A file a job saves so a later job (or a person) can download it. |
| **Environment** | A named target such as `production`, with its own secrets and rules. |
| **Secret** | A password or key stored by GitHub and hidden in logs. |
| **Service container** | A helper program (here PostgreSQL) GitHub starts next to a job. |
| **Lint** | An automatic check for mistakes and messy style in code. |
| **Unit test** | A test of one small piece of code on its own. |
| **Integration test** | A test of several pieces working together, such as the API and the database. |
| **Migration** | A numbered SQL file that changes the database structure, run once. |
| **Seed** | Starting data loaded into the database. |
| **Health check** | A quick request that answers "is the app working right now?". |
| **Cache** | A fast, temporary copy of data kept close by. Ours is Redis. |
| **Cache-aside** | Look in the cache first; on a miss, read the database and save the answer in the cache. |
| **Smoke test** | A few quick checks right after a deploy to catch obvious breakage. |
| **Rollback** | Switching back to the previous working release. |
| **Symlink** | A shortcut that points to another folder. `current` points to the live release. |
| **Reverse proxy** | A server (nginx) that receives requests and passes them to another program. |
| **systemd** | The Linux service manager that starts programs at boot and restarts them if they stop. |
| **Elastic IP** | A fixed public IP address for an EC2 instance. |

---

## Run the pipeline in Jenkins

Class 9 builds the same pipeline in Jenkins, on a Jenkins server inside AWS. Follow the Jenkins lab guide; this is the short version.

| File | What it is |
| --- | --- |
| `Jenkinsfile` | The declarative pipeline: Tools, Checks (Backend and Frontend in parallel), Package, Deploy, Smoke test |
| `jenkins/hello.Jenkinsfile` | Lab 3: a two-stage first pipeline to paste into a Pipeline job |
| `deploy/setup-jenkins.sh` | One-time setup of the build tools on the Jenkins server: Node.js 26, PostgreSQL 16, Redis 7, Python 3 and a `lifeline_test` database |

Jenkins needs two credentials (**Manage Jenkins > Credentials > System > Global credentials > Add Credentials**):

| ID | Kind | Value |
| --- | --- | --- |
| `lifeline-deploy-key` | SSH Username with private key | Username `deployer`, private key from `~/.ssh/lifeline_deploy` |
| `lifeline-ec2-host` | Secret text | The **private** IPv4 address of the `lifeline-health` instance |

Because Jenkins deploys from inside the VPC, the app server's security group can allow SSH (22) only from the Jenkins server's security group instead of from anywhere.

| GitHub Actions | Jenkins |
| --- | --- |
| `.github/workflows/ci-cd.yml` | `Jenkinsfile` |
| `on: push` | `triggers { pollSCM(...) }` |
| jobs `backend` and `frontend` side by side | `parallel { stage('Backend') ... stage('Frontend') ... }` |
| `upload-artifact` | `archiveArtifacts` |
| `if:` | `when { ... }` |
| Environment secrets | Jenkins credentials with `withCredentials` |
| `concurrency` | `options { disableConcurrentBuilds() }` |
| Required reviewers | an `input` step |

---

## Run it with Docker

Class 10 (Docker Fundamentals) packages Lifeline Health into containers. Follow the Docker lab guide; this is the short version.

| File | What it is |
| --- | --- |
| `api.Dockerfile` | The API image: Node.js 26 on Alpine, production packages only, runs as the `node` user, with a health check |
| `web.Dockerfile` | The website image, a multi-stage build: Node.js builds the React site, nginx serves it |
| `docker/nginx.conf` | nginx inside the `web` container: serves the site and passes `/api/` to the container named `api` |
| `.dockerignore` | What never goes into an image: `node_modules`, `.git`, `.env`, keys |
| `compose.yaml` | The whole stack (db, cache, api, web) with one command |

```bash
docker compose up -d --build
docker compose run --rm api node backend/scripts/migrate.js
docker compose run --rm api node backend/scripts/seed.js
curl http://localhost/api/health
```

---

## What is coming next

- **Class 9: Jenkins.** The `Jenkinsfile` in the project root runs the same `scripts/ci/*.sh` files from Jenkins. See [Run the pipeline in Jenkins](#run-the-pipeline-in-jenkins).
- **Class 10: Docker.** The four parts (frontend, backend, PostgreSQL and Redis) each run in their own container. See [Run it with Docker](#run-it-with-docker).
- Then Kubernetes, Helm, Terraform, monitoring with Prometheus, Grafana and ELK/EFK, DevSecOps and GitOps.

Because every setting comes from environment variables and every stage is a plain script,
this project moves into containers later with very few changes.

---

## Disclaimer

Lifeline Health is a **fictional organisation** created for the 10Alytics DevOps Bootcamp.
The clinics, doctors, addresses and phone numbers are made up. This is a training project,
**not medical advice**, and must not be used to collect real patient information.

Licensed under the [MIT License](LICENSE).
