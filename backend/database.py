import os
import sqlite3
from pathlib import Path

from pydantic import EmailStr

from .models import Employee, EmployeeCreate, EmployeeUpdate


DEFAULT_DATABASE_PATH = Path(__file__).with_name("employees.db")
DATABASE_PATH = Path(os.getenv("EMPLOYEE_DATABASE_PATH", DEFAULT_DATABASE_PATH))

SEED_EMPLOYEES = (
    ("Aisha Patel", "aisha.patel@example.com", "Engineering Manager", "Engineering"),
    ("Noah Williams", "noah.williams@example.com", "Product Designer", "Product"),
    ("Sofia Martinez", "sofia.martinez@example.com", "People Partner", "People"),
    ("Ethan Chen", "ethan.chen@example.com", "Backend Engineer", "Engineering"),
)


def connect() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database() -> None:
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS employees (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL,
                department TEXT NOT NULL
            )
            """
        )
        employee_count = connection.execute("SELECT COUNT(*) FROM employees").fetchone()[0]
        if employee_count == 0:
            connection.executemany(
                "INSERT INTO employees (name, email, role, department) VALUES (?, ?, ?, ?)",
                SEED_EMPLOYEES,
            )


def row_to_employee(row: sqlite3.Row) -> Employee:
    return Employee(
        id=row["id"],
        name=row["name"],
        email=EmailStr(row["email"]),
        role=row["role"],
        department=row["department"],
    )


def list_employees() -> list[Employee]:
    with connect() as connection:
        rows = connection.execute("SELECT * FROM employees ORDER BY id").fetchall()
    return [row_to_employee(row) for row in rows]


def get_employee_by_id(employee_id: int) -> Employee | None:
    with connect() as connection:
        row = connection.execute(
            "SELECT * FROM employees WHERE id = ?", (employee_id,)
        ).fetchone()
    return row_to_employee(row) if row else None


def create_employee(payload: EmployeeCreate) -> Employee:
    with connect() as connection:
        cursor = connection.execute(
            "INSERT INTO employees (name, email, role, department) VALUES (?, ?, ?, ?)",
            (payload.name, str(payload.email), payload.role, payload.department),
        )
        row = connection.execute(
            "SELECT * FROM employees WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
    return row_to_employee(row)


def update_employee(employee_id: int, payload: EmployeeUpdate) -> Employee | None:
    changes = payload.model_dump(exclude_unset=True)
    if changes:
        if "email" in changes and changes["email"] is not None:
            changes["email"] = str(changes["email"])
        assignments = ", ".join(f"{field} = ?" for field in changes)
        values = [*changes.values(), employee_id]
        with connect() as connection:
            connection.execute(
                f"UPDATE employees SET {assignments} WHERE id = ?", values
            )
    return get_employee_by_id(employee_id)


def delete_employee_by_id(employee_id: int) -> bool:
    with connect() as connection:
        cursor = connection.execute("DELETE FROM employees WHERE id = ?", (employee_id,))
    return cursor.rowcount > 0


def email_exists(email: str, excluding_id: int | None = None) -> bool:
    with connect() as connection:
        if excluding_id is None:
            row = connection.execute(
                "SELECT 1 FROM employees WHERE email = ?", (email,)
            ).fetchone()
        else:
            row = connection.execute(
                "SELECT 1 FROM employees WHERE email = ? AND id != ?",
                (email, excluding_id),
            ).fetchone()
    return row is not None
