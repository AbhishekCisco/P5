from fastapi import FastAPI, HTTPException

app = FastAPI()

employees = [
    {"id": 101, "name": "Rahul", "salary": 50000},
    {"id": 102, "name": "Amit", "salary": 60000},
    {"id": 103, "name": "Priya", "salary": 75000}
]


@app.get("/")
def home():
    return {"message": "FastAPI running inside Docker"}


@app.get("/employees")
def get_employees():
    return employees


@app.get("/employees/{emp_id}")
def get_employee(emp_id: int):

    for employee in employees:
        if employee["id"] == emp_id:
            return employee

    raise HTTPException(
        status_code=404,
        detail="Employee not found"
    )


@app.get("/health")
def health():
    return {"status": "healthy"}
