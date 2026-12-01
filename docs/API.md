# LearnHub REST API Documentation

Complete reference for all backend endpoints exposed by the LearnHub Express API (`server/app.js`).

## Base URLs & Route Aliases

- **Default API Base URL (local):** `http://localhost:5000/api`
- **Vite Dev Proxy:** Requests to `/api/*` and `/uploads/*` from `http://localhost:5173` are proxied to `http://localhost:5000`.
- **Direct Root Aliases:** For convenience, the full course and enrollment routers are also mounted directly at the server root:
  - `/courses/*` → alias for `/api/courses/*`
  - `POST /enroll` → alias for `POST /api/enroll`
  - `GET /my-courses` → alias for `GET /api/my-courses`
  - `PATCH /enrollments/:courseId/progress` → alias for `PATCH /api/enrollments/:courseId/progress`

---

## Authentication

Protected endpoints require a JSON Web Token (JWT) in the `Authorization` header:

```http
Authorization: Bearer <jwt_token>
```

Tokens are issued upon `POST /api/auth/register` and `POST /api/auth/login` with a default expiration of `7d` (`JWT_EXPIRES_IN`). Deactivated users (`isActive: false`) receive `403 Forbidden` even with a valid token.

---

## Standard Response & Error Format

All endpoints return JSON containing a `success` boolean flag.

**Error response example:**

```json
{
  "success": false,
  "message": "Descriptive error message."
}
```

**Common HTTP Status Codes:**

| Code | Meaning |
| --- | --- |
| `200` | OK — Request succeeded |
| `201` | Created — Resource created successfully |
| `400` | Bad Request — Validation error, invalid MongoDB ObjectId (`CastError`), missing fields, self-protection rule, or Multer/JSON error |
| `401` | Unauthorized — Missing, invalid, or expired JWT, or invalid login credentials |
| `403` | Forbidden — Insufficient role permissions, non-owner access, non-enrolled progress update, or deactivated account |
| `404` | Not Found — Resource or route does not exist |
| `409` | Conflict — Duplicate email or duplicate course enrollment |
| `500` | Internal Server Error — Unexpected server failure |

---

## File Uploads

Endpoints accepting file uploads (`thumbnailFile` for courses or `lessonFile` for lessons) use `multipart/form-data` via `multer` (`server/middleware/upload.js`):

- **Maximum file size:** `50 MB`
- **Allowed extensions:** `.mp4`, `.webm`, `.mov`, `.pdf`, `.ppt`, `.pptx`, `.doc`, `.docx`, `.txt`, `.md`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.zip`
- **Storage & access:** Files are saved to `server/uploads/` with timestamped sanitized filenames and served statically at `/uploads/<filename>`.

---

## 1. System & Health

### `GET /api/health`

Verify that the API server is running.

- **Auth:** Public
- **Response (`200 OK`):**

```json
{
  "success": true,
  "message": "LearnHub API is running"
}
```

---

## 2. Authentication & Profile (`/api/auth`)

### `POST /api/auth/register`

Register a new `student` or `instructor` account. Public registration cannot assign the `admin` role; any unrecognized `role` value defaults to `"student"`.

- **Auth:** Public
- **Request Body (`application/json`):**

| Field | Type | Required | Constraints |
| --- | --- | --- | --- |
| `name` | string | Yes | 2–80 characters |
| `email` | string | Yes | Valid unique email address (stored lowercase) |
| `password` | string | Yes | Minimum 6 characters |
| `role` | string | No | `"student"` (default) or `"instructor"` |
| `bio` | string | No | Up to 400 characters |

- **Response (`201 Created`):**

```json
{
  "success": true,
  "message": "Account registered successfully.",
  "token": "<jwt_token>",
  "user": {
    "id": "67...",
    "_id": "67...",
    "name": "Alex Rivera",
    "email": "student@learnhub.com",
    "role": "student",
    "bio": "",
    "isActive": true,
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

- **Error Responses:** `400` (missing required fields or schema validation error), `409` (email already exists).

---

### `POST /api/auth/login`

Authenticate an existing user and receive a JWT.

- **Auth:** Public
- **Request Body (`application/json`):**

| Field | Type | Required |
| --- | --- | --- |
| `email` | string | Yes |
| `password` | string | Yes |

- **Response (`200 OK`):** `{ "success": true, "message": "Logged in successfully.", "token": "<jwt_token>", "user": { ... } }`
- **Error Responses:** `400` (missing email or password), `401` (invalid credentials), `403` (account deactivated).

---

### `GET /api/auth/me`

Retrieve the currently authenticated user's profile.

- **Auth:** Bearer JWT (`student`, `instructor`, `admin`)
- **Response (`200 OK`):**

```json
{
  "success": true,
  "user": {
    "id": "67...",
    "_id": "67...",
    "name": "Alex Rivera",
    "email": "student@learnhub.com",
    "role": "student",
    "bio": "Aspiring software engineer mastering full-stack web development.",
    "isActive": true,
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

- **Error Responses:** `401` (missing/invalid/expired token), `403` (account deactivated).

---

### `PATCH /api/auth/profile`

Update the authenticated user's profile details.

- **Auth:** Bearer JWT (`student`, `instructor`, `admin`)
- **Authorization Note:** Only `admin` users may modify their `email`; `student` and `instructor` accounts attempting to change `email` receive `403 Forbidden`.
- **Request Body (`application/json`):**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | No | Non-empty, 2–80 characters |
| `email` | string | No | Admin only; non-empty, valid & unique email |
| `bio` | string | No | Up to 400 characters |

- **Response (`200 OK`):** `{ "success": true, "message": "Profile updated successfully.", "user": { ... } }`
- **Error Responses:** `400` (empty name/email or validation error), `403` (non-admin changing email), `404` (user not found), `409` (email already in use).

---

### `PATCH /api/auth/password`

Change the authenticated user's password.

- **Auth:** Bearer JWT (`student`, `instructor`, `admin`)
- **Request Body (`application/json`):**

| Field | Type | Required | Constraints |
| --- | --- | --- | --- |
| `currentPassword` | string | Yes | Must match existing password |
| `newPassword` | string | Yes | Minimum 6 characters |

- **Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Password updated successfully."
}
```

- **Error Responses:** `400` (missing fields, `newPassword` < 6 characters, or incorrect `currentPassword`), `404` (user not found).

---

## 3. Courses & Lessons (`/api/courses` | `/courses`)

### `GET /api/courses`

List courses with optional keyword search and category/level filtering, sorted by `createdAt` descending.

- **Auth:** Optional Bearer JWT (unauthenticated and non-admin callers receive only `isPublished: true`; authenticated `admin` callers may pass `includeUnpublished=true`)
- **Query Parameters:**

| Parameter | Type | Description |
| --- | --- | --- |
| `search` | string | Case-insensitive regex match against `title`, `description`, and `category` |
| `category` | string | Exact category name (ignored when `"All"`) |
| `level` | string | `"Beginner"`, `"Intermediate"`, or `"Advanced"` (ignored when `"All"`) |
| `includeUnpublished` | string | `"true"` to include draft courses (requires `admin` token) |

- **Allowed Categories:** `Web Development`, `Data Science`, `UI/UX Design`, `Cloud & DevOps`, `Mobile Development`, `Cybersecurity`, `Business & Product`.
- **Response (`200 OK`):**

```json
{
  "success": true,
  "count": 4,
  "courses": [
    {
      "_id": "67...",
      "title": "Full-Stack MERN Engineering Bootcamp",
      "description": "...",
      "category": "Web Development",
      "level": "Intermediate",
      "price": 79,
      "thumbnail": "https://...",
      "instructor": {
        "_id": "67...",
        "name": "Marcus Chen",
        "email": "instructor@learnhub.com",
        "bio": "..."
      },
      "lessons": [],
      "isPublished": true,
      "enrollmentCount": 2,
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

---

### `GET /api/courses/instructor/mine`

Fetch courses authored by the signed-in instructor (or all courses if the caller is an `admin`), sorted by `createdAt` descending and enriched with `enrollmentCount`.

- **Auth:** Bearer JWT (`instructor`, `admin`)
- **Response (`200 OK`):**

```json
{
  "success": true,
  "courses": [
    {
      "_id": "67...",
      "title": "Full-Stack MERN Engineering Bootcamp",
      "category": "Web Development",
      "level": "Intermediate",
      "price": 79,
      "instructor": {
        "_id": "67...",
        "name": "Marcus Chen",
        "email": "instructor@learnhub.com"
      },
      "lessons": [ ... ],
      "isPublished": true,
      "enrollmentCount": 2
    }
  ]
}
```

- **Error Responses:** `401` (unauthorized), `403` (caller role is `student`).

---

### `GET /api/courses/:id`

Retrieve full details, lessons, `enrollmentCount`, and the authenticated user's `enrollment` record (if enrolled; otherwise `null`).

- **Auth:** Optional Bearer JWT (unpublished courses return `404` unless caller is the course owner or `admin`)
- **Path Parameter:** `id` — Course ObjectId
- **Response (`200 OK`):**

```json
{
  "success": true,
  "course": {
    "_id": "67...",
    "title": "...",
    "lessons": [ ... ],
    "enrollmentCount": 2
  },
  "enrollment": {
    "_id": "67...",
    "progress": 50,
    "completedLessons": ["67..."]
  }
}
```

- **Error Responses:** `400` (invalid ObjectId), `404` (course not found or unpublished for non-owner/non-admin).

---

### `POST /api/courses`

Create a new course.

- **Auth:** Bearer JWT (`instructor`, `admin`)
- **Content-Type:** `application/json` or `multipart/form-data` (optional file field: `thumbnailFile`)
- **Request Fields:**

| Field | Type | Required | Default / Constraints |
| --- | --- | --- | --- |
| `title` | string | Yes | 3–140 characters |
| `description` | string | Yes | 10–2500 characters |
| `category` | string | Yes | One of the 7 supported categories |
| `level` | string | No | `"Beginner"` (`Beginner`, `Intermediate`, `Advanced`) |
| `price` | number | No | `0` (must be a valid non-negative number) |
| `thumbnail` | string | No | Image URL (overridden if `thumbnailFile` is uploaded) |
| `isPublished` | boolean \| string | No | `true` (accepts boolean or `"true"`/`"false"`) |
| `thumbnailFile` | file | No | Optional uploaded thumbnail (`multipart/form-data`, max `50 MB`) |

- **Response (`201 Created`):** `{ "success": true, "message": "Course created successfully.", "course": { ... } }`
- **Error Responses:** `400` (validation error, negative/NaN price, or upload error), `401` (unauthorized), `403` (caller role is `student`).

---

### `PUT /api/courses/:id`

Update an existing course.

- **Auth:** Bearer JWT (Course Owner or `admin`)
- **Content-Type:** `application/json` or `multipart/form-data` (optional file field: `thumbnailFile`)
- **Request Fields:** Any subset of `title`, `description`, `category`, `level`, `price`, `thumbnail`, `isPublished`, `thumbnailFile`.
- **Response (`200 OK`):** `{ "success": true, "message": "Course updated successfully.", "course": { ... } }`
- **Error Responses:** `400` (validation error, invalid price, or invalid ObjectId), `403` (not course owner or admin), `404` (course not found).

---

### `DELETE /api/courses/:id`

Delete a course and cascade-delete all associated `Enrollment` records.

- **Auth:** Bearer JWT (Course Owner or `admin`)
- **Response (`200 OK`):** `{ "success": true, "message": "Course deleted successfully." }`
- **Error Responses:** `400` (invalid ObjectId), `403` (not course owner or admin), `404` (course not found).

---

### `POST /api/courses/:id/lessons`

Add a lesson (video URL, uploaded media/document file, or reading article) to a course. Sets `order` to `lessons.length + 1` and automatically recalculates `progress` (and `completedAt`) for all enrolled students.

- **Auth:** Bearer JWT (Course Owner or `admin`)
- **Content-Type:** `multipart/form-data` or `application/json`
- **Request Fields:**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `title` | string | Yes | Non-empty, up to 140 characters |
| `description` | string | No | Up to 1000 characters |
| `content` | string | No | Lesson reading notes / text |
| `contentType` | string | No | `"video"`, `"article"`, or `"document"` (if omitted: `"video"` for `.mp4`/`.webm`/`.mov` upload, `"document"` for other upload, else `"article"`) |
| `videoUrl` | string | No | External video or embed URL |
| `durationMinutes` | number | No | Minimum `1`, default `10` |
| `lessonFile` | file | No | Uploaded video or document (`multipart/form-data`, max `50 MB`) |

- **Response (`201 Created`):** `{ "success": true, "message": "Lesson uploaded successfully.", "course": { ... } }`
- **Error Responses:** `400` (missing title, invalid duration, unsupported file type, or `> 50 MB`), `403` (not course owner or admin), `404` (course not found).

---

### `DELETE /api/courses/:id/lessons/:lessonId`

Remove a lesson from a course, re-index remaining lesson `order` values (`1..N`), and recalculate enrollment `progress` for enrolled students.

- **Auth:** Bearer JWT (Course Owner or `admin`)
- **Response (`200 OK`):** `{ "success": true, "message": "Lesson deleted successfully.", "course": { ... } }`
- **Error Responses:** `400` (invalid ObjectId), `403` (not course owner or admin), `404` (course or lesson not found).

---

## 4. Enrollments & Progress Tracking (`/api` | `/`)

### `POST /api/enroll` (Alias: `POST /enroll`)

Enroll the authenticated user in a published course.

- **Auth:** Bearer JWT (`student`, `instructor`, `admin`)
- **Request Body (`application/json`):**

```json
{
  "courseId": "67..."
}
```

- **Response (`201 Created`):** `{ "success": true, "message": "Successfully enrolled in \"...\".", "enrollment": { ... } }`
- **Error Responses:** `400` (missing `courseId` or invalid ObjectId), `404` (course missing or unpublished), `409` (already enrolled; includes existing `enrollment`).

---

### `GET /api/my-courses` (Alias: `GET /my-courses`)

Retrieve all courses the authenticated user is enrolled in, sorted by `lastAccessedAt` descending, including lesson completion progress and course `enrollmentCount` (filtering out enrollments whose course was deleted).

- **Auth:** Bearer JWT (`student`, `instructor`, `admin`)
- **Response (`200 OK`):**

```json
{
  "success": true,
  "count": 2,
  "enrollments": [
    {
      "_id": "67...",
      "student": "67...",
      "course": {
        "_id": "67...",
        "title": "Full-Stack MERN Engineering Bootcamp",
        "instructor": { "_id": "67...", "name": "Marcus Chen", "email": "instructor@learnhub.com" },
        "enrollmentCount": 2
      },
      "completedLessons": ["67..."],
      "progress": 50,
      "enrolledAt": "...",
      "lastAccessedAt": "...",
      "completedAt": null
    }
  ]
}
```

---

### `PATCH /api/enrollments/:courseId/progress` (Alias: `PATCH /enrollments/:courseId/progress`)

Mark a lesson as completed or incomplete for the enrolled user and recalculate course `progress` (`0–100%`) and `completedAt`.

- **Auth:** Bearer JWT (`student`, `instructor`, `admin` — caller must be enrolled in `:courseId`)
- **Request Body (`application/json`):**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `lessonId` | string | Yes | ObjectId of the lesson within `:courseId` |
| `completed` | boolean | No | If omitted, toggles the current completion state |

- **Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Lesson marked as completed.",
  "enrollment": {
    "_id": "67...",
    "completedLessons": ["67...", "67..."],
    "progress": 50,
    "lastAccessedAt": "...",
    "completedAt": null
  }
}
```

- **Error Responses:** `400` (missing `lessonId` or invalid ObjectId), `403` (user is not enrolled in `:courseId`), `404` (course or lesson not found).

---

## 5. Administration (`/api/admin`)

All `/api/admin/*` endpoints require a valid Bearer JWT with `role === "admin"`.

### `GET /api/admin/analytics`

Retrieve platform-wide metrics and activity aggregations. Top-level `avgProgress` is rounded to the nearest integer, while `topCourses[].avgProgress` is rounded to 1 decimal place.

- **Auth:** Bearer JWT (`admin`)
- **Response (`200 OK`):**

```json
{
  "success": true,
  "analytics": {
    "totalUsers": 5,
    "roles": { "student": 2, "instructor": 2, "admin": 1 },
    "totalCourses": 4,
    "publishedCourses": 4,
    "totalEnrollments": 4,
    "avgProgress": 44,
    "completedEnrollments": 1,
    "topCourses": [
      {
        "_id": "67...",
        "title": "Full-Stack MERN Engineering Bootcamp",
        "category": "Web Development",
        "level": "Intermediate",
        "enrollments": 2,
        "avgProgress": 37.5
      }
    ],
    "categoryBreakdown": [
      { "category": "Web Development", "count": 1 }
    ],
    "recentEnrollments": [
      {
        "_id": "67...",
        "student": { "_id": "67...", "name": "Alex Rivera", "email": "student@learnhub.com" },
        "course": { "_id": "67...", "title": "Full-Stack MERN Engineering Bootcamp", "category": "Web Development" },
        "progress": 50,
        "enrolledAt": "2026-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

---

### `GET /api/admin/users`

List all registered users sorted by `createdAt` descending (password hashes are excluded).

- **Auth:** Bearer JWT (`admin`)
- **Response (`200 OK`):** `{ "success": true, "users": [ ... ] }`

---

### `PATCH /api/admin/users/:id`

Update a user's `role` and/or `isActive` status. Admins cannot deactivate their own account or remove their own `admin` role.

- **Auth:** Bearer JWT (`admin`)
- **Request Body (`application/json`):**

| Field | Type | Required | Values |
| --- | --- | --- | --- |
| `role` | string | No | `"student"`, `"instructor"`, or `"admin"` |
| `isActive` | boolean | No | `true` or `false` |

- **Response (`200 OK`):** `{ "success": true, "message": "User updated successfully.", "user": { ... } }`
- **Error Responses:** `400` (invalid role, self-deactivation, self-demotion, or invalid ObjectId), `404` (user not found).

---

### `DELETE /api/admin/users/:id`

Delete a user account along with their student enrollments and (if they are an instructor) their authored courses and enrollments in those courses. Admins cannot delete their own account.

- **Auth:** Bearer JWT (`admin`)
- **Response (`200 OK`):** `{ "success": true, "message": "User and associated records deleted successfully." }`
- **Error Responses:** `400` (attempting self-deletion or invalid ObjectId), `404` (user not found).

---

### `GET /api/admin/courses`

List all courses across the platform (both published and draft) sorted by `createdAt` descending, populated with instructor `name`, `email`, and `role`, and enriched with `enrollmentCount`.

- **Auth:** Bearer JWT (`admin`)
- **Response (`200 OK`):** `{ "success": true, "courses": [ ... ] }`
