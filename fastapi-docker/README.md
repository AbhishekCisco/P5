# Lab 1: Dockerize a FastAPI Employee API

Build a small FastAPI service, package it into a Docker image, run it as a container, and inspect its endpoints and processes. The application stores three sample employees in memory; it does not use a database.

## Project files

```text
fastapi-docker/
├── .dockerignore
├── Dockerfile
├── main.py
├── README.md
└── requirements.txt
```

## Prerequisites

- Docker Engine or Docker Desktop, with its daemon running.
- A terminal opened in this directory.

Check Docker is available:

```bash
docker --version
```

## 1. Explore the application

`main.py` creates a FastAPI application and defines an in-memory list:

| ID | Name | Salary |
|---:|---|---:|
| 101 | Rahul | 50000 |
| 102 | Amit | 60000 |
| 103 | Priya | 75000 |

The API has four routes:

| Method | URL | Result |
|---|---|---|
| `GET` | `/` | A message confirming the service is running in Docker. |
| `GET` | `/employees` | All sample employees. |
| `GET` | `/employees/101` | The employee with ID 101. |
| `GET` | `/health` | `{"status":"healthy"}` when the process responds. |

An unknown employee ID returns HTTP `404` and `{"detail":"Employee not found"}`. FastAPI also provides interactive API documentation at `/docs`.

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

| Instruction | What it does |
|---|---|
| `FROM python:3.12-slim` | Starts from the official Python 3.12 slim image. Python is already installed. `slim` is a smaller Debian-based variant with fewer OS packages than `python:3.12`. `python:3.12-alpine` is another lightweight option; `ubuntu:24.04` would require Python to be installed separately. Docker pulls the base image if it is not already local. |
| `WORKDIR /app` | Sets the working directory inside the image and container. Docker creates `/app` if needed; subsequent relative `COPY`, `RUN`, and `CMD` paths use it. It is not a directory on the host computer. |
| `COPY requirements.txt .` | Copies the dependency file from the build context into the current image directory, `/app`. Syntax is `COPY source destination`. |
| `RUN pip install --no-cache-dir -r requirements.txt` | Executes during image building and installs the packages listed in `requirements.txt` into the image's Python environment. `--no-cache-dir` avoids retaining pip's download cache in the image; it does not disable Docker layer caching. |
| `COPY . .` | Copies the remaining build-context files into `/app`. `.dockerignore` excludes files that should not be sent in the build context. |
| `EXPOSE 8000` | Documents that the application listens on container port 8000. It does not publish that port on the host. Port publishing is configured with `docker run -p`. |
| `CMD [...]` | Provides the default process when a container starts. This exec-form command runs `uvicorn main:app --host 0.0.0.0 --port 8000`. |

The two `COPY` steps are intentional. Dependencies are copied and installed before application code. If only `main.py` changes, Docker can reuse the dependency-installation layer and rebuild faster, provided the earlier layers have not changed.

### `RUN` versus `CMD`

| Feature | `RUN` | `CMD` |
|---|---|---|
| When it executes | While building the image (`docker build`) | When starting a container (`docker run` or `docker start`) |
| Main purpose | Install packages or configure the image | Start the application process |
| Adds a filesystem layer | Yes | No |
| How many | Can have multiple instructions | Only the final `CMD` is effective |

For example, `RUN pip install fastapi` prepares the image; `CMD ["uvicorn", ...]` starts the service.

### Why bind to `0.0.0.0`?

`127.0.0.1` accepts connections only on the container's loopback interface. `0.0.0.0` makes Uvicorn listen on all container IPv4 interfaces, allowing Docker's published port to reach the application.

In `main:app`, `main` is the Python module in `main.py`, and `app` is the FastAPI object created by `app = FastAPI()`.

| `CMD` argument | Meaning |
|---|---|
| `uvicorn` | The ASGI server used to run FastAPI. |
| `main:app` | Import the `main` module and use its `app` object. |
| `--host` | Select the network address Uvicorn listens on. |
| `0.0.0.0` | Listen on all container IPv4 interfaces. |
| `--port` | Select the listening port. |
| `8000` | The port Uvicorn listens on inside the container. |

## 3. Build the image

Run this from the `fastapi-docker` directory. The final `.` means the current directory is the Docker build context:

```bash
docker build -t fastapi-employee:1.0 .
```

The image name is `fastapi-employee` and its tag is `1.0`. The build reads the `Dockerfile`, copies the project files, and installs `fastapi` and `uvicorn` from `requirements.txt`.

## 4. Run the container

```bash
docker run -d \
  --name fastapi-app \
  -p 8000:8000 \
  fastapi-employee:1.0
```

`-d` runs in the background, `--name` assigns a readable container name, and `-p HOST_PORT:CONTAINER_PORT` publishes a port. Here host port 8000 maps to container port 8000. `EXPOSE` alone does not publish it.

The application still listens on port 8000 inside the container if a different host port is selected:

```bash
docker run -d --name fastapi-app-9090 -p 9090:8000 fastapi-employee:1.0
```

In that case, open `http://localhost:9090/docs`.

```mermaid
flowchart LR
    A[Dockerfile and project files] -->|docker build| B[fastapi-employee:1.0 image]
    B -->|docker run| C[Container: fastapi-app]
    C -->|Uvicorn listens on 0.0.0.0:8000| D[Container port 8000]
    D -->|host port mapping| E[Browser: localhost:8000]
```

## 5. Test the API

Open these URLs in a browser, or send GET requests with `curl`:

```bash
curl http://localhost:8000/
curl http://localhost:8000/employees
curl http://localhost:8000/employees/101
curl http://localhost:8000/health
```

Expected examples:

```json
{"message":"FastAPI running inside Docker"}
```

```json
{"id":101,"name":"Rahul","salary":50000}
```

Interactive API documentation: <http://localhost:8000/docs>

## 6. Inspect logs and the running container

Show recent logs:

```bash
docker logs fastapi-app
```

Follow the log stream until you press `Ctrl+C`:

```bash
docker logs -f fastapi-app
```

Open an interactive shell inside the running container:

```bash
docker exec -it fastapi-app bash
```

Inside, try:

```bash
pwd
ls
python --version
pip list
exit
```

Exiting this shell does not stop the application container: the shell is an additional process, while Uvicorn remains the main process.

### `docker run` versus `docker exec`

| Feature | `docker run` | `docker exec` |
|---|---|---|
| Creates a new container | Yes | No |
| Uses | An image name | An existing container name or ID |
| Requires a running container | No | Yes |
| Starts the image's configured main process | Yes | No; it starts an additional process |
| Port and volume mapping | Can configure these at creation | Does not configure these |
| Common purpose | Create and deploy a container | Debug or run a command in a running container |

### Container name and ID

Docker assigns each container an ID; `--name fastapi-app` also gives it a human-readable name. Either can identify the same container:

| Operation | By ID | By name |
|---|---|---|
| Stop | `docker stop <container-id>` | `docker stop fastapi-app` |
| Start | `docker start <container-id>` | `docker start fastapi-app` |
| Restart | `docker restart <container-id>` | `docker restart fastapi-app` |
| View logs | `docker logs <container-id>` | `docker logs fastapi-app` |
| Inspect | `docker inspect <container-id>` | `docker inspect fastapi-app` |
| Remove | `docker rm <container-id>` | `docker rm fastapi-app` |

Get the ID with `docker ps` while the container is running, or `docker ps -a` to include stopped containers.

## 7. Clean up

Stop and remove the container when finished:

```bash
docker stop fastapi-app
docker rm fastapi-app
```

The image remains available. Remove it separately if desired:

```bash
docker rmi fastapi-employee:1.0
```

## Troubleshooting

- **Port 8000 is already in use:** Publish another host port, for example `-p 9090:8000`, then visit `http://localhost:9090`.
- **The container exits immediately:** Check `docker logs fastapi-app`. A startup error or an invalid `main:app` target is commonly visible there.
- **The API is not reachable:** Confirm the container is running with `docker ps`, that Uvicorn binds to `0.0.0.0`, and that the host-to-container port mapping is correct.
- **Changes do not appear:** Rebuild the image and recreate the container. `docker build -t fastapi-employee:1.0 .` followed by stopping/removing the old container and running it again uses the new image.

## What you learned

- A Dockerfile describes how to build an image; a container is a running instance of an image.
- `RUN` prepares image layers, while `CMD` selects the default startup process.
- `EXPOSE` documents a container port; `-p` publishes it on the host.
- A containerized web server should bind to `0.0.0.0` to receive traffic through published ports.
- `.dockerignore` keeps virtual environments, caches, Git metadata, and local environment files out of the build context.