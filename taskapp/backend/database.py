import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
DB = DATA/"tasks.sqlite3"

@contextmanager
def connection():
    DATA.mkdir(exist_ok=True)
    with closing(sqlite3.connect(DB, timeout=5)) as conn:
        conn.row_factory = sqlite3.Row
        with conn:
            yield conn

def init():
    with connection() as conn:
        conn.execute(""" 
CREATE TABLE IF NOT EXISTS tasks (
id INTEGER PRIMARY KEY AUTOINCREMENT,
title TEXT NOT NULL ,
description TEXT NOT NULL,
completed BOOLEAN NOT NULL DEFAULT 0)
"""
        )

def list_all():
    with connection() as conn:
        return [dict(row) for row in conn.execute("SELECT * FROM tasks ORDER BY id")]

def get(task_id):
    with connection() as conn:
        row = conn.execute(
            "SELECT * FROM tasks WHERE id = ?", (task_id,)
        ).fetchone()
        return dict(row) if row is not None else None


def create(values):
    with connection() as conn:
        cursor = conn.execute(
            "INSERT INTO tasks (title, description, completed) "
            "VALUES (:title, :description, :completed)",
            values,
        )
        return {"id": cursor.lastrowid, **values}


def update(task_id, values):
    with connection() as conn:
        row = {"id": task_id, **values}
        cursor = conn.execute(
            "UPDATE tasks SET title=:title, description=:description, "
            "completed=:completed WHERE id=:id",
            row,
        )
        return row if cursor.rowcount else None


def delete(task_id):
    with connection() as conn:
        cursor = conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        return cursor.rowcount == 1
