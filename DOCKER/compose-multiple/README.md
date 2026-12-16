# Lab 3: Run Multiple Web Servers with Compose

Run two Nginx services from one Compose file. Both Nginx processes listen on port 80 inside their own isolated containers; distinct host ports let a browser reach each one.

## Project files

```text
compose-multiple/
|-- compose.yaml
`-- README.md
```

## 1. Read the service configuration

```yaml
services:
  web1:
    image: nginx:alpine
    container_name: nginx-server1
    ports:
      - "8081:80"
  web2:
    image: nginx:alpine
    container_name: nginx-server2
    ports:
      - "8082:80"
```

`web1` and `web2` are Compose service names; `nginx-server1` and `nginx-server2` are the actual container names. Both use `nginx:alpine`. Their internal port is 80, but the host-side mappings differ:

| Service | Container name | URL |
|---|---|---|
| `web1` | `nginx-server1` | <http://localhost:8081/> |
| `web2` | `nginx-server2` | <http://localhost:8082/> |

The host cannot bind the same host port to two services at once, but each container has its own network namespace and can independently listen on port 80.

## 2. Start both services

From this directory, run:

```bash
docker compose up -d
docker compose ps
```

Open both URLs. Each should return the Nginx welcome page. The pages look the same because both services run the same image; the distinct ports confirm that each service is independently reachable.

```mermaid
flowchart LR
    A[localhost:8081] --> B[web1:80]
    C[localhost:8082] --> D[web2:80]
```

## 3. Manage one service at a time

Stop and start only `web1`:

```bash
docker compose stop web1
docker compose start web1
```

Restart only `web2`:

```bash
docker compose restart web2
```

Check state with `docker compose ps`. The service argument is the Compose service key, not its `container_name`.

## 4. Remove the application

```bash
docker compose down
```

This stops and removes both containers and the project's default network.