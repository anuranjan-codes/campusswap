# CampusSwap — Verified Campus Marketplace

**Minor Project-1** • Oriental Institute of Science and Technology (Guided by Prof. Adil Hashmi)

## Tech Stack
- **Frontend (`frontend/`)**: React (Vite), Tailwind CSS, React Router, Axios (JWT interceptor), `browser-image-compression`, STOMP over SockJS (`@stomp/stompjs` + `sockjs-client`)
- **Backend (`backend/`)**: Spring Boot 4 (`4.0.10`, Java 21), Spring Data JPA (Hibernate), Spring Security + JWT (`jjwt`), Spring Mail (SMTP OTP), Spring WebSocket (STOMP + SockJS), Spring Scheduler (`@Scheduled` 48-hr reservation release & 30-day expiry)
- **Database (`database/schema.sql`)**: MySQL 8 (plus an `h2` profile for zero-setup local testing)

---

## Running Locally

### 1. Start the Backend (`backend/`)
**With MySQL 8:**
```powershell
cd backend
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
.\mvnw.cmd spring-boot:run
```
*(Optional SMTP environment variables for real email OTP delivery: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`. When `SMTP_USER` is blank, OTP codes are logged to the backend console.)*

**With embedded H2 (MySQL compatibility mode):**
```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"
```

### 2. Start the Frontend (`frontend/`)
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173`.

---

## Accounts & Features
- **Student Registration (`/login` → Sign Up)**: Register with a college email (`@oist.ac.in`, `@college.ac.in`, or `@oriental.ac.in`), password, and 6-digit OTP verification.
- **Fresher Onboarding (`/login` → Fresher ID)**: Upload an actual admission letter/ID file (PDF/image); Campus Admin reviews the uploaded file and approves the account.
- **Seeded Accounts (first boot)**:
  - Student: `anuranjan@oist.ac.in` / `Student@123`
  - Seller: `abhay@oist.ac.in` / `Student@123`
  - Admin: `admin@oist.ac.in` / `Admin@123`
- **Full Listing Lifecycle**: Multi-photo upload (compressed client-side), edit/delete own listings, `/my-listings`, 48-hr reservation & buyer cancellation, make an offer, real-time STOMP chat, "Looking For" request board, and Admin moderation.
