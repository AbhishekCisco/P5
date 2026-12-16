# Lab 3: Services, Namespaces, Configuration, and Storage

Explore Kubernetes networking, namespaces, ConfigMaps, Secrets, and persistent storage, then run a single-instance MySQL database on Minikube. Run commands from this directory, in order.

## Prerequisites

Complete [Lab 1](../minikube-docker/README.md) and start Minikube. Confirm the context and storage provisioner:

```bash
kubectl config current-context
kubectl get nodes
kubectl get storageclass
kubectl get namespaces
kubectl get services -A
```

The context should be `minikube`, the node should be `Ready`, and a default StorageClass should be available. The exercises create the `services-lab` namespace and the separate example namespaces `services-lab-dev`, `services-lab-test`, and `services-lab-prod`. Make sure none already exist before starting; do not use or delete namespaces belonging to another workload. Images may take a few minutes to download.

```bash
kubectl create namespace services-lab
```

All manifest commands below explicitly use `-n services-lab`, so your current namespace is not changed.

## 1. Services

A Service provides a stable network endpoint for a group of Pods. Pod IPs can change when Pods are replaced; a Service uses a label selector to find matching Pods and route traffic to them.

| Type | Purpose |
|---|---|
| ClusterIP | Access within the cluster. |
| NodePort | Access through a port on cluster nodes. |
| LoadBalancer | Access using an external load balancer when supported by the environment. |
| ExternalName | Map a Service name to an external DNS name. |

Create the Nginx backend. Both Services below select its `app: nginx` Pods.

```bash
kubectl -n services-lab apply -f nginx.yaml
kubectl -n services-lab rollout status deployment/nginx-deployment --timeout=180s
kubectl -n services-lab get pods -l app=nginx -o wide
```

### Hands-on 5: ClusterIP

Apply [service.yaml](service.yaml) and verify that endpoints are populated:

```bash
kubectl -n services-lab apply -f service.yaml
kubectl -n services-lab get services
kubectl -n services-lab get endpointslices -l kubernetes.io/service-name=nginx-service
kubectl -n services-lab port-forward service/nginx-service 8080:80
```

Open <http://localhost:8080/> on the machine running `kubectl`; the Nginx welcome page should appear. Keep port forwarding running while you browse and press `Ctrl+C` to stop it. If 8080 is occupied, use `8081:80` and open port 8081 instead.

### Hands-on 6: NodePort

[nodeport.yaml](nodeport.yaml) requests node port `30080`. NodePorts are cluster-wide, not namespace-specific. If another Service already uses it, change `nodePort` in the file to an available port within the cluster's configured range before applying it.

```bash
kubectl -n services-lab apply -f nodeport.yaml
kubectl -n services-lab get svc
minikube service nginx-nodeport -n services-lab --url
```

Open the displayed URL. On macOS with the Docker driver, keep the terminal running if Minikube establishes a tunnel.

| Field | Meaning |
|---|---|
| `port` | Port exposed by the Service. |
| `targetPort` | Application port in the selected Pods. |
| `nodePort` | Port exposed on cluster nodes for a NodePort Service. |

The default NodePort range is 30000-32767; a cluster administrator can configure a different range.

## 2. Namespaces

Namespaces provide logical separation of resources, for example development, test, and production environments. They do not automatically provide complete network or security isolation. This lab uses prefixed names to avoid interfering with existing `dev`, `test`, or `prod` namespaces.

```bash
kubectl create namespace services-lab-dev
kubectl create namespace services-lab-test
kubectl create namespace services-lab-prod
kubectl get namespaces
kubectl create deployment employee-app --image=nginx -n services-lab-dev
kubectl -n services-lab-dev rollout status deployment/employee-app --timeout=180s
kubectl get pods -n services-lab-dev
kubectl get pods -A
```

## 3. ConfigMaps

A ConfigMap stores non-sensitive configuration separately from the container image. [configmap.yaml](configmap.yaml) contains an application name, environment, database hostname, and database name. [config-pod.yaml](config-pod.yaml) imports them as environment variables.

```bash
kubectl -n services-lab apply -f configmap.yaml
kubectl -n services-lab apply -f config-pod.yaml
kubectl -n services-lab wait --for=condition=Ready pod/config-pod --timeout=180s
kubectl -n services-lab exec config-pod -- printenv APP_NAME
```

Expected output: `Employee Management`. A Python application can read these variables as follows:

```python
import os

app_name = os.getenv("APP_NAME")
db_host = os.getenv("DB_HOST")

print(app_name)
print(db_host)
```

## 4. Secrets

A Secret stores sensitive values such as passwords, tokens, and API keys. The included [secret.yaml](secret.yaml) and [secret-pod.yaml](secret-pod.yaml) demonstrate importing a Secret as environment variables.

```bash
kubectl -n services-lab apply -f secret.yaml
kubectl -n services-lab apply -f secret-pod.yaml
kubectl -n services-lab wait --for=condition=Ready pod/secret-pod --timeout=180s
kubectl -n services-lab exec secret-pod -- printenv DB_USERNAME
```

The expected username is `employee_user`. ConfigMaps are for non-sensitive values such as application names and hostnames; Secrets are for sensitive values such as database passwords and API keys.

**Security:** The committed credentials are only for local learning. Never commit real passwords. Kubernetes Secrets are not automatically encrypted at rest by default, and base64 encoding is not encryption. In production, configure encryption at rest, RBAC, and appropriate secret management.

## 5. Storage and Hands-on 7: PVC

A container's writable layer can be lost when the container is replaced. A volume mounts storage inside a Pod; a PersistentVolume (PV) is cluster storage, and a PersistentVolumeClaim (PVC) is a request for storage. A StorageClass defines how storage can be dynamically provisioned.

Apply [pvc.yaml](pvc.yaml):

```bash
kubectl -n services-lab apply -f pvc.yaml
kubectl -n services-lab get pvc
kubectl get pv
```

With Minikube's default storage provisioner enabled, the 2 GiB claim should normally bind to a dynamically created PV. `ReadWriteOnce` permits read-write mounting by a single node, not necessarily a single Pod. If the PVC remains pending, check `kubectl -n services-lab describe pvc mysql-pvc` and the default StorageClass.

## 6. Hands-on 8: MySQL and persistence

[mysql.yaml](mysql.yaml) creates a single MySQL 8.4 Deployment and an internal `mysql-service`. Apply the Secret and PVC above first. The Deployment uses `Recreate` so the old Pod is terminated before a replacement is created during an update. The database and user are initialized only when the data directory is empty; changing environment variables later does not reinitialize an existing database.

```bash
kubectl -n services-lab apply -f mysql.yaml
kubectl -n services-lab rollout status deployment/mysql-deployment --timeout=300s
kubectl -n services-lab get pods,svc,pvc
kubectl -n services-lab logs deployment/mysql-deployment
```

Wait for the logs to show MySQL is ready for connections. A Pod can be running before MySQL has finished initializing. Then connect and enter the demo password `demo_password` at the prompt:

```bash
kubectl -n services-lab exec -it deployment/mysql-deployment -- mysql -u employee_user -p
```

At the MySQL prompt:

```sql
SHOW DATABASES;
USE employee_db;
CREATE TABLE employees (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    salary DECIMAL(10,2)
);
INSERT INTO employees VALUES (101, 'Rahul', 75000);
SELECT * FROM employees;
EXIT;
```

The `CREATE TABLE` and `INSERT` commands assume a fresh database; the data remains on the PVC across Pod replacements. Find the actual Pod name and delete only that Pod:

```bash
kubectl -n services-lab get pods -l app=mysql
kubectl -n services-lab delete pod YOUR_MYSQL_POD_NAME
kubectl -n services-lab rollout status deployment/mysql-deployment --timeout=300s
kubectl -n services-lab logs deployment/mysql-deployment
```

Wait for MySQL to be ready for connections, reconnect as above, and run:

```sql
USE employee_db;
SELECT * FROM employees;
```

The row should still be present. This is a simplified single-instance lab; production MySQL typically uses a StatefulSet, database operator, or managed database such as AWS RDS.

## Cleanup

Stop any running port-forward or Minikube tunnel with `Ctrl+C`. Once you no longer need the lab data, delete only the namespaces created for this lab:

```bash
kubectl delete namespace services-lab services-lab-dev services-lab-test services-lab-prod
```

Deleting `services-lab` deletes its PVC and can permanently delete the database and underlying PV depending on the StorageClass reclaim policy. Check `kubectl get pv` if you need to inspect retained storage.