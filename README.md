<p align="center">
  <img src="screenshots/vits.jpg" width="72" alt="VITS logo" />
</p>

<h1 align="center">College Management System</h1>

<p align="center">
  A role-based college management platform for academic records, attendance, marksheets, and fee management.
</p>

<p align="center">
  <a href="https://github.com/Pranayy1/college-management-system">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?logo=github&logoColor=white" alt="GitHub repository" />
  </a>
  <img src="https://img.shields.io/badge/Status-Completed%20Project-2E8B57" alt="Project status" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white" alt="Node.js and Express" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL%20%7C%20Supabase-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL and Supabase" />
</p>

<p align="center">
  <b>Live demo: Coming soon</b>
</p>

---

## Overview

**College Management System** is a full-stack web application designed to centralize common academic and administrative workflows in a college. It provides separate, role-based experiences for **Administrators, Faculty, and Students**, with modules for student and faculty records, courses and subjects, attendance, marks, marksheets, reports, and fee management.

The project began as an adaptation of an existing open-source college management system and has been customized and extended with bug fixes, a PostgreSQL/Supabase database setup, and additional functionality—including a fee-payment verification and credit-accounting workflow.

This is an individual B.Tech Computer Science and Engineering major project developed at **Vindhya Institute of Technology and Science (V.I.T.S.), Satna**.

## Key Features

### Administrator Portal

- Manage student and faculty records.
- Import student and faculty records using Excel templates.
- Manage courses, semesters/years, subjects, and faculty-subject assignments.
- Import and manage academic marks.
- Review attendance and marks reports.
- Generate marksheets and manage institution profile information.
- Assign and review student fees.
- Configure course-level UPI payment details and QR codes.
- Review submitted fee-payment requests and verify payments.
- View student fee credits and payment history.

### Faculty Portal

- View assigned academic information.
- Take and edit attendance according to application rules.
- Enter and manage marks for assigned subjects.
- Access attendance and marks reports.
- View and update available faculty profile information.

### Student Portal

- View personal and academic information.
- Track subject-wise attendance and attendance percentages.
- View internal, theory, practical, and total marks where available.
- Access marksheet information and QR-based verification.
- View assigned fees, paid amounts, and outstanding balances.
- Access the course's configured UPI ID and payment QR code.
- Submit a payment for administrative verification using the amount paid and UTR.
- View payment requests, transaction history, and available fee credit.

## Fee Management and Payment Verification

The fee module extends the academic management system with fee assignment, manual UPI payment verification, transaction history, and student-level credit accounting. It is designed for payments made outside the application; it does **not** process bank transactions or use a third-party payment gateway.

### Payment workflow

```mermaid
flowchart TD
    A[Admin assigns course and term fees] --> B[Student opens Fees page]
    B --> C[Student views UPI ID and QR code]
    C --> D[Student pays using their UPI app]
    D --> E[Student submits amount and UTR]
    E --> F[Payment request is recorded as pending]
    F --> G[Admin reviews payment details]
    G --> H{Payment verified?}
    H -- No --> I[Request remains subject to admin review]
    H -- Yes --> J[Record verified payment]
    J --> K[Apply amount to eligible outstanding fees]
    K --> L{Excess payment?}
    L -- Yes --> M[Record excess as student fee credit]
    L -- No --> N[Update fee balance and history]
    M --> N
    N --> O[Apply eligible credit to future assigned fees]
```

### Fee-system capabilities

- **Course-level payment instructions:** Administrators configure a UPI ID and QR code for a course. The configured destination can be shared across the course's terms.
- **Manual verification:** Students submit the amount paid and a UTR. Administrators review and verify submitted requests.
- **Unique UTR:** A UTR cannot be reused for multiple payment records.
- **Overpayment as credit:** A verified payment that exceeds the amount currently due is not automatically rejected. The eligible excess is tracked as student fee credit.
- **Automatic credit application:** Available credit can be applied to subsequently assigned semester/year fees according to the fee-accounting rules.
- **History and traceability:** Payment records, fee applications, credit creation and usage, and fee adjustments are represented in the accounting history.
- **Student and administrator visibility:** Students can see their fee status, transactions, and available credit; administrators can review student fee and credit information.
- **No in-app refunds:** Refunds, if applicable, are handled offline through the college department.

### Fee database components

The fee infrastructure includes the following database components:

| Table / component | Purpose |
|---|---|
| `fee_accounts` | Tracks fees assigned to a student for a course and semester/year |
| `fee_payments` | Stores payment and fee-accounting records |
| `fee_payment_requests` | Records student-submitted payment requests and their verification status |
| `fee_credit_ledger` | Tracks student fee credit and its usage |
| `fee_course_payment_methods` | Stores course-level UPI payment instructions and QR configuration |
| `fee_adjustments` | Records fee adjustments for traceability |

The payment ledger also distinguishes the total payment amount from the amount applied to current fees and the amount recorded as credit, using fields such as `fee_applied_amount` and `credit_amount`.

> **Accounting note:** A payment submission is not proof that money has been received. A payment should affect verified fee accounting only after the authorized administrator has reviewed and verified it.

## Marksheet Generation and Verification

The application supports marksheet generation and a QR-based verification workflow. The existing implementation uses a SHA-256 hash associated with academic data and a QR code to help verify marksheet information.

```mermaid
flowchart TD
    A[Academic marks data] --> B[Generate marksheet]
    B --> C[Calculate SHA-256 hash]
    C --> D[Generate QR code]
    D --> E[Download or print marksheet]
    E --> F[Scan QR code]
    F --> G[Open verification page]
    G --> H[Check marksheet information]
```

The verification workflow is intended to help identify whether the academic information associated with a generated marksheet matches the verification data. A hash or QR code alone should not be described as a complete digital-signature system.

## Authentication and Security

The application includes security mechanisms such as:

- JWT-based authentication.
- Password hashing with bcrypt.
- Role-based access for Admin, Faculty, and Students.
- Server-side authorization for protected operations.
- Google OAuth support.
- QR-based marksheet verification using SHA-256.
- Connectivity-aware behavior for the web/PWA experience.
- Dark and light themes.

Security-sensitive operations—particularly marks, attendance, and fee verification—should be enforced on the backend rather than relying only on frontend visibility.

## Role and Access Overview

| Capability | Student | Faculty | Admin |
|---|:---:|:---:|:---:|
| View own attendance | Yes | As permitted | Yes |
| Take/edit attendance | No | Assigned classes, subject to rules | Yes |
| View academic marks | Own marks | Assigned subjects, as permitted | Yes |
| Enter/edit marks | No | Assigned subjects | Yes |
| Import marks using Excel | No | No | Yes |
| Generate/access marksheet | Own marksheet | No | Yes |
| Verify marksheet | Yes | Yes | Yes |
| Manage student/faculty records | No | No | Yes |
| Manage courses and subjects | No | No | Yes |
| Assign and review fees | No | As permitted by the application | Yes |
| Submit fee-payment request | Yes, own account | No | No |
| Verify payment requests | No | No | Yes |
| Review student fee credit | Own credit | No | Yes |

*Exact access is governed by the application's backend authorization rules.*

## System Architecture

```mermaid
flowchart TD
    U[Users: Admin, Faculty, Students]
    UI[React + Vite Frontend]
    API[Node.js + Express REST API]
    AUTH[Authentication and Role Authorization]
    DB[(PostgreSQL / Supabase)]
    STORAGE[Supabase Storage]
    U --> UI
    UI --> API
    API --> AUTH
    AUTH --> DB
    API --> STORAGE
```

The system follows a layered architecture:

| Layer | Responsibility |
|---|---|
| Frontend | React-based role-specific pages, dashboards, forms, and reports |
| Backend | Express API, request handling, business rules, authentication, and authorization |
| Database | PostgreSQL persistence for academic, attendance, marks, and fee data |
| Storage | Supabase Storage for supported uploaded assets such as profile images and institution branding |

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, React Router, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL, Supabase |
| Authentication | JWT, bcrypt, Google OAuth 2.0 |
| Cross-platform tooling | Capacitor, Electron |
| Marksheet documents | QR code generation, Web Crypto API / SHA-256, jsPDF, html2canvas |
| Excel workflows | SheetJS, ExcelJS |
| File storage | Supabase Storage |

## Database Migrations

Database changes are maintained as SQL migrations. The fee module builds on the existing fee schema and adds the payment-verification and credit-accounting tables and fields described above.

Relevant migration files include:

- `sql/05_fees.sql` — fee-account and payment foundations.
- `sql/06_fee_payment_verification.sql` — payment requests, course payment configuration, credit ledger, adjustments, and related payment fields.

Apply migrations in the order required by the repository and your database environment. Review each migration and confirm the target database before running it. Do not assume a migration has been applied to every environment simply because it exists in the repository.

## Running Locally

### Prerequisites

- Git
- Node.js and npm compatible with the project
- A configured PostgreSQL/Supabase database
- Required backend and frontend environment variables
- Supabase credentials if using Supabase database or storage features
- Google OAuth credentials if enabling Google sign-in

### 1. Clone the repository

```bash
git clone https://github.com/Pranayy1/college-management-system.git
cd college-management-system
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create the backend environment file using the variable names referenced by the backend configuration. Configure the database connection, authentication secret, OAuth settings (if enabled), and required Supabase settings.

### 3. Configure the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Configure the frontend environment variables required by the application, including the appropriate API origin and OAuth client ID if Google sign-in is enabled.

### 4. Start the development servers

Start the backend from `backend/` using the repository's development script:

```bash
npm run dev
```

Start the frontend from `frontend/` in a separate terminal:

```bash
npm run dev
```

The Vite development server commonly uses:

```text
http://localhost:5173
```

### 5. Run through Vercel locally

For the repository's Vercel routing configuration, run this from the repository root if you have the required Vercel CLI configuration:

```bash
npx vercel dev -L
```

For deployment, configure environment variables in the hosting provider. The backend uses Supabase settings for persistent asset storage where applicable. Refer to the current deployment configuration for exact variable names and callback URLs.

> **Important:** Never commit `.env` files, database passwords, JWT secrets, OAuth secrets, or Supabase service-role keys. Use placeholders in documentation and keep real credentials in local environment files or your deployment provider's secret settings.

## Deployment and Platform Support

The frontend/backend setup is designed around the repository's current Vercel and Supabase configuration. The project also contains Capacitor and Electron tooling for cross-platform packaging.

Build status can vary by platform and environment. Follow the relevant build scripts and verify each artifact on its target platform before distributing it. The public live demo is not currently listed as available.

## Project Structure

```text
college-management-system/
├── backend/       # Node.js and Express API
├── frontend/      # React + Vite application
├── sql/           # Database schema and migrations
├── screenshots/   # Project images and screenshots
└── README.md
```

The exact internal structure may include additional routes, controllers, components, platform files, and configuration files.

## Project Status

The current feature set—including academic management and the fee-payment verification infrastructure—has been implemented and checked. No major feature additions are currently planned; the project is being documented as a completed project.

## Future Scope

Potential future work, if required, could include:

- A public demonstration deployment with safe demo accounts.
- More automated integration tests for critical workflows.
- Additional reporting and export options.
- Further accessibility and usability refinements.

These are possible extensions, not prerequisites for the current feature set.

## Attribution

This repository is an academic adaptation and further development of the original open-source project:

**Original repository:**  
https://github.com/AyusmanNanda/college-management-system

This version includes customization, fixes, a PostgreSQL/Supabase configuration, and additional fee-management and payment-verification functionality. The original project's applicable license and attribution requirements are retained. See [`LICENSE`](./LICENSE) for the license text.

## Academic Information

| Field | Details |
|---|---|
| Project | College Management System |
| Project type | B.Tech CSE Major Project |
| Semester | 7th Semester |
| Institution | Vindhya Institute of Technology and Science (V.I.T.S.), Satna |
| Developer | Pranay Pandey |
| Team | Individual Project |
| Academic year | 2026–27 |

## Repository

[github.com/Pranayy1/college-management-system](https://github.com/Pranayy1/college-management-system)

---

<p align="center">
  Developed and customized as an individual B.Tech CSE major project.
</p>
