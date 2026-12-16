# Lab 8: Build a FastAPI Image with Docker Compose

Build a custom FastAPI image from a Dockerfile and run it using Compose. The API returns a welcome message and a small in-memory employee list. It does not use a database.

## Project files

```text
fastapi-compose/
|-- Dockerfile
|-- compose.yaml
|-- main.py
|-- README.md
`-- requirements.txt
```

## 1. Explore the application

`main.py` defines these endpoints:

| Method | Path | Result |
|---|---|---|
| `GET` | `/` | `{"message":"Welcome to Docker Compose"}` |
| `GET` | `/employees` | Rahul (101), Amit (102), and Priya (103) |

FastAPI's interactive endpoint explorer is at `/docs` when the service is running.

## 2. Understand the image build

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

The Dockerfile selects Python 3.12 slim, sets `/app` as its working directory, installs FastAPI and Uvicorn from `requirements.txt`, copies the application, documents port 8000, and starts Uvicorn. Dependencies are copied and installed before `main.py`, so a code-only edit can reuse Docker's dependency layer. `EXPOSE` documents the container port; Compose publishes it to the host.

The `CMD` value `main:app` asks Uvicorn to import the `main` module and use its FastAPI object named `app`. Binding to `0.0.0.0` makes the server reachable through Docker's published port.

## 3. Understand Compose `build` and `image`

```yaml
services:
  backend:
    build: .
    image: fastapi-demo:1.0
    container_name: fastapi-compose-demo
    ports:
      - "8000:8000"
```

| Property | Purpose |
|---|---|
| `backend` | Compose service name. |
| `build: .` | Build a custom image using the Dockerfile and build context in this directory. |
| `image: fastapi-demo:1.0` | Name and tag the resulting image. |
| `container_name` | Set a readable Docker container name. |
| `"8000:8000"` | Map host port 8000 to container port 8000. |

`image` selects an image to run (for example `mysql:8.4` or `nginx:alpine`). `build` builds a custom image from a Dockerfile. For a service that defines both, Compose builds from the specified context and assigns the resulting image the given name and tag. Use `image` alone for published images; use `build` for your own application.

## 4. Build and start the application

From this directory, run:

```bash
docker compose up -d --build
```

`--build` asks Compose to build the image before starting the service; `-d` runs in the background. Check it with:

```bash
docker compose ps
docker compose logs -f backend
```

Open <http://localhost:8000/docs> or test the routes:

```bash
curl http://localhost:8000/
curl http://localhost:8000/employees
```

Expected welcome response:

```json
{"message":"Welcome to Docker Compose"}
```

```mermaid
flowchart LR
    A[Dockerfile and FastAPI source] -->|build: .| B[fastapi-demo:1.0 image]
    B --> C[backend container]
    C -->|publish 8000:8000| D[Browser localhost:8000]
```

## 5. Change the application and rebuild

For example, change the response in `main.py`:

```python
@app.get("/")
def home():
    return {"message": "Docker Compose Version 2"}
```

Build and start again:

```bash
docker compose up -d --build
```

Compose rebuilds the custom image and replaces the service container with one using the updated application. Verify the new response at <http://localhost:8000/>.

## 6. Clean up

```bash
docker compose down
```

This removes the application container and default network. The built image remains available locally; remove it with `docker image rm fastapi-demo:1.0` if you no longer need it.