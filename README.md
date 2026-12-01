# LearnHub — MERN Stack Learning Management System

LearnHub is a full-stack **Learning Management System (LMS)** built on the **MERN** stack (MongoDB, Express, React, Node.js). It provides role-based workspaces for **Students**, **Instructors**, and **Administrators**, featuring stateless JWT authentication, course authoring, multimedia and document lesson uploads, one-click enrollment, lesson-by-lesson progress tracking, and platform-wide analytics.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Technologies Used](#technologies-used)
- [Project Structure](#project-structure)
- [Installation & Setup Instructions](#installation--setup-instructions)
- [API Endpoint Documentation](#api-endpoint-documentation)

---

## Project Overview

LearnHub separates concerns cleanly between a RESTful Express/MongoDB backend (`server/`) and a React single-page application (`client/`). The frontend communicates with the API through a centralized Axios client (`client/src/services/api.js`) that attaches stored JWT Bearer tokens automatically on outgoing requests and handles `401 Unauthorized` session expiration globally.

### Architecture Highlights

- **Backend (`server/`)**: Modular Express application (`app.js` / `server.js`) organized into Mongoose models, route definitions, controllers, and custom middleware for JWT authentication (`protect`, `optionalAuth`), role authorization (`authorize`), `multipart/form-data` disk uploads (`multer`), and centralized error handling (`errorHandler`).
- **Frontend (`client/`)**: React SPA powered by Vite with React Router v7 role-protected routes (`ProtectedRoute`), `AuthContext` and `ToastContext` providers, accessible semantic landmarks, and dedicated dashboards per user role.
- **Database (`MongoDB` + `Mongoose`)**: Normalized schemas for users, courses (with embedded ordered lessons), and enrollments (with compound uniqueness and automated progress recalculation).

### Core Roles & Capabilities

- **Student**
  - Browse and filter published courses on `/courses` by search keyword, category (7 supported categories), and difficulty level (`Beginner`, `Intermediate`, `Advanced`).
  - View course metadata, instructor bio, enrollment counts, and curriculum previews on `/courses/:id`.
  - Enroll in published courses with one click and manage enrolled courses on **My Courses** (`/my-courses`) with KPI summary cards and progress tabs (`All`, `In Progress`, `Completed`).
  - Unlock full lesson materials upon enrollment: watch embedded YouTube/Vimeo or uploaded videos (`.mp4`, `.webm`, `.mov`), read lesson notes, view uploaded images or download attached documents (`.pdf`, `.ppt`/`.pptx`, `.doc`/`.docx`, `.txt`, `.md`, `.zip`), and toggle lesson completion to recalculate overall progress (`0–100%`).
  - Update display name, bio, and password on **Profile** (`/profile`).

- **Instructor**
  - Access **Instructor Studio** (`/instructor`) to create, edit, publish/unpublish, and delete authored courses.
  - Upload and organize lessons inside a selected course using external video links, reading articles, or local file uploads (`up to 50 MB` per file via Multer).
  - View live enrollment counts per course; adding or removing lessons automatically recalculates `progress` and `completedAt` for all enrolled students.
  - Manage profile details and password on **Profile** (`/profile`).

- **Administrator**
  - Access **Admin Control Center** (`/admin`) with four integrated tabs:
    - **Analytics**: Platform KPIs (total users by role, published vs. total courses, total/completed enrollments, platform average progress), Top Courses by Enrollment table, and Recent Enrollments feed.
    - **Users**: Inspect all registered accounts, change user roles (`student`, `instructor`, `admin`), activate or deactivate accounts, and delete users (with cascade cleanup of enrollments/courses and self-protection guards).
    - **Courses**: Moderate all published and draft courses across instructors, toggle publish visibility, inspect course pages, or delete courses.
    - **Admin Profile**: Manage administrator name, email address, bio, and password.

### Data Models

| Model | File | Key Fields & Constraints |
| --- | --- | --- |
| **User** | `server/models/User.js` | `name` (2–80 chars), `email` (unique, lowercase), `password` (`bcryptjs` pre-save hash, `select: false`), `role` (`student` \| `instructor` \| `admin`), `bio` (max 400 chars), `isActive` (boolean) |
| **Course** | `server/models/Course.js` | `title`, `description`, `category`, `level`, `price` (≥ 0), `thumbnail`, `instructor` (ref `User`), `isPublished`, text index on `title`/`description`/`category`, and embedded `lessons[]` (`title`, `description`, `content`, `contentType`, `videoUrl`, `fileUrl`, `fileName`, `durationMinutes`, `order`) |
| **Enrollment** | `server/models/Enrollment.js` | `student` (ref `User`), `course` (ref `Course`), `completedLessons[]`, `progress` (`0–100`), `enrolledAt`, `lastAccessedAt`, `completedAt`, enforced by a unique compound index `{ student: 1, course: 1 }` |

### Frontend Routes (`client/src/routes/AppRoutes.jsx`)

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page with role overview cards and featured published courses |
| `/courses` | Public | Searchable, filterable published course catalog |
| `/courses/:id` | Public (enhanced when authenticated) | Course overview, syllabus, enrollment action, and interactive lesson viewer |
| `/login` | Public | Sign-in form with password visibility toggle and one-click seeded demo account fillers |
| `/register` | Public | Account registration for `student` or `instructor` roles |
| `/my-courses` | Protected (`student`) | Enrolled courses dashboard with summary stats and completion filters |
| `/instructor` | Protected (`instructor`) | Course CRUD and lesson upload studio |
| `/admin` | Protected (`admin`) | Platform analytics, user management, course moderation, and admin profile |
| `/profile` | Protected (`student`, `instructor`, `admin`) | Account settings (name, bio, admin email update, password change) |

---

## Technologies Used

| Layer | Technology | Package / Version | Role in LearnHub |
| --- | --- | --- | --- |
| **Frontend** | React | `react` `^19.0.0`, `react-dom` `^19.0.0` | Component-driven SPA interface and state management |
| | React Router | `react-router-dom` `^7.1.5` | Declarative client-side routing and role-guarded pages |
| | Axios | `axios` `^1.7.9` | HTTP client with JWT request header injection and `401` response handling |
| | Lucide React | `lucide-react` `^0.474.0` | Crisp SVG iconography across navigation, cards, and dashboards |
| | Vite | `vite` `^6.1.0`, `@vitejs/plugin-react` `^4.3.4` | Fast HMR dev server, `/api` & `/uploads` proxy, and production bundler |
| | CSS3 | `client/src/index.css` | Custom properties, responsive grid/flex layouts, and accessible form/table styling |
| **Backend** | Node.js | Runtime (`v18.11+` / `v20+`) | JavaScript server runtime (`node --watch` in development) |
| | Express | `express` `^4.21.2` | RESTful API routing, static `/uploads` serving, and error middleware |
| | Mongoose | `mongoose` `^8.9.5` | MongoDB ODM for schemas, validation, population, and aggregations |
| | MongoDB | Local or MongoDB Atlas (`MONGO_URI`) | Document-oriented NoSQL database |
| | JSON Web Token | `jsonwebtoken` `^9.0.2` | Stateless Bearer token signing and verification (`7d` default expiry) |
| | Bcrypt.js | `bcryptjs` `^2.4.3` | Salted password hashing and credential verification |
| | Multer | `multer` `^2.5.0` | `multipart/form-data` disk uploads (`50 MB` max file size) |
| | CORS & Dotenv | `cors` `^2.8.5`, `dotenv` `^16.4.7` | Origin-restricted CORS configuration and `.env` variable loading |

---

## Project Structure

```text
LearnHub/
├── package.json                  # Root workspace scripts (install, dev, seed, build)
├── README.md                     # Project overview, technologies, setup, and API summary
├── docs/
│   └── API.md                    # Complete REST API endpoint reference
├── client/                       # React + Vite frontend
│   ├── .env.example              # Optional frontend API base URL template (VITE_API_URL)
│   ├── index.html                # HTML entry point
│   ├── package.json              # Frontend dependencies & Vite scripts
│   ├── vite.config.js            # Vite server & /api + /uploads proxy to localhost:5000
│   └── src/
│       ├── App.jsx               # Root layout (Navbar, main routes, Footer)
│       ├── main.jsx              # React DOM mount
│       ├── index.css             # Global theme tokens and component styles
│       ├── components/           # Navbar, Footer, CourseCard, ProtectedRoute, ProfileSettings, ConfirmDialog, etc.
│       ├── context/              # AuthContext, ToastContext
│       ├── pages/                # HomePage, CoursesPage, CourseDetailsPage, MyCoursesPage, InstructorDashboard, AdminDashboard, ProfilePage, LoginPage, RegisterPage
│       ├── routes/               # AppRoutes.jsx
│       └── services/             # api.js, authService, courseService, enrollmentService, adminService
└── server/                       # Node.js + Express + Mongoose backend
    ├── .env.example              # Backend environment variable template
    ├── app.js                    # Express middleware, route mounting, static /uploads, 404 & error handler
    ├── server.js                 # Database connection and HTTP server startup
    ├── seed.js                   # Sample data seeder (users, courses, lessons, enrollments)
    ├── package.json              # Backend dependencies & scripts
    ├── config/db.js              # Mongoose MongoDB connection helper
    ├── controllers/              # authController, courseController, enrollmentController, adminController
    ├── middleware/               # auth (protect, optionalAuth, authorize), upload (Multer), errorHandler
    ├── models/                   # User, Course (+ lessonSchema), Enrollment
    ├── routes/                   # authRoutes, courseRoutes, enrollmentRoutes, adminRoutes
    └── uploads/                  # Disk storage for uploaded course thumbnails & lesson files
```

---

## Installation & Setup Instructions

### Prerequisites

- **Node.js** `v18.11+` (recommended `v20+`; required for `node --watch` used by `npm run dev:server`)
- **npm** (included with Node.js)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Install Dependencies

From the project root (`LearnHub/`), install dependencies for both `server/` and `client/`:

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env` (if not already present) and update `JWT_SECRET` for your environment:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/learnhub
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

*(Optional)* Create `client/.env` from `client/.env.example` if you want to specify a custom API URL instead of the built-in Vite proxy:

```env
VITE_API_URL=http://localhost:5000/api
```

> By default, `client/src/services/api.js` uses `/api`, which `client/vite.config.js` proxies to `http://localhost:5000` (along with `/uploads`).

### 3. Seed Sample Data

Ensure MongoDB is running, then populate sample users, courses, lessons, and enrollments:

```bash
npm run seed
```

> **Note:** `npm run seed` clears existing `Enrollment`, `Course`, and `User` collections before inserting fresh demo records.

**Seeded Demo Accounts** (password for all accounts: `Password123!`):

| Role | Name | Email |
| --- | --- | --- |
| **Admin** | Elena Vance | `admin@learnhub.com` |
| **Instructor** | Marcus Chen | `instructor@learnhub.com` |
| **Instructor** | Sophia Patel | `sophia@learnhub.com` |
| **Student** | Alex Rivera | `student@learnhub.com` |
| **Student** | Jordan Kim | `jordan@learnhub.com` |

### 4. Run the Application

Start the backend API and frontend development server in two separate terminals from `LearnHub/`:

**Terminal 1 — Backend API (`http://localhost:5000`):**

```bash
npm run dev:server
```

**Terminal 2 — Frontend Client (`http://localhost:5173`):**

```bash
npm run dev:client
```

Open `http://localhost:5173` in your browser. You can verify the backend health endpoint at `http://localhost:5000/api/health`.

### 5. Production Build & Non-Watch Server Run (Optional)

Build an optimized static frontend bundle in `client/dist/`:

```bash
npm run build:client
```

Preview the built frontend or run the backend without `--watch`:

```bash
npm --prefix client run preview
npm --prefix server start
```

---

## API Endpoint Documentation

Complete request/response schemas, query parameters, validation rules, error codes, and upload details are documented in **[docs/API.md](docs/API.md)**.

### Quick Endpoint Summary

| Group | Method & Path | Access | Description |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Verify API server availability |
| **Auth** | `POST /api/auth/register` | Public | Register a `student` or `instructor` account |
| | `POST /api/auth/login` | Public | Authenticate user and issue JWT |
| | `GET /api/auth/me` | Authenticated | Fetch current authenticated user profile |
| | `PATCH /api/auth/profile` | Authenticated | Update name/bio (and email for `admin` only) |
| | `PATCH /api/auth/password` | Authenticated | Change current user's password |
| **Courses** | `GET /api/courses` *(alias `/courses`)* | Public / Optional Auth | Search & filter published courses (`includeUnpublished=true` for Admin) |
| | `GET /api/courses/instructor/mine` *(alias `/courses/instructor/mine`)* | Instructor / Admin | List authored courses (or all courses for Admin) with enrollment counts |
| | `GET /api/courses/:id` *(alias `/courses/:id`)* | Public / Optional Auth | Get course details, lessons, enrollment count, and user enrollment |
| | `POST /api/courses` *(alias `/courses`)* | Instructor / Admin | Create a course (JSON or `multipart/form-data` with `thumbnailFile`) |
| | `PUT /api/courses/:id` *(alias `/courses/:id`)* | Owner / Admin | Update course fields, thumbnail, or publish visibility |
| | `DELETE /api/courses/:id` *(alias `/courses/:id`)* | Owner / Admin | Delete course and cascade-delete its enrollments |
| | `POST /api/courses/:id/lessons` *(alias `/courses/:id/lessons`)* | Owner / Admin | Add lesson (video URL, article, or `lessonFile` upload up to `50 MB`) |
| | `DELETE /api/courses/:id/lessons/:lessonId` *(alias `/courses/:id/lessons/:lessonId`)* | Owner / Admin | Delete lesson, re-index `order`, and recalculate student progress |
| **Enrollments** | `POST /api/enroll` *(alias `/enroll`)* | Authenticated | Enroll current user in a published course |
| | `GET /api/my-courses` *(alias `/my-courses`)* | Authenticated | List current user's enrolled courses and progress |
| | `PATCH /api/enrollments/:courseId/progress` *(alias `/enrollments/:courseId/progress`)* | Enrolled User | Toggle/set lesson completion and recalculate progress (`0–100%`) |
| **Admin** | `GET /api/admin/analytics` | Admin | Platform counts, top courses, category breakdown, recent enrollments |
| | `GET /api/admin/users` | Admin | List all registered users |
| | `PATCH /api/admin/users/:id` | Admin | Update a user's `role` or `isActive` status |
| | `DELETE /api/admin/users/:id` | Admin | Delete user and cascade-clean enrollments/courses |
| | `GET /api/admin/courses` | Admin | List all platform courses (published and draft) with enrollment counts |
