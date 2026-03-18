# Final QA Report — SGF Learning Platform

**Scope:** User flows (student, instructor, admin), runtime errors, navigation, API failures, edge cases.  
**No features added, no refactoring.** Only bugs and UX inconsistencies with minimal fix suggestions.

---

## Critical issues

### 1. Admin dashboard sidebar: dead links (navigation / UX)

**What:** For an **admin** user, the dashboard sidebar shows **"Student"** and **"Instructor"** links. Clicking either sends the user to **`/`** (home) instead of the corresponding dashboard.

**Why:**  
- `DashboardLayout.jsx` sets `showStudent = role === 'student' || role === 'admin'` and `showInstructor = role === 'instructor' || role === 'admin'`, so both links are visible for admin.  
- In `App.jsx`, `/dashboard/student` and `/dashboard/instructor` are wrapped in `RoleProtectedRoute` with `roles={['student']}` and `roles={['instructor']}` only. Admin is not in those arrays, so they are redirected to `"/"`.

**Fix (minimal):** In `frontend/src/layouts/DashboardLayout.jsx`, show Student/Instructor only for the actual role, not for admin:

- `showStudent = role === 'student'`
- `showInstructor = role === 'instructor'`

So admins see only the **Admin** dashboard link and no links that redirect them away.

---

### 2. No catch-all route — unknown URLs

**What:** Visiting an unknown path (e.g. `/foo`, `/courses/invalid-id` when the ID is not in the DB is handled by the page, but `/nonexistent`, `/dashboard/foo`) does not match any route. The app can render a blank area or only the layout with no content.

**Where:** `frontend/src/App.jsx` — no `<Route path="*" ... />`.

**Fix (minimal):** Add a catch-all route that renders a simple “Page not found” view and a link to home/courses, e.g.:

```jsx
<Route path="*" element={<NotFound />} />
```

with `NotFound` inside the same layout (e.g. under `MainLayout`) so navbar/footer still show.

---

## Minor issues

### 3. Session expiry: no explicit “session expired” message

**What:** When the JWT expires, the next API call returns 401/403; the `api.js` response interceptor clears auth and redirects to `/login`. The user is not told that the session expired.

**Fix (minimal):** When redirecting to login after 401/403, set a query or state the Login page can read (e.g. `?session=expired` or `state.sessionExpired`), and in `Login.jsx` show a one-time message like “Your session expired. Please sign in again.”

---

### 4. 401/403 always clears session and redirects to login

**What:** Any 401 or 403 (e.g. “You are not enrolled in this course” on `/learning/:courseId` or “Access denied” for wrong role) triggers the same behavior: clear token and redirect to login. A logged-in user who opens a course they are not enrolled in gets logged out instead of seeing “You are not enrolled.”

**Impact:** Confusing when the user was already logged in; they lose session and may hit a redirect loop if return_to sends them back to the same forbidden URL.

**Fix (minimal, optional):** Either:  
- Differentiate in the interceptor (e.g. only clear auth on 401, not on 403), or  
- For learning/quiz routes, catch 403 in the page and show “You are not enrolled” (and a link to course list) without clearing auth.  
Implement only if you want to avoid logging users out on “forbidden” (403) responses.

---

### 5. Quiz auto-submit effect and dependency array

**What:** In `QuizPage.jsx`, the effect that auto-submits when the timer reaches 0 calls `submitQuiz()` but does not include `submitQuiz` in the dependency array (to avoid re-running every render). This is a deliberate trade-off but can trigger lint rules and, in theory, a stale closure if `submitQuiz` ever depended on rapidly changing state at the moment of auto-submit.

**Fix (minimal):** Either leave as-is and add an eslint-disable comment with a short justification, or wrap `submitQuiz` in `useCallback` with a stable dependency list and add it to the effect deps so the linter is satisfied and behavior stays correct.

---

### 6. Register: success response without token/user

**What:** In `Register.jsx`, if the server returns 200 but the body does not contain both `token` and `user`, the code redirects to `/login` with no error message. The user may think registration failed or be confused.

**Fix (minimal):** Before redirecting to login in that case, set an error message (e.g. “Registration succeeded but something went wrong. Please sign in.”) or set a one-time “please sign in” message so the user understands they should log in.

---

### 7. Certificate download: API error returned as JSON with `responseType: 'blob'`

**What:** Download uses `responseType: 'blob'`. If the server returns 404/500 with JSON `{ error: "..." }`, axios still returns a “success” response with a Blob containing that JSON. The code does not check `response.status` or `response.headers['content-type']` before creating the PDF blob, so in theory a buggy or inconsistent server could send JSON with 200 and the client would treat it as a PDF.

**Current behavior:** For normal 404/500, axios rejects and the catch block runs; the UI shows “Download failed. Try again.” So in practice this is only a robustness concern.

**Fix (minimal):** In `downloadCertificatePdf`, after `api.get(..., { responseType: 'blob' })`, check `res.status === 200` and optionally `res.headers['content-type']` includes `application/pdf`. If not, throw so the catch shows the same “Download failed” message and avoid creating a bogus PDF from JSON.

---

## What was checked and is OK

- **User flows:** Student (register, login, browse, enroll, learn, quiz, review, certificates), instructor (courses, sections, lessons, quiz CRUD), admin (users/courses list) are wired and guarded; backend enforces roles and course ownership (update/delete) where applicable.
- **API error handling:** Backend returns `{ error: "..." }` consistently; frontend reads `err.response?.data?.error` (and sometimes `message`) and shows messages or redirects.
- **Auth/redirect:** Login uses `from` (state + sessionStorage) and `isSafeInternalPath`; 401/403 set `sgf_return_to` and redirect to login.
- **Course not found:** CourseDetails and LearningCourse handle 404/error and show error UI and links back.
- **Category/subcategory not found:** CategoryPage and SubcategoryPage use `getCategoryBySlug` / `getSubcategoryBySlugs` and show “Category not found” / similar when slug is invalid.
- **Empty/loading states:** Present for courses, enrollments, certificates, reviews, quiz, instructor manage views, admin lists.
- **Error boundary:** Wraps the app and shows “Something went wrong” + Reload.

---

## Final verdict

| Verdict | Condition |
|--------|-----------|
| **Demo-ready** | Yes, **after** fixing the two **critical** items (admin sidebar dead links and catch-all route for unknown URLs). |
| **Without those fixes** | Demo is at risk: admins get a confusing redirect from the sidebar; any typo or invalid URL can show a blank page. |

**Recommendation:**  
1. Apply the minimal fixes for **critical** issues **1** and **2**.  
2. Optionally address **minor** issues **3** and **6** for clearer UX (session expired, register edge case).  
3. Leave **4**, **5**, **7** for a follow-up unless you have time (403 vs logout, quiz deps, certificate response check).

---

*Report generated from static review and flow analysis. Run full E2E and API tests before release.*
