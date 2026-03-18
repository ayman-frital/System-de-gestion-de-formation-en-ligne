# Enrollment System Documentation

This document explains the enrollment system for students to enroll in courses and track their progress.

## Overview

The enrollment system allows:
- Students to enroll in published courses
- Students to track their learning progress
- Instructors to see who enrolled in their courses
- Students to withdraw from courses
- Progress tracking with completion status

## Models

### Enrollment Model

**File:** `models/Enrollment.js`

**Fields:**
```javascript
{
  user: ObjectId (ref: User, required),
  course: ObjectId (ref: Course, required),
  progress: Number (0-100, default: 0),
  completed: Boolean (default: false),
  completedAt: Date (nullable),
  lastAccessedAt: Date (nullable),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

**Unique Constraint:**
- Cannot enroll in same course twice (user + course combination is unique)

**Fields Explanation:**
- `user` - Reference to the student user
- `course` - Reference to the course
- `progress` - Percentage of course completed (0-100)
- `completed` - Whether course is marked complete
- `completedAt` - Timestamp when marked complete
- `lastAccessedAt` - Last time student accessed course content
- `createdAt` - When enrollment was created
- `updatedAt` - Last update to enrollment

---

## API Endpoints

### 1. Enroll in Course

**Endpoint:**
```http
POST /api/enrollments/enroll
Authorization: Bearer <student_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "courseId": "507f1f77bcf86cd799439011"
}
```

**Response (201 Created):**
```json
{
  "message": "Successfully enrolled in course",
  "enrollment": {
    "_id": "507f1f77bcf86cd799439020",
    "user": {
      "_id": "507f1f77bcf86cd799439021",
      "name": "John Student",
      "email": "john@example.com"
    },
    "course": {
      "_id": "507f1f77bcf86cd799439011",
      "title": "JavaScript Mastery",
      "description": "Complete JavaScript course",
      "category": "Programming",
      "price": 49.99
    },
    "progress": 0,
    "completed": false,
    "createdAt": "2026-03-17T10:00:00Z"
  }
}
```

**Errors:**
- 400 Bad Request - Missing courseId
- 400 Bad Request - Already enrolled in course
- 404 Not Found - Course doesn't exist
- 401 Unauthorized - Not authenticated
- 403 Forbidden - Only students can enroll

---

### 2. Get My Enrolled Courses

**Endpoint:**
```http
GET /api/enrollments/my-courses
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "enrollments": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "user": "507f1f77bcf86cd799439021",
      "course": {
        "_id": "507f1f77bcf86cd799439011",
        "title": "JavaScript Mastery",
        "description": "Complete JavaScript course",
        "category": "Programming",
        "level": "intermediate",
        "price": 49.99,
        "thumbnail": "https://example.com/js-thumb.jpg",
        "instructor": {
          "_id": "507f1f77bcf86cd799439012",
          "name": "Jane Smith",
          "email": "jane@example.com"
        },
        "isPublished": true
      },
      "progress": 25,
      "completed": false,
      "lastAccessedAt": "2026-03-17T12:00:00Z",
      "createdAt": "2026-03-17T10:00:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439022",
      "course": {
        "_id": "507f1f77bcf86cd799439023",
        "title": "Advanced React",
        "category": "Programming",
        "level": "advanced",
        "price": 79.99,
        "instructor": {
          "name": "Bob Johnson"
        },
        "isPublished": true
      },
      "progress": 75,
      "completed": false,
      "lastAccessedAt": "2026-03-16T15:30:00Z",
      "createdAt": "2026-03-10T11:20:00Z"
    }
  ]
}
```

---

### 3. Update Course Progress

**Endpoint:**
```http
PUT /api/enrollments/:courseId/progress
Authorization: Bearer <token>
Content-Type: application/json
```

**URL Parameters:**
- `:courseId` - ID of the course

**Request Body:**
```json
{
  "progress": 50,
  "completed": false
}
```

**Response (200 OK):**
```json
{
  "message": "Progress updated successfully",
  "enrollment": {
    "_id": "507f1f77bcf86cd799439020",
    "user": {
      "_id": "507f1f77bcf86cd799439021",
      "name": "John Student"
    },
    "course": {
      "_id": "507f1f77bcf86cd799439011",
      "title": "JavaScript Mastery"
    },
    "progress": 50,
    "completed": false,
    "lastAccessedAt": "2026-03-17T13:00:00Z",
    "updatedAt": "2026-03-17T13:00:00Z"
  }
}
```

**Auto-Completion Logic:**
- If `progress` equals 100, automatically sets `completed: true` and `completedAt: now`
- If `completed: true` is passed, sets `completed: true` and `completedAt: now`
- Otherwise, `completed: false`

**Errors:**
- 400 Bad Request - Invalid progress (not 0-100)
- 404 Not Found - Enrollment not found

---

### 4. Get Enrollment Details

**Endpoint:**
```http
GET /api/enrollments/:courseId
Authorization: Bearer <token>
```

**URL Parameters:**
- `:courseId` - ID of the course

**Response (200 OK):**
```json
{
  "enrollment": {
    "_id": "507f1f77bcf86cd799439020",
    "user": {
      "_id": "507f1f77bcf86cd799439021",
      "name": "John Student",
      "email": "john@example.com"
    },
    "course": {
      "_id": "507f1f77bcf86cd799439011",
      "title": "JavaScript Mastery",
      "description": "Learn JavaScript",
      "category": "Programming"
    },
    "progress": 50,
    "completed": false,
    "lastAccessedAt": "2026-03-17T13:00:00Z",
    "createdAt": "2026-03-17T10:00:00Z"
  }
}
```

**Errors:**
- 404 Not Found - Enrollment not found

---

### 5. Get Course Enrollees (Instructor)

**Endpoint:**
```http
GET /api/enrollments/course/:courseId/enrollees
Authorization: Bearer <instructor_token>
```

**URL Parameters:**
- `:courseId` - ID of the course

**Response (200 OK):**
```json
{
  "courseTitle": "JavaScript Mastery",
  "totalEnrollees": 15,
  "enrollments": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "user": {
        "_id": "507f1f77bcf86cd799439021",
        "name": "John Student",
        "email": "john@example.com"
      },
      "progress": 75,
      "completed": false,
      "createdAt": "2026-03-17T10:00:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439024",
      "user": {
        "_id": "507f1f77bcf86cd799439025",
        "name": "Alice Learner",
        "email": "alice@example.com"
      },
      "progress": 100,
      "completed": true,
      "completedAt": "2026-03-16T15:30:00Z",
      "createdAt": "2026-03-10T09:00:00Z"
    }
  ]
}
```

**Authorization:**
- Only course instructor can view enrollees
- Returns 403 if not the course instructor

**Errors:**
- 403 Forbidden - Not the course instructor
- 404 Not Found - Course not found

---

### 6. Unenroll from Course

**Endpoint:**
```http
DELETE /api/enrollments/:courseId
Authorization: Bearer <token>
```

**URL Parameters:**
- `:courseId` - ID of the course to unenroll from

**Response (200 OK):**
```json
{
  "message": "Successfully unenrolled from course"
}
```

**Effect:**
- Removes enrollment record
- Removes student from course.students array

**Errors:**
- 404 Not Found - Enrollment not found

---

## Authorization Matrix

| Endpoint | Public | Student | Instructor | Admin |
|----------|--------|---------|------------|-------|
| POST /enroll | ❌ | ✅ | ❌ | ❌ |
| GET /my-courses | ❌ | ✅ | ✅ | ✅ |
| GET /:courseId | ❌ | ✅ | ✅ | ✅ |
| PUT /:courseId/progress | ❌ | ✅ | ✅ | ✅ |
| GET /course/:courseId/enrollees | ❌ | ❌ | ✅ (own) | ✅ |
| DELETE /:courseId | ❌ | ✅ | ✅ | ✅ |

---

## Use Cases

### Use Case 1: Student Enrolls in Course

```bash
# 1. Register as student
POST /api/auth/register
{
  "name": "John Student",
  "email": "john@example.com",
  "password": "learn123",
  "role": "student"
}
# Response: token

# 2. Browse published courses
GET /api/courses
# Response: Get list of courses

# 3. Enroll in course
POST /api/enrollments/enroll
Authorization: Bearer <token>
{
  "courseId": "507f1f77bcf86cd799439011"
}
# Response: Enrollment created

# 4. View my enrolled courses
GET /api/enrollments/my-courses
Authorization: Bearer <token>
# Response: List of enrolled courses
```

### Use Case 2: Student Tracks Progress

```bash
# 1. Student watching lessons and updates progress
PUT /api/enrollments/<courseId>/progress
Authorization: Bearer <token>
{
  "progress": 25
}
# Response: Progress updated to 25%

# 2. Student continues learning, updates progress again
PUT /api/enrollments/<courseId>/progress
Authorization: Bearer <token>
{
  "progress": 75
}
# Response: Progress updated to 75%

# 3. Student finishes course
PUT /api/enrollments/<courseId>/progress
Authorization: Bearer <token>
{
  "progress": 100,
  "completed": true
}
# Response: Progress 100%, completed: true, completedAt set
```

### Use Case 3: Instructor Monitors Enrollments

```bash
# 1. Instructor creates course
POST /api/courses
Authorization: Bearer <instructor_token>
{
  "title": "JavaScript Course",
  ...
}

# 2. Publish course
PUT /api/courses/<courseId>
Authorization: Bearer <instructor_token>
{
  "isPublished": true
}

# 3. Multiple students enroll
POST /api/enrollments/enroll
Authorization: Bearer <student1_token>
{ "courseId": "<courseId>" }

POST /api/enrollments/enroll
Authorization: Bearer <student2_token>
{ "courseId": "<courseId>" }

# 4. Instructor views enrollees
GET /api/enrollments/course/<courseId>/enrollees
Authorization: Bearer <instructor_token>
# Response: List of all enrolled students with progress
```

---

## Error Responses

### 400 Bad Request - Missing Fields
```json
{
  "error": "Please provide courseId"
}
```

### 400 Bad Request - Already Enrolled
```json
{
  "error": "You are already enrolled in this course"
}
```

### 400 Bad Request - Invalid Progress
```json
{
  "error": "Please provide valid progress (0-100)"
}
```

### 401 Unauthorized - Missing Token
```json
{
  "error": "Access token required"
}
```

### 403 Forbidden - Wrong Role
```json
{
  "error": "Access denied. Required role(s): student"
}
```

### 403 Forbidden - Not Instructor
```json
{
  "error": "Only the course instructor can view enrollees"
}
```

### 404 Not Found - Course Not Found
```json
{
  "error": "Course not found"
}
```

### 404 Not Found - Enrollment Not Found
```json
{
  "error": "Enrollment not found"
}
```

---

## Data Integrity

### Unique Enrollment
- Cannot enroll in the same course twice
- Enforced by MongoDB unique index: `{ user: 1, course: 1 }`

### Automatic Student Assignment
- When student enrolls, they're automatically added to `course.students` array
- When student unenrolls, they're removed from `course.students` array

### Progress Tracking
- Progress is always 0-100 percentage
- Completion auto-detected at 100% progress
- `completedAt` timestamp set automatically on completion
- `lastAccessedAt` updated on each progress update

---

## Progress Tracking Strategy

### Option 1: Percentage-Based
```javascript
// Track overall course completion percentage
{ "progress": 45 }  // 45% complete
```

### Option 2: Time-Based
```javascript
// Could extend to track minutes watched
{ "progress": 25, "minutesWatched": 120 }
```

### Option 3: Lesson-Based
```javascript
// Could track completed lessons
{ "progress": 33, "lessonsCompleted": 5 }
```

**Current Implementation:** Percentage-based (0-100)

---

## Integration with Course System

### Course Student Array
- Students array on Course model tracks enrolled users
- Updated automatically when enrollment is created/deleted
- Used to get course.students count

### Relationship Flow
```
Course
  ↓
Enrollment ← Student enrolls
  ↓
Student (User)
```

---

## Best Practices

1. **Update Progress Regularly**
   - Call progress update after each lesson/lesson segment
   - Helps track engagement and completion

2. **Set Progress to 100 on Completion**
   - Automatic completion detection triggers
   - Certificate generation can be based on completion

3. **Handle Unenrollment**
   - Allow students to unenroll at any time
   - Clean removal maintains data integrity

4. **Monitor Enrollee Progress**
   - Instructors can see who's progressing
   - Identify struggling students

5. **Respect Unique Enrollments**
   - System prevents duplicate enrollments
   - Re-enrollment not needed after unenroll

---

## Future Enhancements

- [ ] Student rating/review after course completion
- [ ] Certificate generation on completion
- [ ] Progress notifications/reminders
- [ ] Enrollment status (active, paused, completed, dropped)
- [ ] Access expiration dates
- [ ] Refund policy tracking
- [ ] Lesson-level progress tracking
- [ ] Quiz scores per lesson
- [ ] Time spent tracking
- [ ] Peak learning time analytics

---

## Testing

See [ENROLLMENT_TESTING.md](ENROLLMENT_TESTING.md) for comprehensive testing examples.

### Quick Test Flow

```bash
# 1. Register student
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Student","email":"student@ex.com","password":"test123","role":"student"}'

# 2. Get token from response

# 3. Enroll in course
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"courseId":"<COURSE_ID>"}'

# 4. View enrolled courses
curl -X GET http://localhost:5000/api/enrollments/my-courses \
  -H "Authorization: Bearer <TOKEN>"

# 5. Update progress
curl -X PUT http://localhost:5000/api/enrollments/<COURSE_ID>/progress \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"progress":50}'

# 6. Get enrollees (as instructor)
curl -X GET http://localhost:5000/api/enrollments/course/<COURSE_ID>/enrollees \
  -H "Authorization: Bearer <INSTRUCTOR_TOKEN>"
```

---

## API Summary

| Method | Endpoint | Auth | Role | Purpose |
|--------|----------|------|------|---------|
| POST | /api/enrollments/enroll | ✅ | Student | Enroll in course |
| GET | /api/enrollments/my-courses | ✅ | Any | Get my courses |
| GET | /api/enrollments/:courseId | ✅ | Any | Get enrollment details |
| PUT | /api/enrollments/:courseId/progress | ✅ | Any | Update progress |
| GET | /api/enrollments/course/:courseId/enrollees | ✅ | Instructor | View enrollees |
| DELETE | /api/enrollments/:courseId | ✅ | Any | Unenroll |

**Total: 6 API Endpoints**
