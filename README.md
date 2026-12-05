# ETL CRUD App

A beginner-friendly full-stack CRUD application designed to demonstrate an AWS data-engineering workflow:

**React + Vite → Express on EC2 → Amazon RDS (MySQL) + Amazon S3 → CloudWatch → Apache Airflow → Snowflake**

## Features

- Register, log in, log out, and manage your own profile.
- Passwords hashed with bcrypt.
- JWT authentication in an HTTP-only cookie.
- MySQL schema with `created_at` and `updated_at`.
- Optional private profile-picture uploads to S3 using presigned URLs.
- Dedicated ETL endpoint protected by a separate service token.
- Paginated ETL extraction that never returns password hashes.
- JSON application logs, with instructions for shipping them to CloudWatch.
- Example Airflow DAG for extraction.

## Project structure

```text
ETL-CRUD-App/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.js
│   ├── sql/schema.sql
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   ├── index.html
│   └── package.json
├── airflow/dags/etl_crud_to_snowflake.py
├── deployment/cloudwatch-agent.json
└── docs/
```

## Run locally

Requirements: Node.js 20+, MySQL 8+, and an AWS account only if testing S3 uploads.

1. Create a MySQL database and run `backend/sql/schema.sql`.
2. Copy `backend/.env.example` to `backend/.env` and set the database credentials, a 32+ character JWT secret, and a separate strong ETL token.
3. Install and start the backend:

   ```bash
   cd backend
   npm install
   npm run dev
   ```

4. In another terminal, install and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open the Vite URL (normally `http://localhost:5173`).

For local development, the Vite server proxies `/api` to Express. The browser uses an HTTP-only cookie; it never receives the JWT secret or ETL token.

## API overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/users/me` | Logged-in user |
| PUT | `/api/users/me` | Logged-in user |
| DELETE | `/api/users/me` | Logged-in user |
| POST | `/api/users/me/avatar` | Logged-in user; S3 configured |
| GET | `/api/etl/users?limit=100&offset=0` | ETL token only |
| GET | `/api/health` | Public health check |

The ETL endpoint requires:

```http
Authorization: Bearer <ETL_API_TOKEN>
```

Requests without a valid token receive `401 Unauthorized`. The ETL route is still internet-reachable when deployed on a public EC2 host, but its data is not returned without the secret. For stronger isolation, use private networking/VPN or an IP allowlist in addition to token authentication.

## AWS deployment outline

See [AWS deployment guide](docs/aws-deployment.md) for VPC, security groups, EC2, RDS, S3, IAM, HTTPS, PM2, and CloudWatch Agent setup.

Important defaults:
- Keep RDS private; allow MySQL port 3306 only from the EC2 security group.
- Keep S3 Block Public Access enabled. Use an EC2 instance role, not long-lived AWS keys.
- Put the ETL token and JWT secret in server-side environment variables or a secret manager. Never put them in frontend code or commit them.
- Use HTTPS for all deployed API traffic.
- Do not use real customer data for experiments. This is a learning project, not a production-certified identity system.

## Airflow

See [Airflow guide](docs/airflow.md). Configure `ETL_API_URL` and `ETL_API_TOKEN` as Airflow Variables/Connections or secrets. The sample DAG extracts pages from the API. The Snowflake load step is intentionally left as a clearly marked integration point because account, warehouse, database, schema, and authentication details differ by user.

## CloudWatch

The app writes structured JSON logs to stdout. On EC2, PM2 writes stdout/stderr to log files; the CloudWatch Agent can ship those files to a log group. See `deployment/cloudwatch-agent.json` and the AWS guide.

## License

MIT
