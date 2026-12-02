from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field


class EmployeeCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    role: str = Field(min_length=2, max_length=80)
    department: str = Field(min_length=2, max_length=80)


class EmployeeUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    email: EmailStr | None = None
    role: str | None = Field(default=None, min_length=2, max_length=80)
    department: str | None = Field(default=None, min_length=2, max_length=80)


class Employee(EmployeeCreate):
    id: int


app = FastAPI(title="Employee Management API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

employees: dict[int, Employee] = {
    1: Employee(
        id=1,
        name="Aisha Patel",
        email="aisha.patel@example.com",
        role="Engineering Manager",
        department="Engineering",
    ),
    2: Employee(
        id=2,
        name="Noah Williams",
        email="noah.williams@example.com",
        role="Product Designer",
        department="Product",
    ),
    3: Employee(
        id=3,
        name="Sofia Martinez",
        email="sofia.martinez@example.com",
        role="People Partner",
        department="People",
    ),
    4: Employee(
        id=4,
        name="Ethan Chen",
        email="ethan.chen@example.com",
        role="Backend Engineer",
        department="Engineering",
    ),
}


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "Employee Management API is running"}


@app.get("/employees", response_model=list[Employee])
def get_employees() -> list[Employee]:
    return list(employees.values())


@app.get("/employees/{employee_id}", response_model=Employee)
def get_employee(employee_id: int) -> Employee:
    employee = employees.get(employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@app.post("/employees", response_model=Employee, status_code=status.HTTP_201_CREATED)
def create_employee(payload: EmployeeCreate) -> Employee:
    if any(employee.email == payload.email for employee in employees.values()):
        raise HTTPException(status_code=409, detail="Email already exists")

    employee_id = max(employees, default=0) + 1
    employee = Employee(id=employee_id, **payload.model_dump())
    employees[employee_id] = employee
    return employee


@app.put("/employees/{employee_id}", response_model=Employee)
def update_employee(employee_id: int, payload: EmployeeUpdate) -> Employee:
    employee = employees.get(employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")

    changes = payload.model_dump(exclude_unset=True)
    if changes.get("email") is not None and any(
        existing.id != employee_id and existing.email == changes["email"]
        for existing in employees.values()
    ):
        raise HTTPException(status_code=409, detail="Email already exists")

    employee = employee.model_copy(update=changes)
    employees[employee_id] = employee
    return employee


@app.delete("/employees/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(employee_id: int) -> None:
    if employee_id not in employees:
        raise HTTPException(status_code=404, detail="Employee not found")
    del employees[employee_id]
