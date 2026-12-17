from fastapi import FastAPI

app = FastAPI(title="General API Service")


@app.get("/api")
def home():
    return {
        "application": "Employee Management System",
        "service": "General API",
        "status": "Running",
    }


@app.get("/api/health")
def health():
    return {"status": "UP"}