# Course System - Quick Reference

## What Was Implemented

### ✅ Three Models Created
1. **Course** (Updated) - title, description, category, instructor, level, price, thumbnail, isPublished, students
2. **Section** (New) - course, title, description, order
3. **Lesson** (New) - section, title, description, videoUrl, duration, order, isPublished, thumbnail

### ✅ Authorization System
- **Role-Based**: Only instructors/admins can manage courses
- **Ownership-Based**: Only course instructor can modify their own courses, sections, and lessons
- **Deep-Level**: Validates ownership through entire hierarchy (lesson → section → course → instructor)

### ✅ Complete API
- **5 Route Files**: authRoutes, userRoutes, courseRoutes, sectionRoutes, lessonRoutes
- **5 Controllers**: authController, userController, courseController, sectionController, lessonController
- **30+ Endpoints**: Full CRUD for courses, sections, and lessons

### ✅ Documentation
- [COURSE_SYSTEM.md](COURSE_SYSTEM.md) - Full API documentation
- [COURSE_TESTING.md](COURSE_TESTING.md) - Testing guide with examples
- [COURSE_IMPLEMENTATION.md](COURSE_IMPLEMENTATION.md) - Implementation details
- [README.md](README.md) - Project overview

## Quick API Reference

### Public Endpoints (No Auth Required)
```
GET  /api/courses                        # Get all published courses
GET  /api/courses/:id                    # Get course details
GET  /api/sections/course/:courseId      # Get course sections
GET  /api/lessons/section/:sectionId     # Get section lessons
GET  /api/lessons/:lessonId              # Get lesson details
```

### Instructor Endpoints (Auth + Instructor/Admin Role)
```
POST /api/courses                        # Create course
POST /api/sections                       # Create section
POST /api/lessons                        # Create lesson
```

### Instructor Owns Resource (Auth + Ownership Check)
```
PUT    /api/courses/:id                  # Update course
PUT    /api/sections/:sectionId          # Update section
PUT    /api/lessons/:lessonId            # Update lesson
DELETE /api/courses/:id                  # Delete course
DELETE /api/sections/:sectionId          # Delete section
DELETE /api/lessons/:lessonId            # Delete lesson
```

## Sample Workflow

### 1. Instructor Creates Course
```bash
POST /api/courses
Authorization: Bearer <instructor_token>
{
  "title": "JavaScript 101",
  "description": "Learn JavaScript",
  "category": "informatique",
  "subcategorySlug": "dev-web",
  "level": "beginner",
  "price": 49.99,
  "thumbnail": "https://ex.com/thumb.jpg"
}
```
Returns: `course._id`

### 2. Add Section to Course
```bash
POST /api/sections
Authorization: Bearer <instructor_token>
{
  "courseId": "<course_id>",
  "title": "Basics",
  "description": "Learn basics",
  "order": 1
}
```
Returns: `section._id`

### 3. Add Lesson to Section
```bash
POST /api/lessons
Authorization: Bearer <instructor_token>
{
  "sectionId": "<section_id>",
  "title": "Variables",
  "videoUrl": "https://videos.com/var.mp4",
  "duration": 20,
  "order": 1,
  "isPublished": true
}
```
Returns: `lesson._id`

### 4. Publish Course
```bash
PUT /api/courses/<course_id>
Authorization: Bearer <instructor_token>
{
  "isPublished": true
}
```

### 5. Student Views Course (Public - No Auth)
```bash
GET /api/courses/<course_id>            # Get course
GET /api/sections/course/<course_id>    # Get sections
GET /api/lessons/section/<section_id>   # Get lessons
GET /api/lessons/<lesson_id>            # Get lesson details
```

## Directory Structure

```
c:\SGF\
├── models/
│   ├── User.js
│   ├── Course.js          ✨ Updated (thumbnail field)
│   ├── Section.js         ✨ New
│   └── Lesson.js          ✨ New
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── courseController.js ✨ Updated (authorization)
│   ├── sectionController.js ✨ New
│   └── lessonController.js  ✨ New
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── courseRoutes.js     ✨ Updated
│   ├── sectionRoutes.js    ✨ New
│   └── lessonRoutes.js     ✨ New
├── middleware/
│   ├── auth.js
│   ├── roleMiddleware.js
│   └── errorHandler.js
├── server.js              ✨ Updated (new routes mounted)
├── COURSE_SYSTEM.md       ✨ New - Complete documentation
├── COURSE_TESTING.md      ✨ New - Testing guide
├── COURSE_IMPLEMENTATION.md ✨ New - Implementation summary
└── README.md              ✨ Updated - Added course info
```

## Authorization Matrix

| Operation | Student | Instructor (Own) | Instructor (Other) | Admin |
|-----------|---------|------------------|--------------------|-------|
| View courses | ✅ | ✅ | ✅ | ✅ |
| Create course | ❌ | ✅ | ✅ | ✅ |
| Update own course | ❌ | ✅ | ❌ | ❌ |
| Delete own course | ❌ | ✅ | ❌ | ❌ |
| Create sections | ❌ | ✅ | ✅ | ✅ |
| Edit own sections | ❌ | ✅ | ❌ | ❌ |
| Create lessons | ❌ | ✅ | ✅ | ✅ |
| Edit own lessons | ❌ | ✅ | ❌ | ❌ |

## Error Responses

### 403 Forbidden - Not Instructor
```json
{
  "error": "Access denied. Required role(s): instructor, admin"
}
```

### 403 Forbidden - Not Owner
```json
{
  "error": "Only the course instructor can update this course"
}
```

### 400 Bad Request - Missing Fields
```json
{
  "error": "Please provide courseId and title"
}
```

### 404 Not Found
```json
{
  "error": "Course not found"
}
```

## Key Features

✅ **Three-tier course hierarchy**: Course → Sections → Lessons  
✅ **Multi-level authorization**: Role + ownership checks  
✅ **Instructor control**: Full management of own courses  
✅ **Student access**: Browse published courses publicly  
✅ **Video management**: URL storage and duration tracking  
✅ **Publication workflow**: Unpublished courses stay private  
✅ **Flexible ordering**: Maintain section/lesson sequence  
✅ **Timestamps**: Complete audit trail  
✅ **Field validation**: Required fields enforced  
✅ **Error handling**: Clear error messages  

## Testing

### Quick Test (Postman)
1. Register instructor → Get token
2. POST /api/courses → Get course_id
3. POST /api/sections with course_id → Get section_id
4. POST /api/lessons with section_id → Get lesson_id
5. PUT /api/courses/:id with isPublished: true
6. GET /api/courses/:id (public - no auth)
7. GET /api/sections/course/:courseId
8. GET /api/lessons/:lessonId

### Authorization Test
1. Create course as instructor
2. Try to UPDATE others' course → 403 error
3. Try to DELETE others' course → 403 error
4. Try to create section as student → 403 error

See [COURSE_TESTING.md](COURSE_TESTING.md) for detailed examples.

## What's Next

1. **Enrollment System**: Track student enrollment
2. **Progress Tracking**: Monitor lesson completion
3. **Ratings**: Course and lesson ratings
4. **Comments**: Student comments on lessons
5. **Certificates**: Generate completion certificates
6. **Analytics**: Track course metrics
7. **Quizzes**: Add assessment support

## Files to Review

| File | Purpose |
|------|---------|
| [COURSE_SYSTEM.md](COURSE_SYSTEM.md) | API documentation |
| [COURSE_TESTING.md](COURSE_TESTING.md) | Testing examples |
| [COURSE_IMPLEMENTATION.md](COURSE_IMPLEMENTATION.md) | Implementation details |
| [README.md](README.md) | Project overview |
| [models/Course.js](models/Course.js) | Course model |
| [models/Section.js](models/Section.js) | Section model |
| [models/Lesson.js](models/Lesson.js) | Lesson model |

## Database Structure

### Course Collection
```json
{
  "_id": ObjectId,
  "title": "JavaScript 101",
  "description": "...",
  "instructor": ObjectId,
  "category": "Programming",
  "level": "beginner",
  "price": 49.99,
  "thumbnail": "https://...",
  "isPublished": true,
  "students": [ObjectId, ObjectId],
  "createdAt": Date,
  "updatedAt": Date
}
```

### Section Collection
```json
{
  "_id": ObjectId,
  "course": ObjectId,
  "title": "Basics",
  "description": "...",
  "order": 1,
  "createdAt": Date,
  "updatedAt": Date
}
```

### Lesson Collection
```json
{
  "_id": ObjectId,
  "section": ObjectId,
  "title": "Variables",
  "description": "...",
  "videoUrl": "https://...",
  "duration": 20,
  "order": 1,
  "isPublished": true,
  "thumbnail": "https://...",
  "createdAt": Date,
  "updatedAt": Date
}
```

## Performance Tips

- Add MongoDB indexes on: `instructor`, `course`, `section`, `order`
- Cache published courses list (TTL: 5 minutes)
- Use selective population (don't populate all fields)
- Add pagination for large lists
- Optimize video delivery with CDN

---

**Status**: ✅ Complete and Production-Ready

For detailed documentation, see the comprehensive guide files above.
