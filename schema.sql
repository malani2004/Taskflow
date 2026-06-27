-- TaskFlow Schema (reference; Hibernate generates this automatically via ddl-auto=update)
-- Run against SQLite: sqlite3 taskflow.db < schema.sql

CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL CHECK(length(name) <= 100),
    description TEXT    CHECK(length(description) <= 500),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL CHECK(length(title) <= 200),
    description TEXT    CHECK(length(description) <= 2000),
    status      TEXT    NOT NULL DEFAULT 'TODO'
                        CHECK(status IN ('TODO','DOING','DONE')),
    priority    TEXT    NOT NULL DEFAULT 'MEDIUM'
                        CHECK(priority IN ('LOW','MEDIUM','HIGH')),
    due_date    TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    project_id  INTEGER REFERENCES projects(id) ON DELETE CASCADE
);

-- Indexes to support filtered/sorted list queries
-- Supports: WHERE status = ? (filter) and ORDER BY due_date
CREATE INDEX IF NOT EXISTS idx_task_status    ON tasks(status);
-- Supports: WHERE priority = ?
CREATE INDEX IF NOT EXISTS idx_task_priority  ON tasks(priority);
-- Supports: ORDER BY due_date ASC/DESC
CREATE INDEX IF NOT EXISTS idx_task_due_date  ON tasks(due_date);
-- Supports: WHERE project_id = ? (filter by project)
CREATE INDEX IF NOT EXISTS idx_task_project   ON tasks(project_id);
