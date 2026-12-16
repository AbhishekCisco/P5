# Lab 4: Configure MySQL with Compose Environment Variables

Start a MySQL 8.4 database using Docker Compose. This lab introduces image-specific initialization variables, host port mapping, and connecting to a database from inside its container.

> The passwords in this exercise are intentionally simple training values. Use them only for a local disposable lab. Never use them for a real deployment or expose the database publicly.

## Project files

```text
compose-mysql-env/
|-- compose.yaml
`-- README.md
```

## 1. Review the configuration

```yaml
services:
  mysql:
    image: mysql:8.4
    container_name: mysql-server
    environment:
      MYSQL_ROOT_PASSWORD: Root123
      MYSQL_DATABASE: companydb
      MYSQL_USER: appuser
      MYSQL_PASSWORD: App123
    ports:
      - "127.0.0.1:3307:3306"
```

| Setting | Purpose |
|---|---|
| `mysql` | Compose service name; use it in Compose commands and for service-to-service DNS. |
| `image: mysql:8.4` | MySQL server image and version. |
| `container_name: mysql-server` | Optional custom container name. |
| `MYSQL_ROOT_PASSWORD` | Sets the initial root password (`Root123`). |
| `MYSQL_DATABASE` | Creates `companydb` during initial database setup. |
| `MYSQL_USER` | Creates the application user `appuser`. |
| `MYSQL_PASSWORD` | Sets that user's initial password (`App123`). |
| `127.0.0.1:3307:3306` | Publishes container port 3306 on host loopback port 3307 only. The database is not bound to every host interface. |

These official MySQL image variables are applied when MySQL initializes an empty data directory. Changing them later does not rewrite an already initialized database. This example does not declare a volume, so removing its container also removes its database files.

## 2. Start MySQL and wait for readiness

```bash
docker compose up -d
docker compose ps
docker compose logs -f mysql
```

Wait for the MySQL log to report that it is ready for connections, then press `Ctrl+C` to stop following the logs. This only exits log monitoring; it does not stop MySQL.

## 3. Connect and inspect the database

Open the MySQL client inside the running service:

```bash
docker compose exec mysql mysql -u root -p
```

When prompted, enter `Root123`. Here, the first `mysql` is the Compose service name and the second `mysql` is the client executable. `-u root` selects the database user, and `-p` prompts for its password.

Run these SQL statements at the MySQL prompt:

```sql
SHOW DATABASES;
USE companydb;
CREATE TABLE employees (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    salary DECIMAL(10,2)
);
INSERT INTO employees VALUES
    (101, 'Rahul', 50000),
    (102, 'Amit', 60000),
    (103, 'Priya', 75000);
SELECT * FROM employees;
```

The table should contain Rahul, Amit, and Priya. Type `EXIT;` to leave the client.

```mermaid
flowchart LR
    A[Host client localhost:3307] -->|published port| B[MySQL container:3306]
    C[Compose service mysql] --> B
```

## 4. Stop the lab

```bash
docker compose down
```

This removes the container and default network. Because this example has no named volume, its database data is not retained when the container is removed. Compare with the next volume lab to persist database files independently of a container.