# Lab 5: Persist MySQL Data with a Named Volume

Containers are replaceable; database files usually should not be. This lab attaches a Docker-managed named volume to MySQL's data directory, removes and recreates the container, then verifies that the records survive.

> `Root123` is a training password for a local lab only. Do not reuse it for real data or a deployed service.

## Project files

```text
compose-volumes/
|-- compose.yaml
`-- README.md
```

## 1. Understand the volume declaration

```yaml
services:
  db:
    image: mysql:8.4
    container_name: mysql-volume-demo
    environment:
      MYSQL_ROOT_PASSWORD: Root123
      MYSQL_DATABASE: companydb
    volumes:
      - mysql_data:/var/lib/mysql

volumes:
  mysql_data:
```

| Part | Meaning |
|---|---|
| `mysql_data` (left side) | Named Docker volume managed independently of the container. |
| `/var/lib/mysql` (right side) | MySQL's data directory inside the container. |
| Top-level `volumes` | Declares the named volume used by the service. |

Compose normally prefixes the volume's actual Docker name with the project name (normally derived from this folder), for example `compose-volumes_mysql_data`. The volume stores database files outside the container's writable layer.

```mermaid
flowchart LR
    A[MySQL container] -->|mount at /var/lib/mysql| B[Named volume mysql_data]
    C[New MySQL container] -->|mount same volume| B
```

## 2. Start MySQL and create sample records

```bash
docker compose up -d
docker compose logs -f db
```

Wait for the log message indicating that MySQL is ready, then press `Ctrl+C` to stop following logs. Enter the database client:

```bash
docker compose exec db mysql -u root -p
```

Enter `Root123`, then run:

```sql
USE companydb;
CREATE TABLE students (
    id INT PRIMARY KEY,
    name VARCHAR(100)
);
INSERT INTO students VALUES (1, 'Rahul'), (2, 'Amit');
SELECT * FROM students;
EXIT;
```

You should see two student rows. Check the named volume:

```bash
docker volume ls
```

Look for the project-prefixed volume ending in `_mysql_data`.

## 3. Remove only the container

```bash
docker compose down
docker ps -a
docker volume ls
```

The container is gone, but the named volume remains. This is the central persistence lesson: removing a container does not remove a named volume by default.

## 4. Recreate and verify

```bash
docker compose up -d
docker compose logs -f db
```

After MySQL reports ready, connect again:

```bash
docker compose exec db mysql -u root -p
```

Enter `Root123` and run:

```sql
USE companydb;
SELECT * FROM students;
```

The Rahul and Amit rows are still present because the recreated container mounted the same volume.

## 5. Clean up safely

Ordinary cleanup preserves the data:

```bash
docker compose down
```

To deliberately remove the named volume as well, use `docker compose down -v`. This permanently deletes the lab database data. Do not add `-v` if you want to keep practicing with these records.