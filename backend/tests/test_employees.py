from fastapi.testclient import TestClient

from backend.main import app, employees


client = TestClient(app)


def reset_employees() -> None:
    original_ids = set(range(1, 5))
    for employee_id in list(employees):
        if employee_id not in original_ids:
            del employees[employee_id]


def test_get_all_employees() -> None:
    response = client.get("/employees")

    assert response.status_code == 200
    assert len(response.json()) >= 4


def test_get_employee_by_id() -> None:
    response = client.get("/employees/1")

    assert response.status_code == 200
    assert response.json()["name"] == "Aisha Patel"


def test_employee_crud() -> None:
    reset_employees()
    payload = {
        "name": "Jamie Rivera",
        "email": "jamie.rivera@example.com",
        "role": "QA Engineer",
        "department": "Engineering",
    }

    created = client.post("/employees", json=payload)
    assert created.status_code == 201
    employee_id = created.json()["id"]

    updated = client.put(
        f"/employees/{employee_id}",
        json={"role": "Senior QA Engineer"},
    )
    assert updated.status_code == 200
    assert updated.json()["role"] == "Senior QA Engineer"

    deleted = client.delete(f"/employees/{employee_id}")
    assert deleted.status_code == 204
    assert client.get(f"/employees/{employee_id}").status_code == 404


def test_missing_employee_returns_404() -> None:
    response = client.get("/employees/99999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Employee not found"}
