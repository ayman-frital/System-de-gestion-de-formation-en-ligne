// Course System Testing Examples
// Test these endpoints with curl or Postman

// ============================================
// COURSE TESTING
// ============================================

// 1. Get All Published Courses (Public - No Auth)
GET http://localhost:5000/api/courses

// Response:
// {
//   "courses": [
//     {
//       "_id": "...",
//       "title": "JavaScript Mastery",
//       "description": "...",
//       "category": "Programming",
//       "level": "intermediate",
//       "price": 49.99,
//       "thumbnail": "https://example.com/thumb.jpg",
//       "instructor": { "name": "Jane Smith", "email": "jane@example.com" },
//       "isPublished": true,
//       "students": [...],
//       "createdAt": "2026-03-17T10:00:00Z"
//     }
//   ]
// }

// 2. Get Course By ID (Public - No Auth)
GET http://localhost:5000/api/courses/<COURSE_ID>

// 3. Create Course (Instructor/Admin Only)
POST http://localhost:5000/api/courses
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "JavaScript Mastery",
  "description": "Complete JavaScript course from beginner to advanced",
  "category": "Programming",
  "level": "intermediate",
  "price": 49.99,
  "thumbnail": "https://example.com/js-course.jpg"
}

// Response:
// {
//   "message": "Course created successfully",
//   "course": {
//     "_id": "507f1f77bcf86cd799439011",
//     "title": "JavaScript Mastery",
//     ...
//   }
// }

// 4. Update Course (Instructor Only - Must Own Course)
PUT http://localhost:5000/api/courses/<COURSE_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "JavaScript Mastery - Updated",
  "price": 59.99,
  "isPublished": true,
  "level": "advanced"
}

// Allowed fields for update:
// - title
// - description
// - category
// - level
// - price
// - thumbnail
// - isPublished

// 5. Delete Course (Instructor Only - Must Own Course)
DELETE http://localhost:5000/api/courses/<COURSE_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>

// Error responses:
// If student tries to update/delete:
// {
//   "error": "Only the course instructor can update this course"
// }

// ============================================
// SECTION TESTING
// ============================================

// 6. Get All Sections for a Course (Public - No Auth)
GET http://localhost:5000/api/sections/course/<COURSE_ID>

// Response:
// {
//   "sections": [
//     {
//       "_id": "507f1f77bcf86cd799439013",
//       "course": "507f1f77bcf86cd799439011",
//       "title": "JavaScript Basics",
//       "description": "Learn JavaScript fundamentals",
//       "order": 1,
//       "createdAt": "2026-03-17T10:00:00Z"
//     },
//     {
//       "_id": "507f1f77bcf86cd799439014",
//       "course": "507f1f77bcf86cd799439011",
//       "title": "Advanced JavaScript",
//       "description": "Master advanced concepts",
//       "order": 2,
//       "createdAt": "2026-03-17T10:05:00Z"
//     }
//   ]
// }

// 7. Create Section (Instructor Only - Must Own Course)
POST http://localhost:5000/api/sections
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "courseId": "507f1f77bcf86cd799439011",
  "title": "JavaScript Basics",
  "description": "Learn JavaScript fundamentals",
  "order": 1
}

// Response:
// {
//   "message": "Section created successfully",
//   "section": {
//     "_id": "507f1f77bcf86cd799439013",
//     "course": "507f1f77bcf86cd799439011",
//     "title": "JavaScript Basics",
//     ...
//   }
// }

// 8. Create Another Section
POST http://localhost:5000/api/sections
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "courseId": "507f1f77bcf86cd799439011",
  "title": "Advanced JavaScript",
  "description": "Master advanced concepts",
  "order": 2
}

// Returns section2_id

// 9. Update Section (Instructor Only)
PUT http://localhost:5000/api/sections/<SECTION_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "Advanced JavaScript - Updated",
  "description": "Updated description",
  "order": 2
}

// 10. Delete Section (Instructor Only)
DELETE http://localhost:5000/api/sections/<SECTION_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>

// ============================================
// LESSON TESTING
// ============================================

// 11. Get All Lessons in a Section (Public - No Auth)
GET http://localhost:5000/api/lessons/section/<SECTION_ID>

// Response:
// {
//   "lessons": [
//     {
//       "_id": "507f1f77bcf86cd799439016",
//       "section": "507f1f77bcf86cd799439013",
//       "title": "Variables and Data Types",
//       "description": "Learn about variables and data types",
//       "videoUrl": "https://video.example.com/lesson1.mp4",
//       "duration": 20,
//       "order": 1,
//       "isPublished": true,
//       "thumbnail": "https://example.com/thumb1.jpg",
//       "createdAt": "2026-03-17T10:00:00Z"
//     }
//   ]
// }

// 12. Get Lesson by ID (Public - No Auth)
GET http://localhost:5000/api/lessons/<LESSON_ID>

// Response includes section and course info via population

// 13. Create Lesson (Instructor Only - Must Own Course)
POST http://localhost:5000/api/lessons
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "sectionId": "507f1f77bcf86cd799439013",
  "title": "Variables and Data Types",
  "description": "Learn about variables and data types",
  "videoUrl": "https://video.example.com/lesson1.mp4",
  "duration": 20,
  "order": 1,
  "isPublished": true,
  "thumbnail": "https://example.com/thumb1.jpg"
}

// Response:
// {
//   "message": "Lesson created successfully",
//   "lesson": {
//     "_id": "507f1f77bcf86cd799439016",
//     ...
//   }
// }

// 14. Create Another Lesson in Same Section
POST http://localhost:5000/api/lessons
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "sectionId": "507f1f77bcf86cd799439013",
  "title": "Functions and Scope",
  "description": "Understand JavaScript functions and scope",
  "videoUrl": "https://video.example.com/lesson2.mp4",
  "duration": 25,
  "order": 2,
  "isPublished": true,
  "thumbnail": "https://example.com/thumb2.jpg"
}

// 15. Create Lesson in Second Section
POST http://localhost:5000/api/lessons
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "sectionId": "507f1f77bcf86cd799439014",
  "title": "Closures and Higher-Order Functions",
  "description": "Master advanced function concepts",
  "videoUrl": "https://video.example.com/lesson3.mp4",
  "duration": 30,
  "order": 1,
  "isPublished": true,
  "thumbnail": "https://example.com/thumb3.jpg"
}

// 16. Update Lesson (Instructor Only)
PUT http://localhost:5000/api/lessons/<LESSON_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "Variables and Data Types - Updated",
  "duration": 22,
  "isPublished": true
}

// 17. Delete Lesson (Instructor Only)
DELETE http://localhost:5000/api/lessons/<LESSON_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>

// ============================================
// AUTHORIZATION TESTING
// ============================================

// 18. Try to Update Someone Else's Course (Should Fail)
PUT http://localhost:5000/api/courses/<OTHER_INSTRUCTOR_COURSE>
Authorization: Bearer <YOUR_INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "Hijacked Course"
}

// Response (403):
// {
//   "error": "Only the course instructor can update this course"
// }

// 19. Try to Create Section in Someone Else's Course (Should Fail)
POST http://localhost:5000/api/sections
Authorization: Bearer <YOUR_INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "courseId": "<OTHER_INSTRUCTOR_COURSE>",
  "title": "Hijacked Section"
}

// Response (403):
// {
//   "error": "Only the course instructor can create sections"
// }

// 20. Student Tries to Create Course (Should Fail)
POST http://localhost:5000/api/courses
Authorization: Bearer <STUDENT_TOKEN>
Content-Type: application/json

{
  "title": "Student Course"
}

// Response (403):
// {
//   "error": "Access denied. Required role(s): instructor, admin"
// }

// ============================================
// COMPLETE WORKFLOW
// ============================================

// STEP 1: Register as Instructor
POST /api/auth/register
{
  "name": "Professor Smith",
  "email": "prof@example.com",
  "password": "teach123",
  "role": "instructor"
}
// Get token1

// STEP 2: Create Course
POST /api/courses
Authorization: Bearer token1
{
  "title": "Web Development Bootcamp",
  "description": "Complete web development course",
  "category": "Programming",
  "level": "intermediate",
  "price": 99.99,
  "thumbnail": "https://example.com/webdev.jpg"
}
// Get course_id

// STEP 3: Create Section 1
POST /api/sections
Authorization: Bearer token1
{
  "courseId": "course_id",
  "title": "Frontend Basics",
  "description": "HTML, CSS, JavaScript fundamentals",
  "order": 1
}
// Get section1_id

// STEP 4: Create Section 2
POST /api/sections
Authorization: Bearer token1
{
  "courseId": "course_id",
  "title": "Advanced Frontend",
  "description": "React and Modern JavaScript",
  "order": 2
}
// Get section2_id

// STEP 5: Add Lessons to Section 1
POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section1_id",
  "title": "HTML Introduction",
  "videoUrl": "https://videos.example.com/html-intro.mp4",
  "duration": 15,
  "order": 1,
  "isPublished": true
}

POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section1_id",
  "title": "CSS Styling",
  "videoUrl": "https://videos.example.com/css-styling.mp4",
  "duration": 20,
  "order": 2,
  "isPublished": true
}

POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section1_id",
  "title": "JavaScript Basics",
  "videoUrl": "https://videos.example.com/js-basics.mp4",
  "duration": 25,
  "order": 3,
  "isPublished": true
}

// STEP 6: Add Lessons to Section 2
POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section2_id",
  "title": "React Components",
  "videoUrl": "https://videos.example.com/react-components.mp4",
  "duration": 30,
  "order": 1,
  "isPublished": true
}

POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section2_id",
  "title": "State and Props",
  "videoUrl": "https://videos.example.com/state-props.mp4",
  "duration": 35,
  "order": 2,
  "isPublished": true
}

// STEP 7: Publish Course
PUT /api/courses/course_id
Authorization: Bearer token1
{
  "isPublished": true
}

// STEP 8: Register as Student
POST /api/auth/register
{
  "name": "John Student",
  "email": "student@example.com",
  "password": "learn123",
  "role": "student"
}
// Get student_token

// STEP 9: Student Views Course (Public - No Auth Required)
GET /api/courses/course_id
// Returns course details

// STEP 10: Student Views Sections
GET /api/sections/course/course_id
// Returns list of sections

// STEP 11: Student Views Lessons in Section
GET /api/lessons/section/section1_id
// Returns list of lessons

// STEP 12: Student Watches Lesson
GET /api/lessons/lesson1_id
// Returns full lesson details including video URL

// ============================================
// ERROR SCENARIOS
// ============================================

// Error 1: Creating section without courseId
POST /api/sections
Authorization: Bearer token1
{
  "title": "Section Without Course"
}
// Response: { "error": "Please provide courseId and title" }

// Error 2: Creating lesson without videoUrl
POST /api/lessons
Authorization: Bearer token1
{
  "sectionId": "section_id",
  "title": "Lesson Without Video",
  "duration": 20
}
// Response: { "error": "Please provide sectionId, title, and videoUrl" }

// Error 3: Non-existent course
GET /api/sections/course/nonexistent_id
// Response: { "sections": [] }

// Error 4: Non-existent section
GET /api/lessons/section/nonexistent_id
// Response: { "lessons": [] }

// Error 5: Missing authorization token
POST /api/courses
Content-Type: application/json
{
  "title": "No Token Course"
}
// Response: { "error": "Access token required" }

// Error 6: Invalid authorization token
POST /api/courses
Authorization: Bearer invalid_token
Content-Type: application/json
{
  "title": "Invalid Token Course"
}
// Response: { "error": "Invalid or expired token" }

// ============================================
// POSTMAN COLLECTION NOTES
// ============================================

// Variables to set in Postman:
// 1. base_url = http://localhost:5000
// 2. instructor_token = <from register>
// 3. student_token = <from register>
// 4. course_id = <from create course>
// 5. section1_id = <from create section 1>
// 6. section2_id = <from create section 2>
// 7. lesson_id = <from create lesson>

// Use these variables in URLs:
// {{base_url}}/api/courses/{{course_id}}
// {{base_url}}/api/sections/{{section1_id}}
// {{base_url}}/api/lessons/{{lesson_id}}

// ============================================
// CURL EXAMPLES
// ============================================

// Register as instructor
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Prof","email":"prof@ex.com","password":"teach123","role":"instructor"}'

// Create course
curl -X POST http://localhost:5000/api/courses \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Web Dev","description":"Learn web dev","category":"Programming","level":"intermediate","price":99.99}'

// Create section
curl -X POST http://localhost:5000/api/sections \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"courseId":"<COURSE_ID>","title":"Basics","order":1}'

// Create lesson
curl -X POST http://localhost:5000/api/lessons \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"sectionId":"<SECTION_ID>","title":"Intro","videoUrl":"https://ex.com/vid.mp4","duration":15,"order":1,"isPublished":true}'

// Get public courses
curl http://localhost:5000/api/courses

// Get sections for course
curl http://localhost:5000/api/sections/course/<COURSE_ID>

// Get lessons for section
curl http://localhost:5000/api/lessons/section/<SECTION_ID>
