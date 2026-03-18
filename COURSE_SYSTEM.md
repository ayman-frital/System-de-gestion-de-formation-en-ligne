# Course System Documentation

This document explains the comprehensive Course system with Sections and Lessons for the MERN Learning Management System.

## Overview

The course system consists of three hierarchical models:

```
Course
├── Sections (multiple)
│   └── Lessons (multiple per section)
```

**Access Control:**
- Only instructors can create, edit, and delete their own courses
- Only instructors can create sections in their courses
- Only instructors can add lessons to sections in their courses
- Students can view published courses and their content

## Models

### Course Model

**File:** `models/Course.js`

**Fields:**
```javascript
{
  title: String (required),
  description: String (required),
  category: String (required),
  subcategorySlug: String (nullable),
  instructor: ObjectId (ref: User, required),
  level: String (enum: beginner/intermediate/advanced, default: beginner),
  price: Number (default: 0),
  thumbnail: String (nullable),
  isPublished: Boolean (default: false),
  students: [ObjectId] (ref: User),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

### Section Model

**File:** `models/Section.js`

**Fields:**
```javascript
{
  course: ObjectId (ref: Course, required),
  title: String (required),
  description: String (nullable),
  order: Number (required, default: 0),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

### Lesson Model

**File:** `models/Lesson.js`

**Fields:**
```javascript
{
  section: ObjectId (ref: Section, required),
  title: String (required),
  description: String (nullable),
  videoUrl: String (required),
  duration: Number (in minutes, default: 0),
  order: Number (required, default: 0),
  isPublished: Boolean (default: false),
  thumbnail: String (nullable),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

## API Endpoints

### Course Endpoints

#### Get All Published Courses (Public)
```http
GET /api/courses
```

**Response:**
```json
{
  "courses": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Advanced JavaScript",
      "description": "Master advanced JS concepts",
      "category": "informatique",
      "subcategorySlug": "dev-web",
      "level": "advanced",
      "price": 49.99,
      "thumbnail": "https://example.com/thumb.jpg",
      "instructor": {
        "_id": "507f1f77bcf86cd799439012",
        "name": "John Doe",
        "email": "john@example.com"
      },
      "isPublished": true,
      "createdAt": "2026-03-17T10:00:00Z"
    }
  ]
}
```

#### Get Course By ID (Public)
```http
GET /api/courses/:id
```

**Response:** Single course object with populated instructor and students

#### Create Course (Instructor/Admin)
```http
POST /api/courses
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Web Development 101",
  "description": "Learn web development from scratch",
  "category": "informatique",
  "subcategorySlug": "dev-web",
  "level": "beginner",
  "price": 29.99,
  "thumbnail": "https://example.com/thumb.jpg"
}
```

**Response:**
```json
{
  "message": "Course created successfully",
  "course": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Web Development 101",
    "description": "Learn web development from scratch",
    "category": "informatique",
    "subcategorySlug": "dev-web",
    "level": "beginner",
    "price": 29.99,
    "thumbnail": "https://example.com/thumb.jpg",
    "instructor": "507f1f77bcf86cd799439012",
    "isPublished": false,
    "students": []
  }
}
```

#### Update Course (Instructor Only)
```http
PUT /api/courses/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Web Development 101 - Updated",
  "price": 39.99,
  "isPublished": true
}
```

**Authorization:** Only course instructor can update

**Allowed Fields:**
- title
- description
- category
- level
- price
- thumbnail
- isPublished

#### Delete Course (Instructor Only)
```http
DELETE /api/courses/:id
Authorization: Bearer <token>
```

**Authorization:** Only course instructor can delete

**Response:**
```json
{
  "message": "Course deleted successfully"
}
```

### Section Endpoints

#### Get All Sections for a Course (Public)
```http
GET /api/sections/course/:courseId
```

**Response:**
```json
{
  "sections": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "course": "507f1f77bcf86cd799439011",
      "title": "Getting Started",
      "description": "Introduction to web development",
      "order": 1,
      "createdAt": "2026-03-17T10:00:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439014",
      "course": "507f1f77bcf86cd799439011",
      "title": "HTML Basics",
      "description": "Learn HTML fundamentals",
      "order": 2,
      "createdAt": "2026-03-17T10:05:00Z"
    }
  ]
}
```

#### Create Section (Instructor Only)
```http
POST /api/sections
Authorization: Bearer <token>
Content-Type: application/json

{
  "courseId": "507f1f77bcf86cd799439011",
  "title": "CSS Fundamentals",
  "description": "Learn CSS styling",
  "order": 3
}
```

**Response:**
```json
{
  "message": "Section created successfully",
  "section": {
    "_id": "507f1f77bcf86cd799439015",
    "course": "507f1f77bcf86cd799439011",
    "title": "CSS Fundamentals",
    "description": "Learn CSS styling",
    "order": 3,
    "createdAt": "2026-03-17T10:10:00Z"
  }
}
```

#### Update Section (Instructor Only)
```http
PUT /api/sections/:sectionId
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "CSS Fundamentals - Advanced",
  "order": 2
}
```

**Authorization:** Only course instructor can update

#### Delete Section (Instructor Only)
```http
DELETE /api/sections/:sectionId
Authorization: Bearer <token>
```

**Authorization:** Only course instructor can delete

### Lesson Endpoints

#### Get All Lessons in a Section (Public)
```http
GET /api/lessons/section/:sectionId
```

**Response:**
```json
{
  "lessons": [
    {
      "_id": "507f1f77bcf86cd799439016",
      "section": "507f1f77bcf86cd799439013",
      "title": "What is Web Development?",
      "description": "Introduction video",
      "videoUrl": "https://example.com/video1.mp4",
      "duration": 10,
      "order": 1,
      "isPublished": true,
      "thumbnail": "https://example.com/thumb1.jpg",
      "createdAt": "2026-03-17T10:00:00Z"
    }
  ]
}
```

#### Get Lesson By ID (Public)
```http
GET /api/lessons/:lessonId
```

**Response:**
```json
{
  "lesson": {
    "_id": "507f1f77bcf86cd799439016",
    "section": {
      "_id": "507f1f77bcf86cd799439013",
      "course": "507f1f77bcf86cd799439011",
      "title": "Getting Started",
      "order": 1
    },
    "title": "What is Web Development?",
    "description": "Introduction video",
    "videoUrl": "https://example.com/video1.mp4",
    "duration": 10,
    "order": 1,
    "isPublished": true,
    "thumbnail": "https://example.com/thumb1.jpg",
    "createdAt": "2026-03-17T10:00:00Z"
  }
}
```

#### Create Lesson (Instructor Only)
```http
POST /api/lessons
Authorization: Bearer <token>
Content-Type: application/json

{
  "sectionId": "507f1f77bcf86cd799439013",
  "title": "Setting Up Your Environment",
  "description": "Learn how to set up your development environment",
  "videoUrl": "https://example.com/video2.mp4",
  "duration": 15,
  "order": 2,
  "isPublished": false,
  "thumbnail": "https://example.com/thumb2.jpg"
}
```

**Response:**
```json
{
  "message": "Lesson created successfully",
  "lesson": {
    "_id": "507f1f77bcf86cd799439017",
    "section": "507f1f77bcf86cd799439013",
    "title": "Setting Up Your Environment",
    "description": "Learn how to set up your development environment",
    "videoUrl": "https://example.com/video2.mp4",
    "duration": 15,
    "order": 2,
    "isPublished": false,
    "thumbnail": "https://example.com/thumb2.jpg",
    "createdAt": "2026-03-17T10:05:00Z"
  }
}
```

#### Update Lesson (Instructor Only)
```http
PUT /api/lessons/:lessonId
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Setting Up Your Environment - Updated",
  "duration": 18,
  "isPublished": true
}
```

**Authorization:** Only course instructor can update

#### Delete Lesson (Instructor Only)
```http
DELETE /api/lessons/:lessonId
Authorization: Bearer <token>
```

**Authorization:** Only course instructor can delete

**Response:**
```json
{
  "message": "Lesson deleted successfully"
}
```

## Complete Workflow Example

### 1. Register as Instructor
```bash
POST /api/auth/register
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "password": "teacher123",
  "role": "instructor"
}
# Returns: token1
```

### 2. Create a Course
```bash
POST /api/courses
Authorization: Bearer token1
{
  "title": "JavaScript Mastery",
  "description": "Complete JavaScript course",
  "category": "Programming",
  "level": "intermediate",
  "price": 49.99,
  "thumbnail": "https://example.com/js-course.jpg"
}
# Returns: course_id
```

### 3. Create Sections
```bash
POST /api/sections
Authorization: Bearer token1
{
  "courseId": "course_id",
  "title": "JavaScript Basics",
  "description": "Learn JavaScript fundamentals",
  "order": 1
}
# Returns: section1_id

POST /api/sections
Authorization: Bearer token1
{
  "courseId": "course_id",
  "title": "Advanced JavaScript",
  "description": "Master advanced concepts",
  "order": 2
}
# Returns: section2_id
```

### 4. Add Lessons to Sections
```bash
POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section1_id",
  "title": "Variables and Data Types",
  "videoUrl": "https://video.example.com/lesson1.mp4",
  "duration": 20,
  "order": 1,
  "isPublished": true
}

POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section1_id",
  "title": "Functions and Scope",
  "videoUrl": "https://video.example.com/lesson2.mp4",
  "duration": 25,
  "order": 2,
  "isPublished": true
}
```

### 5. Publish Course
```bash
PUT /api/courses/course_id
Authorization: Bearer token1
{
  "isPublished": true
}
```

### 6. Students View Course
```bash
# No authentication required for public courses
GET /api/courses/course_id
# Returns full course with sections populated

GET /api/sections/course/course_id
# Returns all sections for the course

GET /api/lessons/section/section1_id
# Returns all lessons in the section

GET /api/lessons/lesson1_id
# Returns lesson details
```

## Access Control Matrix

| Endpoint | Public | Student | Instructor (Own) | Instructor (Other) | Admin |
|----------|--------|---------|------------------|--------------------|-------|
| GET /courses | ✅ | ✅ | ✅ | ✅ | ✅ |
| GET /courses/:id | ✅ | ✅ | ✅ | ✅ | ✅ |
| POST /courses | ❌ | ❌ | ✅ | ✅ | ✅ |
| PUT /courses/:id | ❌ | ❌ | ✅ | ❌ | ❌ |
| DELETE /courses/:id | ❌ | ❌ | ✅ | ❌ | ❌ |
| GET /sections/course/:id | ✅ | ✅ | ✅ | ✅ | ✅ |
| POST /sections | ❌ | ❌ | ✅ | ✅ | ✅ |
| PUT /sections/:id | ❌ | ❌ | ✅ | ❌ | ❌ |
| DELETE /sections/:id | ❌ | ❌ | ✅ | ❌ | ❌ |
| GET /lessons/section/:id | ✅ | ✅ | ✅ | ✅ | ✅ |
| GET /lessons/:id | ✅ | ✅ | ✅ | ✅ | ✅ |
| POST /lessons | ❌ | ❌ | ✅ | ✅ | ✅ |
| PUT /lessons/:id | ❌ | ❌ | ✅ | ❌ | ❌ |
| DELETE /lessons/:id | ❌ | ❌ | ✅ | ❌ | ❌ |

**Notes:**
- ✅ = Access allowed
- ❌ = Access denied (403 Forbidden)
- *Own = Instructor owns the course/section/lesson
- *Other = Different instructor's course

## Error Responses

### 400 Bad Request - Missing Required Fields
```json
{
  "error": "Please provide courseId and title"
}
```

### 401 Unauthorized - Missing Token
```json
{
  "error": "Access token required"
}
```

### 403 Forbidden - Not Course Instructor
```json
{
  "error": "Only the course instructor can create sections"
}
```

### 404 Not Found
```json
{
  "error": "Course not found"
}
```

### 403 Forbidden - Wrong Role
```json
{
  "error": "Access denied. Required role(s): instructor, admin"
}
```

## Data Structure Summary

### Course Hierarchy
```
Course (507f1f77bcf86cd799439011)
├── Section 1 (507f1f77bcf86cd799439013) - order: 1
│   ├── Lesson 1 (507f1f77bcf86cd799439016) - order: 1
│   └── Lesson 2 (507f1f77bcf86cd799439017) - order: 2
├── Section 2 (507f1f77bcf86cd799439014) - order: 2
│   ├── Lesson 1 (507f1f77bcf86cd799439018) - order: 1
│   └── Lesson 2 (507f1f77bcf86cd799439019) - order: 2
└── Section 3 (507f1f77bcf86cd799439015) - order: 3
    └── Lesson 1 (507f1f77bcf86cd799439020) - order: 1
```

## Best Practices

1. **Ordering**: Use `order` field to maintain section/lesson sequence
2. **Publishing**: Set `isPublished: false` initially, publish when ready
3. **Thumbnails**: Provide thumbnails for better UI experience
4. **Video URLs**: Use reliable video hosting (YouTube, Vimeo, etc.)
5. **Durations**: Set accurate lesson durations for student progress tracking
6. **Hierarchy**: Always create sections before lessons
7. **Authorization**: System automatically validates instructor ownership

## Testing

See [COURSE_TESTING.md](COURSE_TESTING.md) for complete testing examples with cURL and Postman.

## Performance Considerations

- Sections and lessons are populated on-demand
- Use `.populate()` for instructor information
- Consider pagination for large course lists
- Cache published course data for better performance
- Index frequently searched fields (courseId, order)

## Future Enhancements

- [ ] Comments and ratings on courses/lessons
- [ ] Student progress tracking
- [ ] Course completion certificates
- [ ] Quiz/assignments support
- [ ] Resource attachments per lesson
- [ ] Bulk import of courses
- [ ] Course templates
