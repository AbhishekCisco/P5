# Lab 7: Connect MySQL and phpMyAdmin with Compose

Run a MySQL database and the phpMyAdmin browser interface in one Compose application. The services share Compose's default network: phpMyAdmin reaches MySQL using the service name `db`, not `localhost`.

> These simple passwords are for a local training example only. Never use them for real data or a deployed service.

## Project files

```text
compose-mysql-phpmyadmin/
|-- compose.yaml
`-- README.md
```

## 1. Understand the configuration

```yaml
services:
  db:
    image: mysql:8.4
    environment:
      MYSQL_ROOT_PASSWORD: Root123
      MYSQL_DATABASE: companydb
      MYSQL_USER: appuser
      MYSQL_PASSWORD: App123
    volumes:
      - mysql_data:/var/lib/mysql
  phpmyadmin:
    image: phpmyadmin:5.2
    environment:
      PMA_HOST: db
      PMA_PORT: "3306"
    ports:
      - "8085:80"
    depends_on:
      - db

volumes:
  mysql_data:
```

| Setting | Meaning |
|---|---|
| `db` | Compose service name for MySQL and its internal DNS name. |
| MySQL environment variables | Initialize the root account, `companydb`, and `appuser` credentials on an empty data directory. |
| `mysql_data:/var/lib/mysql` | Persist MySQL files in a named volume. |
| `phpmyadmin` | Compose service running the browser-based database UI. |
| `PMA_HOST: db` | Directs phpMyAdmin to the MySQL service. `localhost` would mean the phpMyAdmin container itself. |
| `PMA_PORT: "3306"` | MySQL's port inside the Compose network. |
| `"8085:80"` | Publishes phpMyAdmin container port 80 on host port 8085. |
| `depends_on: - db` | Starts the database container before the phpMyAdmin container. This short form does not wait for MySQL to become ready for connections. |

The named volume protects database files when containers are recreated. MySQL initialization variables are only used when the data directory is first initialized.

```mermaid
flowchart LR
    U[Browser localhost:8085] --> P[phpMyAdmin container]
    P -->|hostname db, port 3306| D[MySQL container]
    D --> V[(mysql_data volume)]
```

## 2. Start both services

From this directory:

```bash
docker compose up -d
docker compose ps
docker compose logs -f db
```

Wait for MySQL's ready-for-connections log message, then press `Ctrl+C` to stop following logs. The database continues running. `depends_on` ensures start order but does not make the database ready before phpMyAdmin starts, so give MySQL time to initialize; retry the page or login if it is not ready yet.

## 3. Sign in to phpMyAdmin

Open <http://localhost:8085/> and enter:

| Field | Value |
|---|---|
| Username | `appuser` |
| Password | `App123` |

You can also sign in as `root` with password `Root123`. In phpMyAdmin, select `companydb` to browse tables, create tables, insert records, and run SQL.

## 4. Verify Compose networking

The browser uses host port 8085 to reach the phpMyAdmin container. phpMyAdmin uses `db:3306` to reach MySQL over the internal Compose network. The MySQL database port is not published to the host in this example.

To inspect logs:

```bash
docker compose logs -f phpmyadmin
docker compose logs -f db
```

## 5. Stop the application

```bash
docker compose down
```

This removes containers and the default network but keeps `mysql_data`. To remove the database data too, use `docker compose down -v` only when you intentionally want to erase the lab database.