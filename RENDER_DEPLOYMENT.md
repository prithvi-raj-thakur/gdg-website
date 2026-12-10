# Render + Neon Deployment Guide

## 1. Architecture Overview

- **Backend (`backend/`)**: Spring Boot 4.2.0 (Java 21, Maven), Spring Security (stateless JWT in `HttpOnly` cookie `gdg_token`), Bucket4j in-memory Token Bucket rate limiting, Spring Data JPA + HikariCP, Spring Boot Actuator + Micrometer.
- **Database**: Neon Serverless PostgreSQL (`postgresql` JDBC driver with `sslmode=require`).
- **Frontend (`frontend/`)**: Next.js 16.4.6 (React 19), proxying all `/api/:path*` requests server-side to `BACKEND_URL` via `next.config.ts` `rewrites()`.
- **Media & Certificates**: Cloudinary (`CLOUDINARY_*`) for avatar images, certificate templates, and badge artwork (falls back gracefully if unconfigured).
- **Transactional Emails**: Resend REST API (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) for participant signup OTPs and certificate notifications (this project uses Resend HTTP API, not SMTP).

---

## 2. Neon PostgreSQL Setup

1. Open your Neon Console -> **Connection Details** -> select **Pooled connection** (pgBouncer) and copy the JDBC URL (or construct it from the host):
   ```text
   jdbc:postgresql://<your-neon-pooler-host>.neon.tech/neondb?sslmode=require&sslNegotiation=direct&connectTimeout=30&socketTimeout=30
   ```
2. Set `DATABASE_URL`, `DB_USERNAME`, and `DB_PASSWORD` in Render Environment Variables.
3. **Recommended HikariCP settings** (already configured in `application-prod.properties`):
   - `maximum-pool-size=5` (`DB_POOL_MAX_SIZE`)
   - `minimum-idle=0` (`DB_POOL_MIN_IDLE`) so Neon Free tier can scale to zero cleanly
   - `connection-timeout=30000`, `idle-timeout=20000`, `max-lifetime=35000`, `keepalive-time=0`
   - `management.health.db.enabled=false` (`ACTUATOR_DB_HEALTH_ENABLED`) so Render health checks do not wake Neon compute unnecessarily.

### Database Migration Procedure (Flyway Plan)

- Currently the project uses JPA schema definitions (`ddl-auto=update` in `dev`, `ddl-auto=validate` by default in `prod`) plus idempotent startup checks in `SchemaMigrationInitializer` and `AdminSeedInitializer`.
- **First deploy on a fresh or existing Neon database**:
  - If your Neon database already has the full schema from development (including `app_users`, `community_events`, `event_registrations`, `event_certificates`, `custom_badges`, `user_badge_awards`, `xp_transactions`, `user_notifications`, `email_verification_tokens`), keep `JPA_DDL_AUTO=validate`.
  - If deploying to a **brand-new empty Neon database** before enabling Flyway, temporarily set `JPA_DDL_AUTO=update` for the **first boot only**, verify startup succeeds, then immediately change `JPA_DDL_AUTO=validate`.
- **Recommended next step (Flyway)**:
  1. Add `org.flywaydb:flyway-core` and `org.flywaydb:flyway-database-postgresql` to `backend/pom.xml`.
  2. Export the verified Neon schema into `src/main/resources/db/migration/V1__baseline_schema.sql`.
  3. Enable `spring.flyway.baseline-on-migrate=true` for existing databases and keep `spring.jpa.hibernate.ddl-auto=validate`.

---

## 3. Render Backend Setup

1. **Service Type & Plan**:
   - Create a **Web Service** on Render (`https://dashboard.render.com`).
   - Connect your GitHub repository.
   - **Plan**: *Free* is acceptable for initial staging/testing (note: Render Free spins down after 15 minutes of inactivity, causing 30–60s cold starts and resetting in-memory Bucket4j rate limits). Upgrade to **Starter (\$7/mo)** or higher for always-on public production availability.
2. **Root Directory & Runtime**:
   - **Root Directory**: `backend`
   - **Language / Runtime**: **Docker** (Render does not list Java/Spring Boot as a native language option; use the multi-stage `backend/Dockerfile` with `eclipse-temurin:21-jdk-alpine` / `21-jre-alpine`).
   - **Dockerfile Path**: `./Dockerfile` (relative to `backend` root directory).
3. **Build & Start Commands**:
   - Handled automatically by `backend/Dockerfile` (`./mvnw clean package -DskipTests -B` and `java -Dserver.port=${PORT:-8080} -Dspring.profiles.active=${SPRING_PROFILES_ACTIVE:-prod} -jar /app/app.jar`). Leave Render's Docker Command blank unless overriding.
4. **Health Check Path**:
   ```text
   /actuator/health
   ```
5. **Required Production Environment Variables (Backend)**:
   - `SPRING_PROFILES_ACTIVE=prod`
   - `DATABASE_URL=jdbc:postgresql://<pooler-host>.neon.tech/neondb?sslmode=require&sslNegotiation=direct&connectTimeout=30&socketTimeout=30`
   - `DB_USERNAME=<neon-user>`
   - `DB_PASSWORD=<neon-password>`
   - `JPA_DDL_AUTO=validate` (use `update` only for initial schema creation on an empty DB, then switch back to `validate`)
   - `JWT_SECRET=<random-secret-at-least-32-characters>`
   - `COOKIE_SECURE=true`
   - `FRONTEND_URL=https://<your-frontend-domain>`
   - `RESEND_API_KEY=<resend-key>`
   - `RESEND_FROM_EMAIL=<verified-sender-email>`
   - `CLOUDINARY_CLOUD_NAME=<cloud-name>`
   - `CLOUDINARY_API_KEY=<api-key>`
   - `CLOUDINARY_API_SECRET=<api-secret>`
   - `GOOGLE_CLIENT_ID=<google-client-id>`
   - `GOOGLE_CLIENT_SECRET=<google-client-secret>`
   - `GOOGLE_REDIRECT_URI=https://<your-frontend-domain>/api/auth/participant/google/callback`
   - `GITHUB_CLIENT_ID=<github-client-id>`
   - `GITHUB_CLIENT_SECRET=<github-client-secret>`
   - `GITHUB_REDIRECT_URI=https://<your-frontend-domain>/api/profile/github/callback`
   - `ADMIN_EMAIL=<chapter-admin-email>`
   - `ADMIN_PASSWORD=<strong-admin-password>`
   - `ADMIN_NAME=Chapter Admin`
   - `RATE_LIMIT_ENABLED=true`
   - `RATE_LIMIT_TRUST_FORWARDED_HEADERS=true`
   - `ACTUATOR_DB_HEALTH_ENABLED=false`

---

## 4. Frontend Production Configuration (Next.js)

1. Deploy `frontend/` on **Vercel** or a **Render Web Service** (Node runtime):
   - **Root Directory**: `frontend`
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm run start`
2. Set environment variable on the frontend host:
   - `BACKEND_URL=https://<your-render-backend>.onrender.com`
3. **Why Next.js `rewrites()` matters**:
   - All frontend fetch calls target `/api/...` on the same origin (`https://<your-frontend-domain>/api/...`), and Next.js proxies them server-side to `BACKEND_URL`.
   - This keeps `gdg_token` (`HttpOnly; SameSite=Lax; Secure`) first-party in the browser, avoiding cross-site cookie blocking on Safari/Chrome.
   - Make sure `GOOGLE_REDIRECT_URI` and `GITHUB_REDIRECT_URI` (both in backend env vars and in Google Cloud / GitHub OAuth app settings) match your **frontend** domain (`https://<your-frontend-domain>/api/...`) so OAuth callbacks set the cookie on the frontend domain!

---

## 5. CORS, Rate Limiting & Monitoring Notes

- **CORS**: Controlled by `FRONTEND_URL` (supports comma-separated origins) in `SecurityConfig.java`. Exposes `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`.
- **Rate Limiting**: Bucket4j token buckets run in memory inside the single Render backend instance. On Render (`RATE_LIMIT_TRUST_FORWARDED_HEADERS=true`), `X-Forwarded-For` is trusted only from configured proxy CIDRs. Limits reset on container restart/redeploy and are not shared across multiple backend instances.
- **Actuator**: `/actuator/health` and `/actuator/info` are public; `/actuator/metrics` requires `ADMIN` authentication.

---

## 6. Post-Deployment Verification Steps

1. Check `GET https://<render-backend>/actuator/health` -> expects `200 OK` (`{"status":"UP"}`).
2. Check `GET https://<render-backend>/actuator/metrics` without auth -> expects `401 Unauthorized`.
3. Check `GET https://<frontend>/api/health` -> expects `200 OK` (`{"status":"ok"}`).
4. Verify Admin login (`POST /api/auth/admin/login`), Core Team approval flow, Participant OTP signup/login, Event registration & capacity enforcement, Attendance XP award, Certificate issuing + Cloudinary URL + `/api/certificates/verify/{code}`, and 6th rapid login attempt returning `429 Too Many Requests` with `Retry-After`.

---

## 7. Troubleshooting

- **Startup fails with `JWT_SECRET must be set...`**: Set `JWT_SECRET` in Render env vars to a strong random string of at least 32 bytes.
- **Hibernate `Schema-validation: missing table`**: Set `JPA_DDL_AUTO=update` for one deploy on a brand-new Neon database, then switch back to `validate`.
- **OAuth redirect mismatch**: Ensure `GOOGLE_REDIRECT_URI` and `GITHUB_REDIRECT_URI` match the exact `https://` URLs registered in Google Cloud Console and GitHub Developer Settings.
- **502 / Cold start delay on Free tier**: Render Free and Neon Free spin down after inactivity; first request after idle may take 20–45 seconds.
