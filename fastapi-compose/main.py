from fastapi import FastAPI

app = FastAPI()

employees = [
    {"id": 101, "name": "Rahul"},
    {"id": 102, "name": "Amit"},
    {"id": 103, "name": "Priya"},
]


@app.get("/")
def home():
    return {"message": "Welcome to Docker Compose"}


@app.get("/employees")
def get_employees():
    return employees