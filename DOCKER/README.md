# Docker and Docker Compose Labs

Build confidence with Docker by completing each folder in order. Every lab folder is self-contained and has its own README, commands, expected results, and example configuration.

## Learning path

| Folder | Exercise |
|---|---|
| [`fastapi-docker`](fastapi-docker/README.md) | Build and run a FastAPI employee API with `docker build` and `docker run`. |
| [`compose-nginx`](compose-nginx/README.md) | Run one Nginx service with Compose. |
| [`compose-multiple`](compose-multiple/README.md) | Run two Nginx services with separate host ports. |
| [`compose-mysql-env`](compose-mysql-env/README.md) | Configure MySQL with environment variables. |
| [`compose-volumes`](compose-volumes/README.md) | Keep MySQL data in a named volume. |
| [`compose-networking`](compose-networking/README.md) | Discover and reach services over a Compose network. |
| [`compose-mysql-phpmyadmin`](compose-mysql-phpmyadmin/README.md) | Connect phpMyAdmin to MySQL. |
| [`fastapi-compose`](fastapi-compose/README.md) | Build a custom FastAPI image from a Compose file. |

## The three Docker terms

| Docker | Dockerfile | Docker Compose |
|---|---|---|
| Containerization platform; the CLI manages images and containers. | Text file with instructions for building a custom image. | Tool and YAML configuration for defining and running one or more services. |
| Example: `docker run` | Example: `docker build` | Example: `docker compose up` |

**Remember:** A Dockerfile tells Docker how to build an image. Compose tells Docker how to run and connect services.

## Compose prerequisites

Docker Compose is normally included with Docker Desktop. Verify both commands:

```bash
docker --version
docker compose version
```

The modern command used in these labs is `docker compose`. You may also see the older standalone command `docker-compose`; it is not used here.

## Why use Compose?

A full-stack application might have a React frontend, FastAPI backend, MySQL database, and Redis cache. Without Compose, you would issue separate commands to create each container, configure their networking, manage persistent storage, and pass environment variables. Compose keeps the application's service definitions together.

Compose can define and manage:

| Resource | What Compose does |
|---|---|
| Containers | Create and start one or more services. |
| Images | Pull published images or build custom images from Dockerfiles. |
| Networks | Let services communicate by service name. |
| Volumes | Store persistent data independently of containers. |
| Environment variables | Configure services, including database initialization. |
| Dependencies | Set service startup order and, with health conditions, readiness behavior. |
| Ports | Publish container ports on the host. |
| Health checks | Check whether a service is ready or healthy. |

Compose is useful for single-container examples too: its YAML file documents how the service should run and can grow as the application gains dependencies.

## YAML essentials

Compose configuration uses YAML (YAML Ain't Markup Language), a human-readable configuration format. The same data could be expressed as JSON:

```json
{
  "employee": {
    "name": "Rahul",
    "salary": 50000,
    "skills": ["Python", "Java"]
  }
}
```

Equivalent YAML:

```yaml
employee:
  name: Rahul
  salary: 50000
  skills:
    - Python
    - Java
```

Indentation defines nesting; use spaces, never tabs. A colon separates a key from its value, a hyphen starts a list item, and child properties must be indented consistently.

## How Compose starts an application

When you run `docker compose up -d`, Compose reads `compose.yaml`, resolves configuration and images, builds services that declare `build`, creates the application's network and configured volumes, creates containers, and starts them. `-d` means detached mode. The service key is its logical Compose name; `container_name`, when supplied, sets a custom container name.

```mermaid
flowchart TD
    A[compose.yaml] --> B[Resolve services, images, and configuration]
    B --> C[Build or pull images]
    C --> D[Create network and volumes]
    D --> E[Create and start service containers]
    E --> F[Inspect with docker compose ps and logs]
```

## Common Compose commands

Run commands from the directory containing `compose.yaml`:

```bash
docker compose up -d
docker compose ps
docker compose logs -f
docker compose down
```

`down` stops and removes the project's containers and default network. Named volumes are kept unless you explicitly add `-v`. Each lab README explains its own ports, data lifecycle, and cleanup.