# Employee Management: Containers to Kubernetes

A local-only learning project that turns the supplied architecture into a working employee directory. It contains a React interface, two small FastAPI services, and MySQL. Docker Compose is the quickest way to run the full application; the Kubernetes manifests are an optional next step for practicing locally with Minikube.

Nothing in this project deploys to AWS, pushes images to a registry, or publishes the database port to your computer. All services and sample credentials are for local learning only.

## Start here

### Requirements

- Docker Engine with the Docker Compose plugin
- A browser

For the optional Kubernetes exercises, also install `kubectl` and Minikube. Node.js/npm is only needed if you want to run the React development server instead of its container.

### Run the complete application

From this directory:

```bash
docker compose up --build
```

Open <http://localhost:3000>. The first build downloads base images and packages, so it can take a few minutes. To run in the background, add `-d`:

```bash
docker compose up --build -d
```

The API is also available directly at <http://localhost:8000/api>, and the employee service's interactive API documentation is at <http://localhost:8080/employees/docs>. MySQL is deliberately not published on a host port.

To work on the React source with hot reload, first start the Compose services, then in another terminal run:

```bash
cd frontend
npm ci
npm run dev
```

Open the localhost URL printed by Vite (normally <http://localhost:5173>). Vite forwards `/api` and `/employees` to the local Compose API ports. Stop it with `Ctrl+C`.

Stop the containers with `Ctrl+C` (foreground mode) or:

```bash
docker compose down
```

Employee records live in the named Docker volume `employee-mysql-data`, so they survive a normal stop. To delete the database and all its records, run `docker compose down -v`.

## What is in this project?

```text
employee-management-k8s/
|-- api-service/          General information and API health endpoints
|-- employee-service/     Employee CRUD API and MySQL integration
|-- frontend/             React app, built and served by Nginx
|-- k8s/                  Namespace, config, database, services, and Ingress
|-- compose.yaml          Local multi-container application
|-- .env.example          Optional local Compose settings
`-- README.md             This guide
```

### Components and why they exist

| Component | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React + Vite | Form and table for adding, viewing, editing, and deleting employees |
| General API | FastAPI | Application information at `/api` and a health endpoint |
| Employee service | FastAPI + SQLAlchemy | Validates employee data and performs CRUD operations |
| Database | MySQL 8.4 | Persists employee records between container restarts |
| Local web server | Nginx | Serves the built React files and forwards API paths to the correct service |
| Local container runner | Docker Compose | Starts services in dependency order on a private container network |
| Optional orchestrator | Kubernetes / Minikube | Demonstrates Deployments, Services, StatefulSets, ConfigMaps, Secrets, PVCs, and Ingress |

The general API and employee API are separate so the project demonstrates service boundaries. The frontend does not connect to MySQL; it sends HTTP requests to the employee service, which owns database access.

## Architecture

### Docker Compose (recommended first run)

```mermaid
flowchart LR
    Browser[Browser] -->|http://localhost:3000| Web[Nginx + React]
    Web -->|/api/*| General[General FastAPI :8000]
    Web -->|/employees/*| Employee[Employee FastAPI :8080]
    General -. health and app info .-> Browser
    Employee -->|SQL| DB[(MySQL 8.4)]
    DB --- Volume[(Named data volume)]
```

### What happens when you add an employee?

```mermaid
sequenceDiagram
    actor User
    participant UI as React in browser
    participant N as Nginx
    participant E as Employee FastAPI
    participant D as MySQL
    User->>UI: Submit employee form
    UI->>N: POST /employees (JSON)
    N->>E: Forward request over private network
    E->>E: Validate request with Pydantic
    E->>D: INSERT employee row
    D-->>E: New row and generated id
    E-->>N: 201 Created (JSON)
    N-->>UI: Response
    UI->>N: GET /employees to refresh list
    N->>E: Forward request
    E->>D: SELECT employee rows
    D-->>E: Employee records
    E-->>UI: JSON list
```

### Kubernetes request routing

When using the optional Kubernetes setup, the browser's request reaches the Ingress controller instead of the frontend's Nginx proxy. Ingress chooses the most specific matching path and forwards the original path to a Kubernetes Service. No rewrite is needed because the FastAPI route prefixes already match.

```mermaid
flowchart LR
    Browser[Browser] --> Ingress[Ingress controller]
    Ingress -->|/api| ApiService[api-service]
    Ingress -->|/employees| EmpService[employee-service]
    Ingress -->|otherwise /| FrontService[frontend-service]
    ApiService --> ApiPods[General API Pods]
    EmpService --> EmpPods[Employee Pods]
    FrontService --> FrontPods[React + Nginx Pods]
    EmpPods -->|mysql-service:3306| MySQL[MySQL StatefulSet]
    MySQL --> PVC[(PersistentVolumeClaim)]
```

## HTTP endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | React application |
| `GET` | `/api` | General application/service information |
| `GET` | `/api/health` | General API health |
| `GET` | `/employees/health` | Employee service and database health |
| `GET` | `/employees/live` | Employee process liveness, independent of MySQL |
| `POST` | `/employees` | Create an employee |
| `GET` | `/employees` | List employees |
| `GET` | `/employees/{id}` | Read one employee |
| `PUT` | `/employees/{id}` | Replace an employee's editable fields |
| `DELETE` | `/employees/{id}` | Delete an employee |
| `GET` | `/employees/docs` | Employee API Swagger UI |

Employee request JSON:

```json
{
  "name": "Jordan Lee",
  "email": "jordan@example.test",
  "department": "Engineering",
  "salary": 75000.00
}
```

## Try the API

With Compose running, create a record:

```bash
curl -i http://localhost:3000/employees \
  -H 'Content-Type: application/json' \
  -d '{"name":"Jordan Lee","email":"jordan@example.test","department":"Engineering","salary":75000}'
```

Use the returned `id` in these examples:

```bash
curl http://localhost:3000/employees
curl http://localhost:3000/employees/1
curl -i -X PUT http://localhost:3000/employees/1 \
  -H 'Content-Type: application/json' \
  -d '{"name":"Jordan Lee","email":"jordan@example.test","department":"Platform","salary":82000}'
curl -i -X DELETE http://localhost:3000/employees/1
curl http://localhost:3000/api
curl http://localhost:3000/api/health
```

The browser UI offers the same CRUD operations. The form requires a valid email address and a positive salary.

## Learn the local container setup

### How Compose connects the services

`compose.yaml` creates a private network. Each service can resolve the others by its Compose service name, such as `employee-service` and `mysql`. The browser only needs the frontend's published port, which is bound to the local loopback interface. Nginx proxies `/api` and `/employees` internally, so the browser uses one origin and no CORS setup is needed.

The employee service waits for MySQL's health check before it starts. MySQL stores data in a named volume. The DB port `3306` is not bound to the host, which avoids exposing it beyond the Compose network.

### Optional local environment settings

Defaults are safe for this local exercise. To customize them, copy the example and edit the values:

```bash
cp .env.example .env
```

`.env` is ignored by Git. These credentials are not production secrets; never reuse them outside this local exercise.

### Useful Compose commands

```bash
docker compose ps                         # Service status
docker compose logs -f                    # Follow all logs
docker compose logs -f employee-service   # Follow one service
docker compose restart employee-service  # Restart one service
docker compose down                      # Stop and remove containers/network
docker compose down -v                    # Also erase the database volume
```

## Optional: run it on local Minikube

This section is an extension after the Compose version works. It uses only your local machine and Minikube; it does not use AWS or a remote image registry. Commands below assume Docker is the Minikube driver and run from this project directory.

### 1. Start Minikube and enable Ingress

```bash
minikube start --driver=docker
minikube addons enable ingress
kubectl wait --namespace ingress-nginx \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/component=controller \
  --timeout=180s
```

### 2. Build images and make them available to Minikube

```bash
docker build -t general-api:local ./api-service
docker build -t employee-service:local ./employee-service
docker build -t employee-frontend:local ./frontend

minikube image load general-api:local
minikube image load employee-service:local
minikube image load employee-frontend:local
```

The Kubernetes manifests use these local image names and `imagePullPolicy: IfNotPresent`; no registry login or push is needed.

### 3. Apply the manifests

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/mysql.yaml
kubectl -n employee-system rollout status statefulset/mysql --timeout=300s
kubectl apply -f k8s/api.yaml
kubectl apply -f k8s/employee.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/ingress.yaml
kubectl -n employee-system get pods,services,pvc,ingress
```

The sample Secret is deliberately a learning-only manifest. Kubernetes Secrets are base64-encoded in the API by default, not encrypted just because the resource is called a Secret. Do not put real credentials in this file or use this configuration for a public/production cluster.

### 4. Open the Kubernetes version locally

In a separate terminal, keep this port-forward running:

```bash
kubectl -n ingress-nginx port-forward --address 127.0.0.1 \
  service/ingress-nginx-controller 8080:80
```

Then browse to <http://localhost:8080>. Test the APIs with `curl http://localhost:8080/api` and `curl http://localhost:8080/employees`. Stop the forwarding process with `Ctrl+C`.

### Kubernetes concepts shown here

| Resource | What it does here |
| --- | --- |
| Namespace | Groups the app's Kubernetes resources under `employee-system` |
| ConfigMap | Supplies non-secret database host/port/name settings |
| Secret | Supplies local database passwords to MySQL and the employee service |
| Deployment | Keeps the stateless API and frontend Pods running |
| Service | Gives Pods a stable in-cluster DNS name and load-balances requests |
| StatefulSet | Runs MySQL with a stable identity and persistent storage |
| PVC | Requests storage that outlives a MySQL Pod restart |
| Readiness/startup probe | Prevents traffic reaching an app before it is ready |
| Ingress | Routes HTTP paths to the frontend or matching API Service |

`DB_HOST=mysql-service` is a Kubernetes Service DNS name, not a hard-coded Pod IP. Pod addresses can change; Service discovery remains stable.

The employee readiness probe checks its database connection, while its liveness probe checks only that the API process responds. This distinction keeps a temporary database outage from triggering unnecessary API restarts.

## Configuration and security notes

- The Compose defaults and `k8s/secret.yaml` contain disposable training credentials. Change them for your own local use; they are not appropriate for production.
- The database is not exposed outside Docker Compose or the Kubernetes cluster.
- No cloud resources, public ingress, registry credentials, or image pushes are configured here.
- The Kubernetes YAML is for a local Minikube learning exercise, not a production deployment. Production databases, secret management, ingress/TLS, backups, resource sizing, and network policies require additional design.

## Troubleshooting

**The frontend loads but employee requests fail:** Check `docker compose ps` and `docker compose logs employee-service mysql`. The employee API starts after MySQL reports healthy. Give the first MySQL startup a little time.

**A port is already in use:** Stop the conflicting local service, or change the host-side port before the colon in `compose.yaml` (for example `3001:3000`).

**You changed the database password after the volume was initialized:** MySQL only applies its initialization variables to an empty data directory. For this disposable exercise, `docker compose down -v` removes the old database so it can initialize again. This permanently deletes its rows.

**A Kubernetes Pod is not ready:** Run `kubectl -n employee-system get pods`, then inspect it with `kubectl -n employee-system describe pod <pod-name>` and `kubectl -n employee-system logs <pod-name>`. Check the MySQL PVC with `kubectl -n employee-system get pvc`.

**You rebuilt a Kubernetes image but still see the old version:** Rebuild with the same `:local` tag, load it into Minikube again, then restart the deployment, for example `kubectl -n employee-system rollout restart deployment/employee-deployment`.

## Clean up Minikube

Remove the application resources and their PVC:

```bash
kubectl delete namespace employee-system
```

Stop Minikube when you are finished:

```bash
minikube stop
```

The Compose database volume is separate from Minikube storage. Remove it only when you want to erase local Compose data: `docker compose down -v`.