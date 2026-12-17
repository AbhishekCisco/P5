import os
import time
from contextlib import asynccontextmanager
from decimal import Decimal
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import Integer, Numeric, String, create_engine, select, text
from sqlalchemy.engine import URL
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

database_url = URL.create(
    drivername="mysql+pymysql",
    username=os.getenv("DB_USERNAME", "employee"),
    password=os.getenv("DB_PASSWORD", ""),
    host=os.getenv("DB_HOST", "localhost"),
    port=int(os.getenv("DB_PORT", "3306")),
    database=os.getenv("DB_NAME", "employee_db"),
)
engine = create_engine(database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(150), nullable=False)
    department: Mapped[str] = mapped_column(String(100), nullable=False)
    salary: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)


class EmployeeRequest(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=100)]
    email: EmailStr
    department: Annotated[str, Field(min_length=1, max_length=100)]
    salary: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]


class EmployeeResponse(EmployeeRequest):
    id: int

    model_config = ConfigDict(from_attributes=True)


@asynccontextmanager
async def lifespan(_: FastAPI):
    for attempt in range(30):
        try:
            Base.metadata.create_all(bind=engine)
            break
        except OperationalError:
            if attempt == 29:
                raise
            time.sleep(2)
    yield
    engine.dispose()


app = FastAPI(
    title="Employee CRUD Service",
    lifespan=lifespan,
    docs_url="/employees/docs",
    openapi_url="/employees/openapi.json",
)


def get_db():
    with SessionLocal() as db:
        yield db


DatabaseSession = Annotated[Session, Depends(get_db)]


@app.get("/employees/live")
def liveness():
    return {"status": "UP"}


@app.get("/employees/health")
def health(db: DatabaseSession):
    try:
        db.execute(text("SELECT 1"))
    except OperationalError as error:
        raise HTTPException(status_code=503, detail="Database unavailable") from error
    return {"status": "UP"}


@app.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(request: EmployeeRequest, db: DatabaseSession):
    employee = Employee(**request.model_dump())
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


@app.get("/employees", response_model=list[EmployeeResponse])
def list_employees(db: DatabaseSession):
    return db.scalars(select(Employee).order_by(Employee.id)).all()


@app.get("/employees/{employee_id}", response_model=EmployeeResponse)
def get_employee(employee_id: int, db: DatabaseSession):
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@app.put("/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee(employee_id: int, request: EmployeeRequest, db: DatabaseSession):
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    for field, value in request.model_dump().items():
        setattr(employee, field, value)
    db.commit()
    db.refresh(employee)
    return employee


@app.delete("/employees/{employee_id}")
def delete_employee(employee_id: int, db: DatabaseSession):
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    db.delete(employee)
    db.commit()
    return {"message": "Employee deleted successfully"}