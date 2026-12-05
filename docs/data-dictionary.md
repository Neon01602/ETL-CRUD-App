# Data dictionary

The RDS `users` table stores application account/profile data.

| Column | Type | Nullable | ETL notes |
|---|---|---:|---|
| id | BIGINT UNSIGNED | No | Primary key |
| name | VARCHAR(80) | No | User display name |
| email | VARCHAR(254) | No | Unique; normalize to lowercase in transform |
| password_hash | VARCHAR(255) | No | Sensitive; deliberately excluded from ETL API |
| phone | VARCHAR(25) | Yes | Optional profile field |
| bio | VARCHAR(500) | Yes | Optional profile field |
| profile_image_key | VARCHAR(512) | Yes | S3 object key, not a public URL |
| created_at | TIMESTAMP | No | Insert timestamp |
| updated_at | TIMESTAMP | No | Updated automatically by MySQL |

A missing profile image is allowed by this schema. ETL may derive `has_profile_image` as a quality/analytics attribute; do not automatically reject the user unless that is an explicit business rule.

The current API exports the profile fields only. Never export password hashes, session cookies, JWTs, or service tokens.
