PRAGMA foreign_keys = ON;
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('user','admin')),
  createdAt TEXT NOT NULL
) STRICT;
CREATE TABLE attendance (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  workDate TEXT NOT NULL,
  checkInAt TEXT NOT NULL,
  checkOutAt TEXT,
  status TEXT NOT NULL CHECK(status IN ('on_time','late')),
  UNIQUE(userId, workDate),
  CHECK(checkOutAt IS NULL OR checkOutAt >= checkInAt)
) STRICT;
CREATE INDEX attendance_work_date ON attendance(workDate);
PRAGMA user_version=1;
