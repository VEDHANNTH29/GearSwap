# GearSwap — Campus Gear & Book Exchange

GearSwap is a full-stack campus marketplace built with **Spring Boot**, **MySQL**, and **React (Vite + Tailwind CSS)** where college students can **Borrow**, **Rent**, or **Buy/Sell** textbooks, scientific calculators, drafting tools, and lab equipment within their campus community.

---

## Key Features

### Authentication, Verification & Account Security
- **Email + Password with 6-Digit OTP Verification:** Generates cryptographically random 6-digit codes via `SecureRandom`, stores **BCrypt-hashed** OTPs (`otp_code`) in the database with a **10-minute expiry**, and enforces a **5-attempt brute-force lockout** (`otp_attempts`). Re-registering with an unverified email updates the pending record and issues a fresh OTP.
- **Async Real-Time Email Delivery:** Annotated with `@EnableAsync` / `@Async`; delivers HTML + plain-text OTP emails via the **Brevo Transactional Email API** (`https://api.brevo.com/v3/smtp/email`) in production and falls back to **Gmail SMTP (`JavaMailSender`)** locally when `BREVO_API_KEY` is unset.
- **Google Sign-In + Onboarding:** Verifies Google ID tokens server-side (`google-api-client`) and prompts new Google users for **Department** and a validated **10-digit Indian WhatsApp number** (`CompleteProfileModal`).
- **College Verified Badge:** Automatically marks `.ac.in` and `.edu.in` email addresses as college-verified (`isCollegeVerified`).
- **Permanent Account Deletion:** `DELETE /api/users/me` transactionally cleans up trust reports, requests, owned items (restoring `Available` status on other owners' items requested by the user), and the user record, paired with a confirmation modal in the navbar profile menu.

### Marketplace & Listings
- **Search, Filter & Sort:** Filter items by **Category** (`Book`, `Calculator`, `Lab Gear`, `Other`), **Department** (`IT`, `CSE`, `ECE`, `EEE`, `Mech`, `Civil`), **Semester** (`Sem 1`–`Sem 8`), **Listing Type** (`Borrow`, `Rent`, `Sell`), **Availability**, and **`Exam Ready`** (`isUrgent`), plus debounced keyword search, price sorting, and pagination.
- **Cloudinary Image Uploads:** Client-side image validation (`<= 5 MB`, `JPG`, `PNG`, `WebP`, `GIF`) and unsigned upload to Cloudinary when posting items.
- **Personal Inventory Management:** View and delete your own listings via `/my-listings`.

### Exchange Workflow & Community Trust
- **Atomic Reservation:** Sending a request transitions `Available` items to `Requested` atomically to prevent duplicate concurrent requests, capturing an optional **Campus Meetup Spot** (`meetupSpot`) and required **Expected Return Date** for `Borrow` / `Rent` items.
- **Owner Approval & Return Tracking:** Owners can **Approve** or **Reject** incoming requests and **Mark as Returned** (`Pending` → `Approved` → `Returned` or `Rejected`).
- **Privacy-First WhatsApp Unlocking:** Owner/requester WhatsApp numbers remain hidden until request approval, then generate pre-filled `https://wa.me/...` links containing item title, category, department, listing type, rate/selling price, return date, and meetup spot.
- **Trust Reporting:** Approved/returned exchanges can be reported (`Invalid WhatsApp number`, `No-show at meetup`, `Item not returned`) via `POST /api/reports`, incrementing the target user's `report_count` and flagging accounts at 3+ reports (`is_flagged`).

### Performance, Hardening & Observability
- **Caching & Latency Optimization:** Bounded `60s` **Caffeine** caching (`marketplaceItems` via `MarketplaceCacheFacade` + JWT user lookups via `CustomUserDetailsService`) with controller-level cache eviction on writes, HTTP GZIP compression, `spring.jpa.open-in-view=false`, tuned HikariCP pooling, `React.lazy` route code-splitting, vendor chunking, lazy card image decoding, and immutable asset cache headers on Vercel.
- **Rate Limiting & Safe Error Handling:** Per-IP fixed-window `RateLimitFilter` (`20 req/min` on auth routes, `120 req/min` on `/api/**`, returning `429` with `Retry-After: 60`) and centralized `GlobalExceptionHandler` that masks internal details on HTTP `500` responses.
- **Monitoring & Backups:** **Spring Boot Actuator** (`/actuator/health`, `/actuator/info`, and JWT-protected `/actuator/metrics`), Flyway initial schema SQL (`V1__initial_schema.sql`, currently paused via `spring.flyway.enabled=false` while using `ddl-auto=update`), and `backend/scripts/backup-db.sh` for MySQL backup/restore.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Java 21, Spring Boot `3.4.3` (Web, Data JPA, Security, Validation, Mail, Cache + Caffeine, Actuator), JJWT `0.12.6`, Google API Client `2.7.2`, Flyway (`flyway-core`, `flyway-mysql`), Lombok |
| **Frontend** | React `19.3.1`, Vite `8.3.6`, Tailwind CSS `4.3.5` (`@tailwindcss/vite`), React Router `7.18.7`, `@react-oauth/google` `0.13.5`, `lucide-react` `1.80.0`, Vitest `5.1.2`, React Testing Library `16.3.3` |
| **Database** | MySQL 8 / Aiven Cloud MySQL (Hibernate `ddl-auto=update`; Flyway `V1__initial_schema.sql` included), H2 in-memory DB (integration tests) |
| **Media & Email** | Cloudinary (unsigned frontend uploads), Brevo v3 HTTP API / Gmail SMTP |
| **Deployment** | Render (`backend/Dockerfile`), Vercel (`frontend/vercel.json`) |

---

## Repository Structure

```text
Campus-Gear-Exchange/
├── backend/
│   ├── Dockerfile                          # Multi-stage Maven (Java 21) + Temurin JRE 21 build
│   ├── pom.xml                             # Spring Boot 3.4.3 dependencies & Java 21 config
│   ├── scripts/
│   │   └── backup-db.sh                    # mysqldump backup & restore helper script
│   └── src/
│       ├── main/
│       │   ├── java/com/gearswap/
│       │   │   ├── GearSwapApplication.java
│       │   │   ├── cache/                  # MarketplaceCacheFacade (Caffeine cache & eviction)
│       │   │   ├── config/                 # CacheConfig, CorsConfig, SecurityConfig
│       │   │   ├── controller/             # AuthController, UserController, ItemController, RequestController, ReportController, HealthController
│       │   │   ├── dto/                    # auth, item, request, report DTOs
│       │   │   ├── exception/              # GlobalExceptionHandler & custom HTTP exceptions
│       │   │   ├── mapper/                 # ItemMapper, RequestMapper, UserMapper
│       │   │   ├── model/                  # User, Item, Request, TrustReport JPA entities
│       │   │   ├── repository/             # Spring Data JPA repositories
│       │   │   ├── security/               # JwtUtil, JwtAuthenticationFilter, RateLimitFilter, UserPrincipal, CustomUserDetailsService
│       │   │   └── service/                # AuthService, UserService, ItemService, RequestService, ReportService, OtpEmailService, GoogleTokenVerifierService
│       │   └── resources/
│       │       ├── application.properties  # Env-configurable DB, Hikari, JWT, Google, CORS, Mail, Brevo, Actuator & rate-limit settings
│       │       └── db/migration/
│       │           └── V1__initial_schema.sql
│       └── test/                           # MockMvc + H2 integration tests (Auth, Items, Requests, Trust, Hardening & Cache)
└── frontend/
    ├── .env.example                        # Frontend Vite env variable template
    ├── index.html
    ├── package.json
    ├── vercel.json                         # SPA rewrites, immutable asset caching & security headers
    ├── vite.config.js                      # Manual vendor chunks & Vitest config
    ├── public/                             # Favicon, logo, academic illustrations
    └── src/
        ├── App.jsx                         # Route definitions with React.lazy code-splitting
        ├── index.css                       # Tailwind v4 theme tokens & typography
        ├── __tests__/                      # Vitest unit tests (whatsapp, itemService, ProtectedRoute)
        ├── assets/                         # Login artwork assets
        ├── components/                     # Navbar, HeroBanner, FilterSidebar, ItemCard, ItemDetailsModal, RequestCard, RequestModal, CompleteProfileModal, ProtectedRoute, landing/*
        ├── constants/                      # Marketplace categories, departments, semesters, price formatters
        ├── context/                        # AuthContext
        ├── pages/                          # LandingPage, Login, Marketplace, PostItem, MyListings, RequestsDashboard
        ├── services/                       # authService, itemService, requestService
        ├── test/                           # Vitest setup (setupTests.js)
        └── utils/                          # WhatsApp validation & link helpers
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Backend + database service health status |
| `GET` | `/actuator/health`, `/actuator/info` | Public | Spring Boot Actuator health & info endpoints |
| `GET` | `/actuator/metrics` | JWT | Spring Boot Actuator runtime metrics |
| `POST` | `/api/auth/register` | Public | Register student and trigger 6-digit OTP email |
| `POST` | `/api/auth/verify-otp` | Public | Verify 6-digit OTP (max 5 attempts) and issue JWT |
| `POST` | `/api/auth/resend-otp` | Public | Issue a fresh hashed 6-digit OTP |
| `POST` | `/api/auth/login` | Public | Sign in with email and password |
| `POST` | `/api/auth/google` | Public | Sign in / register via Google ID token |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated student profile |
| `PATCH` | `/api/auth/complete-profile` | JWT | Save department and Indian WhatsApp number |
| `DELETE` | `/api/users/me` | JWT | Permanently delete user account, listings, and requests |
| `GET` | `/api/items` | Public | List/filter/search paginated marketplace items (Caffeine-cached) |
| `GET` | `/api/items/my-items` | JWT | Fetch items owned by the authenticated user |
| `POST` | `/api/items` | JWT | Create a new gear or book listing |
| `DELETE` | `/api/items/{id}` | JWT | Delete an owned listing |
| `POST` | `/api/requests` | JWT | Send a borrow/rent/purchase request |
| `GET` | `/api/requests/incoming` | JWT | List requests received for owned items |
| `GET` | `/api/requests/outgoing` | JWT | List requests sent by the authenticated user |
| `PATCH` | `/api/requests/{id}/respond` | JWT | Approve or reject an incoming request |
| `PATCH` | `/api/requests/{id}/return` | JWT | Mark an approved borrow/rent exchange as returned |
| `POST` | `/api/reports` | JWT | Submit a trust report for an approved/returned exchange |

---

## Local Development Setup

### Prerequisites
- **Java 21** and **Maven 3.9+** (or included `backend/mvnw` / `backend/mvnw.cmd`)
- **Node.js 20+** and **npm**
- **MySQL 8+** running locally on port `3306`

### 1. Backend (`backend/`)

Configure environment variables (defaults/placeholders are defined in `backend/src/main/resources/application.properties`):

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | HTTP server port |
| `DB_URL` | `jdbc:mysql://localhost:3306/gearswap?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` | MySQL JDBC connection string |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | `<your-mysql-password>` | MySQL password |
| `JWT_SECRET` | `<your-jwt-secret>` | HMAC-SHA256 signing key |
| `GOOGLE_CLIENT_ID` | `<your-google-oauth-client-id>` | Google OAuth Web Client ID |
| `FRONTEND_URL` | `https://gearswap-api.onrender.com` *(set `http://localhost:5173` locally)* | Allowed CORS origin(s), comma-separated |
| `BREVO_API_KEY` | *(optional)* | Brevo v3 API key for HTTPS OTP delivery |
| `MAIL_USERNAME` | *(optional)* | Sender email (Gmail / Brevo verified sender) |
| `MAIL_APP_PASSWORD` | *(optional)* | Gmail SMTP app password (used only when `BREVO_API_KEY` is blank) |
| `RATE_LIMIT_ENABLED` | `true` | Enable per-IP HTTP rate limiting |
| `RATE_LIMIT_AUTH_PER_MINUTE` | `20` | Max requests/min per IP for auth endpoints |
| `RATE_LIMIT_API_PER_MINUTE` | `120` | Max requests/min per IP for general `/api/**` endpoints |
| `DB_POOL_MAX_SIZE` | `10` | HikariCP maximum connection pool size |
| `DB_POOL_MIN_IDLE` | `2` | HikariCP minimum idle connections |
| `JPA_SHOW_SQL` | `false` | Log Hibernate SQL statements (`true` for debugging) |

Run the backend:

```bash
cd backend
./mvnw spring-boot:run
```

Run backend integration tests (14 tests using H2 + `@MockitoBean` for external Google/OTP calls):

```bash
cd backend
./mvnw test
```

### 2. Frontend (`frontend/`)

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
VITE_CLOUDINARY_CLOUD_NAME=<your-cloudinary-cloud-name>
VITE_CLOUDINARY_UPLOAD_PRESET=<your-unsigned-upload-preset>
```

Install dependencies and run the Vite dev server:

```bash
cd frontend
npm install
npm run dev
```

Other frontend scripts:

```bash
npm test         # Unit tests with Vitest & React Testing Library
npm run build    # Production bundle -> frontend/dist
npm run lint     # Lint with oxlint
npm run preview  # Preview production build
```

---

## Cloud Deployment

- **Backend (Render Docker):** Set **Root Directory** to `backend` (uses `backend/Dockerfile` with `maven:3.9.9-eclipse-temurin-21` and `eclipse-temurin:21-jre-alpine`). Configure `PORT`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `FRONTEND_URL`, `BREVO_API_KEY`, and `MAIL_USERNAME` in Render environment variables.
- **Database (Aiven MySQL):** Point `DB_URL` to your Aiven MySQL JDBC URL with SSL enabled. Hibernate (`spring.jpa.hibernate.ddl-auto=update`) currently manages schema updates while `spring.flyway.enabled=false` is set in `application.properties`; `backend/scripts/backup-db.sh` provides manual `mysqldump` backup and restore commands.
- **Frontend (Vercel):** Set **Root Directory** to `frontend`. `frontend/vercel.json` handles SPA route rewrites (`/login`, `/marketplace`, `/requests`, `/post-item`, `/my-listings`), long-lived asset caching, and security headers. Add the `VITE_*` variables (pointing `VITE_API_URL` to your Render backend URL) in Vercel project settings.
