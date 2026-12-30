<!-- @format -->

# hello-api

A small TypeScript and Express API connected to a PostgreSQL 17 database that runs in Docker Compose. It has separate liveness and readiness checks.

This is the first project in my systems design learning roadmap. The goal was to set up a clean backend workflow: a typed API, a reproducible database, configuration kept out of the code, and a repo that anyone can clone and run.

> **Current status:** the API connects to PostgreSQL and checks that it can run a query. It doesn't store or return any application data yet.

## Demo

[![Download the hello-api demo video](docs/demo-cover.jpg)](https://github.com/derealkello011-ui/hello-api/raw/main/docs/demo.mp4)

Click the image to download the 54-second video (3 MB, with sound). It shows the three endpoints, what happens when the database goes down, how the API recovers, and a clean shutdown.

## Contents

- [Demo](#demo)
- [Tech stack](#tech-stack)
- [How it fits together](#how-it-fits-together)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [API reference](#api-reference)
- [Working with the database](#working-with-the-database)
- [Project structure](#project-structure)
- [Design decisions](#design-decisions)
- [Troubleshooting](#troubleshooting)
- [What's next](#whats-next)
- [License](#license)

## Tech stack

| Tool           | Version                       | Used for                                                       |
| -------------- | ----------------------------- | -------------------------------------------------------------- |
| Node.js        | 20.6 or newer (built with 26) | Running the API                                                |
| TypeScript     | 7                             | Type checking and compiling to JavaScript                      |
| Express        | 5                             | HTTP server and routing                                        |
| pg             | 8                             | PostgreSQL client and connection pool                          |
| tsx            | 4                             | Running TypeScript directly, with auto-restart, in development |
| PostgreSQL     | 17                            | Database                                                       |
| Docker Compose | v2                            | Running PostgreSQL locally                                     |

## How it fits together

```text
                     your computer
┌─────────────────────────────────────────────────────┐
│                                                     │
│   client (curl or browser)                          │
│        │                                            │
│        │  GET /api/v1/health or /api/v1/ready       │
│        ▼                                            │
│   hello-api (Node.js, port 3000)                    │
│        │                                            │
│        │  SQL through a connection pool (pg)        │
│        ▼                                            │
│   PostgreSQL 17 (Docker container, port 5432)       │
│        │                                            │
│        ▼                                            │
│   named volume (keeps the data on disk)             │
│                                                     │
└─────────────────────────────────────────────────────┘
```

The API runs directly on your computer. Only PostgreSQL runs in Docker.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 20.6 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), installed and running
- [Git](https://git-scm.com/)

### 1. Clone the repo

```bash
git clone https://github.com/derealkello011-ui/hello-api.git
cd hello-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your `.env` file

```bash
cp .env.example .env
```

Open `.env` and fill in every value. For example:

```dotenv
PORT=3000
POSTGRES_USER=hello_user
POSTGRES_PASSWORD=choose_a_password
POSTGRES_DB=hello_db
DATABASE_URL=postgresql://hello_user:choose_a_password@localhost:5432/hello_db
```

The user, password and database name in `DATABASE_URL` must match the three `POSTGRES_*` values. Write them out in full: Node's `--env-file` doesn't replace references such as `${POSTGRES_USER}`.

### 4. Start PostgreSQL

```bash
docker compose up -d
docker compose ps
```

The `db` service should have a status of `Up`. Start it before the API, because the API exits if it can't reach the database at startup.

### 5. Start the API

```bash
npm run dev
```

You should see:

```text
Database connected: { now: 2026-12-30T11:24:18.495Z }
Server is running on port 3000
```

To stop the API, press `Ctrl+C`. It finishes requests in progress and closes its database connections before it exits.

### 6. Check that it works

In a second terminal:

```bash
curl http://localhost:3000/api/v1/health
curl http://localhost:3000/api/v1/ready
```

In Windows PowerShell, use `curl.exe` instead of `curl`.

The first returns `{"status":"healthy"}`. The second returns the current time from PostgreSQL.

## Environment variables

| Variable            | Used by        | Description                                                              |
| ------------------- | -------------- | ------------------------------------------------------------------------ |
| `PORT`              | API            | Port the API listens on. Falls back to `3000` if it's empty or not set   |
| `POSTGRES_USER`     | Docker Compose | Database user to create                                                  |
| `POSTGRES_PASSWORD` | Docker Compose | Password for that user. Required                                         |
| `POSTGRES_DB`       | Docker Compose | Name of the database to create                                           |
| `DATABASE_URL`      | API            | Address the API connects to. Must match the `POSTGRES_*` values. Required |

- `.env` is ignored by Git, so real passwords are never committed. `.env.example` lists the variables with placeholder values.
- If the password contains characters such as `@`, `/`, `#` or `%`, percent-encode them in `DATABASE_URL` only. For example, `@` becomes `%40`.
- The three `POSTGRES_*` values are only applied when the database volume is **empty**. Changing them later has no effect on an existing database. See [Troubleshooting](#troubleshooting).

## Scripts

| Command         | What it does                                                    |
| --------------- | --------------------------------------------------------------- |
| `npm run dev`   | Runs `src/index.ts` with `tsx` and restarts when a file changes |
| `npm run build` | Type-checks the code and compiles it from `src/` to `dist/`     |
| `npm start`     | Runs the compiled code in `dist/`. Run `npm run build` first    |

To run the compiled version:

```bash
npm run build
npm start
```

## API reference

All routes start with `/api/v1`.

| Route                | What it does                                 | Success | Database down |
| -------------------- | -------------------------------------------- | ------- | ------------- |
| `GET /api/v1`        | Returns a welcome message                    | `200`   | `200`         |
| `GET /api/v1/health` | Liveness: is the API process working?        | `200`   | `200`         |
| `GET /api/v1/ready`  | Readiness: can the API use the database now? | `200`   | `503`         |

### `GET /api/v1/health`

Reports whether the API process is running and able to respond.

**Request**

```bash
curl -i http://localhost:3000/api/v1/health
```

**Response: `200 OK`**

```json
{
  "status": "healthy"
}
```

This endpoint doesn't check PostgreSQL. The reason is explained in [Design decisions](#design-decisions).

### `GET /api/v1/ready`

Runs a small query to check that the API can use PostgreSQL.

**Request**

```bash
curl -i http://localhost:3000/api/v1/ready
```

**Response: `200 OK`**

```json
{
  "current_time": "2026-12-30T11:30:00.254Z"
}
```

**Response when the database is down: `503 Service Unavailable`**

```json
{
  "error": "Service Unavailable"
}
```

The API keeps running and becomes ready again when the database returns.

Any other route returns Express's default `404 Not Found` response.

## Working with the database

### Open a SQL prompt

Replace the user and database name with the values from your `.env`:

```bash
docker compose exec db psql -U hello_user -d hello_db
```

Type `\q` to exit.

### Connection details

| Setting                  | Value                     |
| ------------------------ | ------------------------- |
| Host                     | `localhost`               |
| Port                     | `5432`                    |
| User, password, database | The values in your `.env` |

### Stop, restart and reset

| Command                  | Container | Data                    |
| ------------------------ | --------- | ----------------------- |
| `docker compose restart` | Restarted | Kept                    |
| `docker compose down`    | Removed   | Kept                    |
| `docker compose down -v` | Removed   | **Deleted permanently** |

> **Warning:** `docker compose down -v` deletes the volume and everything in the database. There is no undo.

### View the logs

```bash
docker compose logs db
```

## Project structure

```text
hello-api/
├── src/
│   ├── index.ts            # Express app, startup and shutdown
│   ├── db.ts               # PostgreSQL connection pool
│   └── routes/
│       └── healthRoute.ts  # The /health and /ready routes
├── docs/                   # Demo video and its cover image
├── dist/                   # Compiled JavaScript (generated, not committed)
├── .env                    # Your local settings (not committed)
├── .env.example            # The variables you need, with placeholder values
├── .gitignore
├── docker-compose.yaml     # PostgreSQL service and its volume
├── LICENSE
├── package.json
├── package-lock.json
├── README.md
└── tsconfig.json           # TypeScript settings (strict mode is on)
```

## Design decisions

**The database uses a named volume.** Containers are disposable, but data isn't. With a named volume, a new container reattaches to the existing data. Without one, PostgreSQL's image creates an anonymous volume, and each new container starts with an empty database while the old data is left orphaned.

**The Compose project name is fixed.** Compose adds the project name to the start of volume names, and by default it uses the folder name. Setting `name: hello-api` means renaming the folder can't disconnect the database from its data.

**PostgreSQL is pinned to version 17.** Using `latest` could pull in a new major version without warning, and a new major version can't read an older version's data files directly.

**`/health` doesn't depend on PostgreSQL.** It is a _liveness_ check: it answers "is this process working?" Tools often restart a service when this check fails, and restarting the API can't fix a broken database. `/ready` is a separate _readiness_ check: it queries the database and answers "can this service handle requests right now?"

**The connection pool has an error handler.** The pool keeps idle connections open for a short time. If PostgreSQL stops while one is open, the pool emits an `error` event, and without a listener that event would crash the API. The handler logs the error and keeps the process running, and later queries open new connections.

**The API handles shutdown signals.** On `SIGINT` (`Ctrl+C`) or `SIGTERM` (sent by tools such as Docker), it stops accepting new connections, lets requests in progress finish, then closes the connection pool. The order matters, because those requests may still need the database. If this takes longer than 10 seconds, the API exits anyway, so one stuck request can't block a shutdown.

**Settings live in environment variables.** The same code can run with different settings on different machines, and secrets stay out of Git. Node loads the file with its built-in `--env-file` flag, so no extra package is needed.

## Troubleshooting

**`node: .env: not found`**
You haven't created your `.env` file. Follow [step 3](#3-create-your-env-file).

**`Cannot find module '.../dist/index.js'`**
The code hasn't been compiled yet. Run `npm run build`, then `npm start`.

**`EADDRINUSE: address already in use`**
Another program is using the API's port. Stop it, or change `PORT` in `.env`.

**Port 5432 is already in use**
PostgreSQL may already be installed on your computer, or another container may be using the port. In `docker-compose.yaml`, change only the left-hand number, for example `"5433:5432"`, then use port 5433 in `DATABASE_URL`.

**Docker can't connect to the Docker API or daemon**
Docker Desktop isn't running. Start it and try again.

**`password authentication failed for user ...`**
Check that `DATABASE_URL` matches the `POSTGRES_*` values and contains no `${...}`. If the user in the error isn't the one in `.env`, your terminal may already have its own `DATABASE_URL`, which takes priority over the file. Open a new terminal. `docker compose logs db` often shows a more exact reason.

**You changed a `POSTGRES_*` value and now can't log in**
Those values are only used when the database is first created. Either go back to the old values, or, if you don't need the data, reset the database:

```bash
docker compose down -v
docker compose up -d
```

## What's next

- [x] Connect the API to PostgreSQL
- [x] Add a readiness check that includes the database
- [x] Let requests in progress finish before shutting down
- [ ] Add `POST /users` and `GET /users`
- [ ] Add automated tests

## License

[MIT](LICENSE)
