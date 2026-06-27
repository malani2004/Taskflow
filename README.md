# ⚡ TaskFlow

A full-stack task management app built with **Spring Boot** (Java 17) + **React** (Vite), persisted in **SQLite**.

---

## Tech Stack

| Layer     | Technology                                   |
|-----------|----------------------------------------------|
| Backend   | Java 17 · Spring Boot 3.2 · Spring Data JPA  |
| Database  | SQLite (via sqlite-jdbc + Hibernate dialect)  |
| Frontend  | React 18 · Vite · Axios                      |
| Tests     | JUnit 5 · MockMvc · H2 (in-memory)           |
| API Docs  | SpringDoc OpenAPI / Swagger UI               |
| CI        | GitHub Actions                               |

---

## Running Locally

### Prerequisites
- Java 17+
- Maven 3.8+ (or use `./mvnw`)
- Node.js 18+

### 1 — Backend

```bash
cd backend
mvn spring-boot:run
# API starts on http://localhost:8080
# SQLite DB created at ./taskflow.db automatically
# Swagger UI: http://localhost:8080/swagger-ui.html
```

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

### Docker Compose (optional)

```bash
docker compose up --build
# API → http://localhost:8080
# Frontend → http://localhost:5173
```

---

## Running Tests

```bash
cd backend
mvn test
```

Tests use an H2 in-memory database (profile `test`). No external services needed.

---

## API Endpoints

### Tasks

| Method | Path                | Description                              |
|--------|---------------------|------------------------------------------|
| GET    | `/api/tasks`        | List tasks (filter, sort, paginate)      |
| GET    | `/api/tasks/{id}`   | Get single task                          |
| POST   | `/api/tasks`        | Create task                              |
| PUT    | `/api/tasks/{id}`   | Update task                              |
| DELETE | `/api/tasks/{id}`   | Delete task                              |

#### GET `/api/tasks` — Query Parameters

| Param      | Type   | Default     | Description                            |
|------------|--------|-------------|----------------------------------------|
| `status`   | enum   | —           | Filter: `TODO` / `DOING` / `DONE`      |
| `priority` | enum   | —           | Filter: `LOW` / `MEDIUM` / `HIGH`      |
| `projectId`| long   | —           | Filter tasks belonging to a project    |
| `sortBy`   | string | `createdAt` | `createdAt` / `dueDate` / `priority` / `title` |
| `sortDir`  | string | `desc`      | `asc` or `desc`                        |
| `page`     | int    | `0`         | Zero-based page number                 |
| `size`     | int    | `20`        | Items per page                         |

#### Task JSON body (POST / PUT)

```json
{
  "title":       "Write unit tests",
  "description": "Cover service layer",
  "status":      "TODO",
  "priority":    "HIGH",
  "dueDate":     "2025-08-01",
  "projectId":   1
}
```

### Projects

| Method | Path                  | Description          |
|--------|-----------------------|----------------------|
| GET    | `/api/projects`       | List all projects    |
| GET    | `/api/projects/{id}`  | Get single project   |
| POST   | `/api/projects`       | Create project       |
| PUT    | `/api/projects/{id}`  | Update project       |
| DELETE | `/api/projects/{id}`  | Delete (cascades)    |

### HTTP Status Codes Used

| Code | When                                         |
|------|----------------------------------------------|
| 200  | Successful GET / PUT                         |
| 201  | Successful POST (resource created)           |
| 204  | Successful DELETE                            |
| 400  | Malformed JSON / invalid enum value          |
| 404  | Resource not found                           |
| 422  | Bean Validation failed (field errors in body)|

---

## Database Schema

See `schema.sql` for the reference DDL. Two related tables:

```
projects (id, name, description, created_at, updated_at)
tasks    (id, title, description, status, priority, due_date,
          created_at, updated_at, project_id → projects.id)
```

Indexes on `status`, `priority`, `due_date`, and `project_id` support
the filtered/sorted list query efficiently.

---

## Design Notes & Trade-offs

### What I chose and why

**SQLite over PostgreSQL** — zero-config for local development and the assignment scope. Hibernate handles all DDL via `ddl-auto=update`. Switching to PostgreSQL is one property change (`spring.datasource.url`, dialect).

**JPQL filter query with optional params** — I used a single `@Query` with `:param IS NULL OR ...` conditions so the filtering is done in SQL, not in Java stream. This is efficient for most data volumes.

**DTOs instead of exposing entities directly** — avoids Jackson lazy-loading issues and keeps the API contract decoupled from the JPA model.

**H2 for tests** — lets integration tests run without SQLite on the path. The `application-test.properties` profile swaps the datasource and dialect transparently.

### What I would add for production

- **PostgreSQL** — replace SQLite; add connection pooling (HikariCP, already bundled).
- **JWT Authentication** — Spring Security + a `/auth/login` endpoint; tasks scoped to a user.
- **Optimistic concurrency** — add a `@Version` field to `Task`; return 409 on conflict.
- **Flyway migrations** — replace `ddl-auto=update` with versioned migrations for safe schema evolution.
- **Soft deletes** — `deleted_at` column + Hibernate filter so data is recoverable.
- **Rate limiting** — bucket4j or Spring Cloud Gateway for API protection.
- **Observability** — Micrometer + Prometheus metrics; structured JSON logging.
- **Frontend state management** — React Query for caching/invalidation instead of manual `loadTasks()` calls.

---

## AI Assistant Usage

This project was built with the assistance of **Claude (Anthropic)** for:

- Scaffolding the Spring Boot project structure (entities, DTOs, repository, service, controller layers)
- Writing the integration test suite (MockMvc-based)
- React component structure and CSS design system
- Docker Compose and GitHub Actions CI configuration
- README and schema.sql

All code was reviewed, understood, and is explainable line-by-line. The architecture decisions, trade-off choices, and design notes reflect genuine understanding of the codebase.
