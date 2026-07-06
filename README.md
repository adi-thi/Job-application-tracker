# Smart Job Application Tracker

A secure web application designed to help job seekers track their applications, manage follow-ups, map tasks on a Kanban board, and use AI-driven capabilities to match resumes/skills with job descriptions.

## Repository Structure

The project is split into two major components:
- **`backend/`**: A Spring Boot application built with Maven that handles authentication (Supabase JWT integration), job applications logic, AI matching (Gemini API), and email notifications.
- **`frontend/`**: A clean, responsive client-side interface built using HTML, CSS, and JavaScript.

Additional directories and scripts:
- `test_auth.py`: A Python test script for simulating user signup/login and verifying bearer token authentication against the backend.
- `test_decode.py`: A Python script to verify JWT decoding and signature validity.
- `JwtTest.java`: A Java test helper to verify JWT signing keys and claims parsing.

---

## Prerequisites

Ensure you have the following installed on your machine:
- **Java Development Kit (JDK) 17** or higher
- **Apache Maven 3** (or use the Maven Wrapper)
- **Python 3.x** (for helper test scripts)
- **Web Browser** (or local static server for the frontend)

---

## Getting Started

### 1. Environment Setup

The application loads environment variables from a `.env` file in the `backend/` directory.

1. Navigate to the `backend/` directory or root.
2. Copy the template configuration file:
   ```bash
   cp .env.example backend/.env
   ```
3. Open `backend/.env` and replace the placeholder values with your actual service credentials:
   - **Supabase URL & Password**: PostgreSQL credentials for database storage.
   - **Supabase JWT Secret**: Used by the backend to verify user authorization tokens.
   - **Supabase URL API & Anon Key**: Used by local test scripts.
   - **Gemini API Key**: Used for matching resume criteria.
   - **Email Credentials**: Username and password (use an App Password if using Gmail) for sending notifications.

> [!CAUTION]
> Never commit your `.env` files or hardcoded credentials to Git. The `.env` files are ignored by default under the `.gitignore` policy.

### 2. Running the Backend

Navigate to the `backend` directory and run the Spring Boot application using Maven:

```bash
cd backend
mvn spring-boot:run
```

The server will start locally (typically on `http://localhost:8080`).

### 3. Running the Frontend

The frontend consists of static files. You can serve them using any local server, or simply open the main page:

```bash
# Using Python to start a local development server in the frontend directory
cd frontend
python3 -m http.server 3000
```
Then open `http://localhost:3000` in your web browser.

---

## Testing & Security

To run the integration and authentication helper scripts:

### JWT Decoding Test (Python)
Checks if the configured JWT secret can correctly sign and decode tokens:
```bash
python3 test_decode.py
```

### Authentication Flow Test (Python)
Simulates token sign-up/sign-in flows through Supabase and tests authorized calls to the Spring Boot REST API:
```bash
python3 test_auth.py
```

### JWT Verification (Java)
Validates claims using the `jsonwebtoken` library:
```bash
java JwtTest.java <JWT_TOKEN_TO_TEST>
```

---

## Contributing and Git Guidelines

- **Line Endings**: Line endings are normalized to standard `LF` (Unix) on commit as configured in `.gitattributes`.
- **Sensitive Files**: If you introduce new configuration files, ensure they are added to `.gitignore`.
- **Commits**: Write descriptive commit messages following the standard Git guidelines.
