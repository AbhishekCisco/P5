# Lab 1: Dockerize a FastAPI Employee API

Build a small FastAPI service, package it into a Docker image, run it as a container, and inspect its endpoints and processes. The employee data is held in memory; this lab does not use a database.

## Project files

```text
fastapi-docker/
|-- .dockerignore
|-- Dockerfile
|-- main.py
|-- README.md
`-- requirements.txt
```

## Prerequisites

- Docker Engine or Docker Desktop installed and running.
- A terminal opened in this directory.

Check the installation:

```bash
docker --version
```

## 1. Explore the application

`main.py` creates a FastAPI application and an in-memory list:

| ID | Name | Salary |
|---:|---|---:|
| 101 | Rahul | 50000 |
| 102 | Amit | 60000 |
| 103 | Priya | 75000 |

| Method | URL | Result |
|---|---|---|
| `GET` | `/` | `{"message":"FastAPI running inside Docker"}` |
| `GET` | `/employees` | All three employees |
| `GET` | `/employees/101` | Rahul's employee record |
| `GET` | `/employees/{emp_id}` | Matching record, or HTTP 404 when missing |
| `GET` | `/health` | `{"status":"UP"}` |

FastAPI's interactive Swagger UI is available at `/docs` after the service starts.

The `requirements.txt` file lists the Python packages installed in the image:

```text
fastapi
uvicorn
```

## 2. Understand the Dockerfile

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

| Instruction | What it means |
|---|---|
| `FROM python:3.12-slim` | Starts from the official Python 3.12 slim image. Python is already installed. `slim` is a lightweight Debian-based variant with fewer OS packages than `python:3.12`; `python:3.12` includes more OS packages, while `python:3.12-alpine` uses Alpine Linux. `ubuntu:24.04` is an Ubuntu base and needs Python configured separately. Docker pulls the base image if it is not already local. |
| `WORKDIR /app` | Sets the working directory inside the image and container. Docker creates it when needed. Later relative `COPY`, `RUN`, and `CMD` paths use it. It is not a directory on your computer. |
| `COPY requirements.txt .` | Copies the dependency file from the build context into `/app`. The syntax is `COPY source destination`; `.` means the current image working directory. |
| `RUN pip install --no-cache-dir -r requirements.txt` | Runs while building the image and installs packages from `requirements.txt`. `--no-cache-dir` avoids retaining pip's download cache in the image; it does not turn off Docker layer caching. |
| `COPY . .` | Copies the rest of the build context to `/app`. `.dockerignore` excludes files from that context. |
| `EXPOSE 8000` | Documents that the app listens on container port 8000. It does not publish the port on your host; use `docker run -p` for that. |
| `CMD [...]` | Defines the default process when a container starts. This exec-form command runs Uvicorn. |

The two `COPY` instructions are deliberate: Docker installs dependencies before copying application code. If only `main.py` changes, Docker can reuse the dependency-installation layer, making a rebuild faster as long as earlier layers are unchanged.

### `RUN` versus `CMD`

| Feature | `RUN` | `CMD` |
|---|---|---|
| When it executes | Image build time (`docker build`) | Container startup (`docker run` or `docker start`) |
| Purpose | Install packages or configure the image | Start the application process |
| Creates a filesystem layer | Yes | No |
| Number of instructions | Can be used multiple times | Only the last `CMD` is effective |

For example, `RUN pip install fastapi` prepares the image; `CMD ["uvicorn", ...]` starts the service.

### Why `0.0.0.0`?

`127.0.0.1` accepts connections only through the container's loopback interface. `0.0.0.0` listens on all container IPv4 interfaces, allowing Docker's published port to reach Uvicorn.

In `main:app`, `main` is the Python module in `main.py`, and `app` is the FastAPI object created by `app = FastAPI()`.

| Command argument | Meaning |
|---|---|
| `uvicorn` | ASGI server that runs FastAPI |
| `main:app` | Import `main` and use its `app` object |
| `--host 0.0.0.0` | Listen on all container IPv4 interfaces |
| `--port 8000` | Listen on container port 8000 |

### What `.dockerignore` does

It prevents unnecessary or sensitive files from being sent in the build context. This lab excludes virtual environments, Python bytecode/cache, `.git`, `.env`, and pytest cache. Do not copy real secrets into an image.

## 3. Build the image

Run this in `fastapi-docker`. The final `.` is the Docker build context:

```bash
docker build -t fastapi-employee:1.0 .
```

Docker reads the Dockerfile, copies the files in the context, and installs `fastapi` and `uvicorn` from `requirements.txt`. The image is named `fastapi-employee` with tag `1.0`.

## 4. Run the container

```bash
docker run -d \
  --name fastapi-app \
  -p 8000:8000 \
  fastapi-employee:1.0
```

`-d` runs in the background, `--name` assigns a readable name, and `-p HOST_PORT:CONTAINER_PORT` publishes a port. Here, host port 8000 maps to container port 8000. `EXPOSE` alone does not publish it.

The application still listens on container port 8000 if you choose a different host port:

```bash
docker run -d --name fastapi-app2 -p 9090:8000 fastapi-employee:1.0
```

Then open <http://localhost:9090/docs>.

```mermaid
flowchart LR
    A[Dockerfile and app files] -->|docker build| B[fastapi-employee:1.0 image]
    B -->|docker run| C[fastapi-app container]
    C --> D[Uvicorn on 0.0.0.0:8000]
    D -->|publish host port| E[Browser at localhost:8000]
```

## 5. Test the API

Open the URLs in a browser or use `curl`:

```bash
curl http://localhost:8000/
curl http://localhost:8000/employees
curl http://localhost:8000/employees/101
curl http://localhost:8000/health
```

An unknown employee ID returns HTTP `404` and `{"detail":"Employee not found"}`. Visit <http://localhost:8000/docs> for interactive Swagger UI.

## 6. Inspect logs and the container

```bash
docker logs fastapi-app
docker logs -f fastapi-app
```

The second command follows logs until `Ctrl+C`. Enter the running container with:

```bash
docker exec -it fastapi-app sh
```

Try `pwd`, `ls`, `python --version`, and `pip list`, then type `exit`. A slim image reliably provides `sh`; use `bash` only if it is installed. Exiting the shell does not stop the main application container: `docker exec` starts an additional process while Uvicorn remains the main process.

### `docker run` versus `docker exec`

| Feature | `docker run` | `docker exec` |
|---|---|---|
| Creates a new container | Yes | No |
| Uses | Image name | Existing container name or ID |
| Requires a running container | No | Yes |
| Starts the image's configured main process | Yes | No; starts an additional process |
| Port/volume mapping | Can configure at creation | Does not configure these |
| Typical use | Create and run an application container | Debug or run a command in a running container |

Container IDs and names refer to the same container. Either can be used:

| Operation | By ID | By name |
|---|---|---|
| Stop | `docker stop <id>` | `docker stop fastapi-app` |
| Start | `docker start <id>` | `docker start fastapi-app` |
| Restart | `docker restart <id>` | `docker restart fastapi-app` |
| Logs | `docker logs <id>` | `docker logs fastapi-app` |
| Inspect | `docker inspect <id>` | `docker inspect fastapi-app` |
| Remove | `docker rm <id>` | `docker rm fastapi-app` |

## 7. Clean up

Stop and remove the container when finished:

```bash
docker stop fastapi-app
docker rm fastapi-app
```

If you also ran the `fastapi-app2` example, stop and remove that container too. Remove the image only when you no longer need it: `docker image rm fastapi-employee:1.0`.