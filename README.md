# Backend Developer Intern Assignment — Task Manager API

A REST API with JWT authentication, role-based access control (user/admin), and full CRUD
for a `Task` entity, plus a small React frontend to exercise it end to end.

## Stack

- **Backend:** Node.js, Express, Sequelize ORM
  - **Database:** SQLite by default (zero setup — the file is created automatically), swappable
    to PostgreSQL via one env var (`DB_DIALECT=postgres`)
  - **Auth:** JWT access tokens (short-lived) + refresh tokens (long-lived), bcrypt password hashing
  - **Docs:** Swagger / OpenAPI (auto-generated from route annotations), plus a Postman collection
- **Frontend:** React 18 + Vite, React Router, Axios (with automatic token refresh on 401)

## Project structure

```
project/
├── backend/
│   ├── src/
│   │   ├── config/        # DB connection, Swagger config
│   │   ├── models/        # Sequelize models (User, Task) + associations
│   │   ├── middleware/    # auth, role guard, validation, error handler
│   │   ├── controllers/   # request handlers
│   │   ├── routes/v1/     # versioned Express routers (/api/v1/...)
│   │   ├── utils/         # JWT helpers, ApiError
│   │   ├── app.js         # Express app (middleware + routes)
│   │   └── server.js      # DB connect + listen
│   ├── package.json
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/axios.js         # axios instance, attaches JWT, auto-refreshes on 401
│   │   ├── context/AuthContext  # login/register/logout state
│   │   ├── pages/                # Login, Register, Dashboard
│   │   └── components/           # TaskForm, TaskList, ProtectedRoute, Alert
│   ├── package.json
│   └── Dockerfile
├── postman_collection.json
└── docker-compose.yml     # postgres + backend + frontend, all wired together
```

## Getting started (local, no Docker)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # defaults already work out of the box (SQLite)
npm run dev                # or: npm start
```

The API starts on `http://localhost:5000`.
- Health check: `GET /health`
- Swagger UI: `http://localhost:5000/api-docs`

No database setup is required for local dev — SQLite writes to `backend/data/dev.sqlite`
automatically. To use PostgreSQL instead, set in `.env`:

```
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=backend_intern_db
DB_USER=postgres
DB_PASSWORD=postgres
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Opens on `http://localhost:5173`. The Vite dev server proxies `/api` requests to the
backend on port 5000 (see `vite.config.js`), so no CORS config is needed in dev.

### 3. Docker (backend + Postgres + frontend, one command)

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Postgres: `localhost:5432`

## API overview

All endpoints are versioned under `/api/v1`.

| Method | Endpoint              | Auth        | Description                          |
|--------|------------------------|-------------|---------------------------------------|
| POST   | `/auth/register`       | Public      | Register a new user                  |
| POST   | `/auth/login`          | Public      | Log in, receive access + refresh JWT |
| POST   | `/auth/refresh`        | Public      | Exchange refresh token for new access token |
| GET    | `/auth/me`             | JWT         | Get current user profile             |
| GET    | `/tasks`               | JWT         | List tasks (own tasks; all tasks if admin), paginated, filterable by `status` |
| POST   | `/tasks`               | JWT         | Create a task                        |
| GET    | `/tasks/:id`           | JWT         | Get a single task                    |
| PUT    | `/tasks/:id`           | JWT         | Update a task                        |
| DELETE | `/tasks/:id`           | JWT         | Delete a task                        |
| GET    | `/admin/users`         | JWT + admin | List all users (role-gated example)  |

Full request/response schemas: **Swagger UI at `/api-docs`**, or import
`postman_collection.json` into Postman (it auto-captures tokens into collection
variables as you run Register/Login).

All responses follow a consistent envelope:
```json
{ "success": true, "data": { ... } }
{ "success": false, "message": "...", "errors": [ { "field": "...", "message": "..." } ] }
```

### Making a user an admin

For security, public registration always creates a `user` role — there's no way to
self-promote to admin through the API. Promote a user for testing/demo purposes either by:
- Setting `ALLOW_ADMIN_SELF_SIGNUP=true` in `.env` and passing `"role": "admin"` at register time, or
- Updating the row directly in the database (`UPDATE users SET role='admin' WHERE email='...'`).

## Security practices implemented

- **Password hashing:** bcrypt with per-user salt, hashing happens in a Sequelize model hook
  so it's impossible to accidentally save a plaintext password.
- **JWT:** short-lived access tokens (1h default) + separate longer-lived refresh tokens
  signed with a different secret; the frontend automatically retries a request once with
  a refreshed token on a 401, then redirects to `/login` if the refresh token is also invalid.
- **Role-based access control:** an `authorize(...roles)` middleware gates admin-only routes;
  task ownership is also enforced at the query level (a user can never fetch/update/delete
  another user's task, even by guessing an ID) — only `admin` bypasses the ownership scope.
- **Input validation & sanitization:** `express-validator` on every mutating route (registration
  password strength, email format/normalization, task field length limits, UUID param checks).
- **HTTP hardening:** `helmet` for secure headers, `cors`, request body size limit (10kb),
  and `express-rate-limit` on all `/api` routes to blunt brute-force/credential-stuffing attempts.
- **Centralized error handling:** no stack traces or internals leak to the client; Sequelize
  validation/uniqueness errors are normalized into the same `{success, message, errors}` shape
  as manual validation errors.
- **Least-privilege responses:** the default Sequelize scope on `User` excludes the password
  hash from every query result unless explicitly requested (used only internally for login).

## Scalability note

This is intentionally a modular monolith, structured so it can evolve without a rewrite:

- **Horizontal scaling of the API tier:** the API is stateless (JWTs carry auth state, no
  server-side sessions), so it can run as N replicas behind a load balancer (e.g. Nginx, ALB,
  or a Kubernetes Service) with no sticky-session requirement. `docker-compose.yml` can be
  extended with `deploy.replicas` or ported to a Kubernetes Deployment directly.
- **Database:** swapping SQLite → Postgres is a one-line env change since all access goes
  through Sequelize. For further growth: read replicas for `GET /tasks`-style read-heavy
  traffic, connection pooling (already configured), and eventually splitting `Task` into
  its own service/schema if it outgrows the `User` domain.
- **Caching:** a Redis layer would sit in front of hot reads (e.g. `GET /tasks` per user,
  `GET /admin/users`) and store refresh-token blocklists for immediate token revocation
  (currently revocation only happens at expiry).
- **Modularity for new features:** each domain (`auth`, `tasks`, `admin`) has its own
  controller/route/model files, so adding a new entity (e.g. `Projects`) means adding a
  new model + controller + router and mounting it in `routes/v1/index.js` — no changes
  needed elsewhere. This is the natural seam along which the monolith could later be split
  into microservices (auth-service, tasks-service) if team/scale demanded it.
- **Observability & rate limiting:** `morgan` request logging and `express-rate-limit` are
  already in place as the first layer of defense/visibility; a production deployment would
  add structured logging (e.g. pino + a log aggregator) and centralized metrics (Prometheus/Grafana).
- **API versioning:** routes are mounted under `/api/v1`, so breaking changes can ship as
  `/api/v2` without disrupting existing frontend/mobile clients.

## Notes / assumptions

- This environment couldn't reach the npm registry to run `npm install` end-to-end, so
  dependencies weren't installed or executed here — but the code was written carefully
  against each library's documented API (Sequelize v6, express-validator v7, etc.). Run
  `npm install` locally as the first step in both `backend/` and `frontend/`.
- Tests aren't included given the 2-hour scope, but the layered structure (controllers
  calling models, middleware separated out) is written to be testable with Jest + Supertest
  (mock the model layer, hit controllers directly, or spin up an in-memory SQLite DB for
  integration tests).
