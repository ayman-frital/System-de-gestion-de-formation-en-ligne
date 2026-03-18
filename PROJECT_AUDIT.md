# Final Project Audit — Online Learning Platform (SGF)

**Scope:** Backend (Node/Express, MongoDB/Mongoose) + Frontend (React, Vite, Tailwind).  
**Audit date:** March 2025.  
**Constraint:** Based only on actual code; no rewrites or invented features.

---

## 1. Project overview (review summary)

- **Backend:** Express server, JWT auth (`middleware/auth.js`), role middleware (`roleMiddleware.js`), Mongoose models (User, Course, Section, Lesson, Enrollment, LessonProgress, Quiz, Question, QuizAttempt, Review, Certificate). Routes under `/api/*` for auth, users, courses, sections, lessons, enrollments, learning, quizzes, reviews, certificates. No centralized error handler (inline in `server.js`); `errorHandler.js` exists but is not mounted.
- **Frontend:** React 18, Vite 5, React Router 6, Tailwind. Auth via `AuthContext` (token + user in `localStorage`: `sgf_token`, `sgf_auth`). API client in `services/api.js` (axios, Bearer token from localStorage). Role-based route protection via `RoleProtectedRoute` in `App.jsx`.
- **Features present in code:** Auth (register/login), courses (CRUD, publish), sections/lessons (CRUD), enrollments (enroll, my-courses, progress, unenroll, enrollees for instructor), learning (lessons with progress, mark complete, watched duration), quizzes (instructor CRUD, student take/submit via learning API), reviews (create/update, list by course, “my review”), certificates (my-certificates, by course, PDF download), dashboards (student, instructor, admin).

---

## 2. Security issues

| Issue | Severity | Location | Details |
|-------|----------|----------|---------|
| **Registration accepts `role` from body** | **High** | `backend/controllers/authController.js` | `role: role \|\| 'student'` allows API callers to send `role: 'admin'` or `role: 'instructor'` and self-assign. Frontend sends only `role: 'student'` in `Register.jsx`, but the API is open to direct abuse. |
| **No rate limiting** | Medium | `backend/server.js` | No `express-rate-limit` (or similar) on `/api/auth/login` or `/api/auth/register`. Brute-force and enumeration are not mitigated. |
| **JWT in localStorage** | Low (known trade-off) | `frontend/context/AuthContext.jsx`, `api.js` | Token stored in localStorage; vulnerable to XSS. Common choice; refresh tokens and httpOnly cookies would improve security. |
| **No input validation library** | Low | Backend controllers | Controllers do minimal checks (e.g. presence of fields). No express-validator/Joi; invalid or oversized payloads could cause unexpected behavior or errors. |
| **Course update/delete use only `authenticateToken`** | Low | `backend/routes/courseRoutes.js` | PUT/DELETE protected by controller ownership check (`course.instructor.toString() !== req.user.id`), so not a privilege escalation bug, but route-level `authorizeRole('instructor','admin')` would align with other routes and fail fast. |
| **Learning `getLessonProgress`** | Low | `backend/controllers/learningController.js` | Does not verify enrollment; any authenticated user can query progress by lesson ID. Only returns current user’s progress, so impact is limited (e.g. probing lesson IDs). |

**Not issues (verified):** Passwords hashed with bcrypt in User model. Enrollment controller scopes by `req.user.id` (updateProgress, getEnrollmentDetails, unenroll). getEnrollees checks course instructor in controller. Learning quiz/lessons endpoints check enrollment. Certificate endpoints scoped to current user.

---

## 3. Route protection (broken or inconsistent)

| Item | Type | Location | Details |
|------|------|----------|---------|
| **Dashboard has no index route** | Frontend | `frontend/src/App.jsx` | Visiting `/dashboard` renders `DashboardLayout` with an empty `<Outlet />`. User sees sidebar but no content. No `<Route index element={<Navigate to="…" />} />` to redirect by role. |
| **Navbar “Dashboard” always goes to student** | Frontend | `frontend/src/components/Navbar.jsx` | Link is `to="/dashboard/student"`. Instructors and admins land on student dashboard and must use sidebar to switch. |
| **Instructor dashboard restricted to `instructor` only** | Frontend | `frontend/src/App.jsx` | `RoleProtectedRoute roles={['instructor']}` for `/dashboard/instructor`. Admins cannot open instructor dashboard from this route (by design or oversight). |
| **Backend course PUT/DELETE** | Backend | `courseRoutes.js` | Only `authenticateToken`; no `authorizeRole`. Controllers enforce ownership; adding role middleware would match sections/lessons/quizzes. |

All other protected backend routes use `authenticateToken` and, where appropriate, `authorizeRole`. Frontend learning and dashboard routes are wrapped with `RoleProtectedRoute`; learning requires auth but does not restrict by role (students use it; instructors could too if they enroll).

---

## 4. API / frontend mismatch risks

| Risk | Backend | Frontend | Effect |
|------|---------|----------|--------|
| **Auth error key** | Uses `error` in JSON (e.g. `{ error: 'Invalid credentials' }`) | `Login.jsx` / `Register.jsx` use `err.response?.data?.message` first | Backend message is ignored; user sees generic `err.message` (e.g. “Request failed with status code 401”). |
| **Learning error key** | `learningController` sends `{ error: '…' }` | `LearningCourse.jsx` uses `err.response?.data?.message` | Same: server message not shown; fallback to generic message. |
| **Course list ratings** | `getAllCourses` does not return `averageRating` / `totalReviews` | `Courses.jsx` and `CourseDetails.jsx` use `course.averageRating` / `course.totalReviews` when present | No crash; ratings simply don’t show on list/detail until backend adds them (e.g. from Review aggregation). |
| **Review route** | `reviewRoutes`: GET `/course/:courseId` is public; PUT and GET mine are protected | Frontend calls GET from `CourseDetails.jsx` (no auth required) | Matches; no mismatch. |

Recommendation: Prefer `err.response?.data?.error` (with fallback to `message`) for all API error display, and optionally add a single response interceptor to normalize error payloads.

---

## 5. UX: empty / loading / error states

| Area | Loading | Error | Empty | Notes |
|------|---------|-------|-------|--------|
| **Courses** | Skeleton grid | Red banner with message | “No courses match your filters” + suggestion | Good. |
| **CourseDetails** | Skeleton + reviews skeleton | Red banner, back link | Curriculum: “No sections or lessons”; Reviews: “No reviews yet” | Good. |
| **LearningCourse** | “Loading lessons…” | Red box + “Back to courses” | “No lessons yet” + back to course | Good. No retry on error. “Mark complete” failure only logged to console. |
| **QuizPage** | “Loading quiz…” | Red box + Back + Retry | “No quiz available” + back | Good. Submit error shown inline. |
| **StudentDashboard** | Loading for courses/certs | Error blocks per section | “No enrolled courses” / “No certificates” + CTA | Good. |
| **InstructorDashboard** | LoadingBlock / per-section loading | ErrorBlock + retry | EmptyBlock for no courses/sections/etc. | Good. |
| **AdminDashboard** | LoadingBlock | ErrorBlock + retry | EmptyBlock for no users/courses | Good. |
| **Login / Register** | Button disabled + “Signing in…” / “Creating account…” | Red text from `error` state | N/A | Error text may be generic due to `message` vs `error` (see §4). |
| **Dashboard index** | N/A | N/A | Blank main area at `/dashboard` | Poor: no default redirect or placeholder. |
| **401/403** | N/A | Shown per-call (e.g. error state) | N/A | No global axios interceptor to redirect to `/login` on 401; expired token leaves user on same page with error. |

---

## 6. Top 5 improvements (no major rewrites)

1. **Restrict registration role (backend)**  
   In `authController.register`, ignore or override `req.body.role` for public registration (e.g. force `role = 'student'`). Prevents self-assignment of admin/instructor via API.

2. **Dashboard index redirect (frontend)**  
   Add an index route under `/dashboard` that redirects by role, e.g. `<Route index element={<Navigate to={user.role === 'admin' ? '/dashboard/admin' : user.role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student'} replace />} />`, so `/dashboard` always shows the right panel.

3. **Use backend `error` in frontend messages**  
   In Login, Register, and LearningCourse (and any other place that shows API errors), use `err.response?.data?.error ?? err.response?.data?.message ?? err.message` so backend messages like “Invalid credentials” or “You are not enrolled in this course” are shown.

4. **Rate limit auth routes (backend)**  
   Add `express-rate-limit` (or similar) to `/api/auth` (e.g. 5–10 requests per 15 minutes per IP) to reduce brute-force and enumeration risk.

5. **Role-based Dashboard link in Navbar (frontend)**  
   Set the Dashboard link to `to={user.role === 'admin' ? '/dashboard/admin' : user.role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student'}` so the first click matches the user’s role.

---

## 7. Strongest features for a PFE presentation

- **End-to-end auth and roles:** JWT, role-based backend middleware and frontend `RoleProtectedRoute`, with clear separation of student / instructor / admin flows.
- **Structured learning experience:** Course → sections → lessons with video, “mark complete,” and per-lesson progress; enrollment and progress drive certificates and quiz access.
- **Quiz system:** Instructor creates quizzes and questions; students take them via learning API with enrollment and completion checks; results and passing score stored.
- **Certificates:** Issued on course completion, with “my certificates” and PDF download (backend PDF generation).
- **Reviews:** Enrolled students can submit/update a review; public listing and stats (average, count) on course page; “my review” endpoint for authenticated users.
- **Three dashboards:** Student (enrollments, progress, certificates); Instructor (courses, sections, lessons, quizzes, enrollees); Admin (users, all courses) with loading/error/empty handling.
- **Ownership and scoping:** Course update/delete and enrollees list enforced by ownership in controllers; learning and quiz endpoints check enrollment; certificate and review actions scoped to current user or enrollment.
- **Consistent UI patterns:** Tailwind, shared loading/error/empty blocks in dashboards, and clear CTAs (e.g. “Back to courses,” “Browse courses”) on empty/error states.

---

*End of audit.*
