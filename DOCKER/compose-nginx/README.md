# Lab 2: Run One Nginx Container with Compose

Use Docker Compose to run a single Nginx web server. This small example introduces the Compose YAML structure, service names, container names, and host-to-container port mapping.

## Project files

```text
compose-nginx/
|-- compose.yaml
`-- README.md
```

## Prerequisites

- Docker Engine or Docker Desktop is installed and running.
- Docker Compose v2 is available: `docker compose version`.

## 1. Read `compose.yaml`

```yaml
services:
  web:
    image: nginx:alpine
    container_name: nginx-demo
    ports:
      - "8080:80"
```

| Setting | Meaning |
|---|---|
| `services` | Starts the list of application services (containers). |
| `web` | Logical Compose service name. Other services can address it by this name. |
| `image: nginx:alpine` | Uses the Nginx Alpine image; Docker pulls it if it is not local. |
| `container_name: nginx-demo` | Assigns a custom Docker container name. This is separate from the service name `web`. |
| `ports` | Publishes a container port on the host. |
| `"8080:80"` | Maps host port 8080 to container port 80. The quotes make the port mapping an explicit YAML string. |

Nginx listens on port 80 inside its container. The host browser connects to port 8080. Containers have isolated network environments, so their internal port 80 can be shared by other containers as long as host ports do not conflict.

## 2. Start the service

Run the following command from this folder:

```bash
docker compose up -d
```

`-d` means detached mode: Compose starts the service in the background and returns control of the terminal. The first run downloads `nginx:alpine` if needed.

To watch startup logs in the foreground instead, run `docker compose up` without `-d`. Pressing `Ctrl+C` stops the foreground application; start it in the background with `docker compose up -d` when you want to continue using the terminal.

```mermaid
flowchart LR
    A[Browser localhost:8080] -->|host port 8080| B[Docker port mapping]
    B -->|container port 80| C[Nginx service web]
```

## 3. Verify it

Check the Compose service and container:

```bash
docker compose ps
docker ps
```

Open <http://localhost:8080/>. The Nginx welcome page should appear. You can also check from a terminal:

```bash
curl http://localhost:8080/
```

View service logs with `docker compose logs -f web`; press `Ctrl+C` to stop following logs. This does not stop the container.

## 4. Stop and remove the lab

```bash
docker compose down
```

This stops and removes the Compose container and its default network.

## Equivalent Docker command

Compose performs the equivalent of:

```bash
docker run -d \
  --name nginx-demo \
  -p 8080:80 \
  nginx:alpine
```

Use Compose as the configuration grows: it keeps the image, container name, and port mapping together in a versionable YAML file.