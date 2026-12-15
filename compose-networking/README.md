# Lab 6: Connect Containers with Docker Compose Networking

Compose creates a default network for an application. Services on that network can discover one another by service name, so a client can reach `container2` without looking up its changing container IP address.

## Project files

```text
compose-networking/
|-- compose.yaml
`-- README.md
```

## 1. Start two test containers

The provided `compose.yaml` defines two Alpine services. A small sleep loop keeps each container alive so you can enter it and test the network. It serves the same purpose as `command: ["sleep", "infinity"]` while working across more Alpine/BusyBox versions.

```yaml
services:
  container1:
    image: alpine
    command: ["sh", "-c", "while true; do sleep 3600; done"]
  container2:
    image: alpine
    command: ["sh", "-c", "while true; do sleep 3600; done"]
```

Start the services and inspect them:

```bash
docker compose up -d
docker compose ps
docker network ls
```

The automatically created network is normally named after the project directory, for example `compose-networking_default`.

## 2. Test service-name discovery

Open a shell in `container1`:

```bash
docker compose exec container1 sh
```

Inside the shell, ping the other service by its Compose service name:

```sh
ping -c 4 container2
```

Alpine's BusyBox tools include `ping`. Successful replies demonstrate both name resolution and network reachability. Leave the shell with `exit`.

```mermaid
flowchart LR
    A[container1] -->|DNS name: container2| N[Compose network]
    N --> B[container2]
```

## 3. Use a custom network (optional variation)

To replace the default network with a named bridge network, update `compose.yaml` to:

```yaml
services:
  container1:
    image: alpine
    command: ["sh", "-c", "while true; do sleep 3600; done"]
    networks:
      - training-network
  container2:
    image: alpine
    command: ["sh", "-c", "while true; do sleep 3600; done"]
    networks:
      - training-network

networks:
  training-network:
    driver: bridge
```

Recreate the application and inspect the network:

```bash
docker compose down
docker compose up -d
docker network ls
```

The named network will normally appear with the project prefix, such as `compose-networking_training-network`. Repeat the ping from `container1`; the service name remains `container2`.

## 4. Clean up

```bash
docker compose down
```

This removes the containers and the Compose-managed network. There are no persistent volumes in this exercise.