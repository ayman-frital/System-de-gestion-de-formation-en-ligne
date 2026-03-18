// Authentication Testing Examples
// Test these endpoints with curl or Postman

// ============================================
// PUBLIC ENDPOINTS (No Authentication)
// ============================================

// 1. Server Health Check
GET http://localhost:5000/api/health

// ============================================
// REGISTRATION & LOGIN
// ============================================

// 2. Register New Student
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "password": "password123",
  "role": "student"
}

// Response includes: token, user details

// 3. Register Instructor
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Bob Smith",
  "email": "bob@example.com",
  "password": "instructor456",
  "role": "instructor"
}

// 4. Login
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "alice@example.com",
  "password": "password123"
}

// Response:
// {
//   "message": "Login successful",
//   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
//   "user": {
//     "id": "...",
//     "name": "Alice Johnson",
//     "email": "alice@example.com",
//     "role": "student"
//   }
// }

// Copy the token from login/register response for next requests

// ============================================
// PROTECTED ROUTES - STUDENT ACCESS
// ============================================

// 5. Get Own Profile (All Roles)
GET http://localhost:5000/api/users/profile
Authorization: Bearer <TOKEN_FROM_LOGIN>

// 6. Update Own Profile (All Roles)
PUT http://localhost:5000/api/users/profile
Authorization: Bearer <TOKEN_FROM_LOGIN>
Content-Type: application/json

{
  "name": "Alice Johnson Updated",
  "avatar": "https://example.com/avatar.jpg"
}

// ============================================
// PROTECTED ROUTES - INSTRUCTOR ONLY
// ============================================

// 7. Create Course (Instructor/Admin only)
POST http://localhost:5000/api/courses
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "Advanced JavaScript",
  "description": "Master JavaScript for professional development",
  "category": "Programming",
  "level": "advanced",
  "price": 99.99
}

// Expected: 201 Created with course details
// If student tries: 403 Forbidden

// 8. Update Course (Instructor/Admin only)
PUT http://localhost:5000/api/courses/<COURSE_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>
Content-Type: application/json

{
  "title": "Advanced JavaScript - Updated",
  "price": 79.99
}

// 9. Delete Course (Instructor/Admin only)
DELETE http://localhost:5000/api/courses/<COURSE_ID>
Authorization: Bearer <INSTRUCTOR_TOKEN>

// ============================================
// PUBLIC COURSE ROUTES (No Auth Required)
// ============================================

// 10. Get All Published Courses
GET http://localhost:5000/api/courses

// 11. Get Course Details
GET http://localhost:5000/api/courses/<COURSE_ID>

// ============================================
// PROTECTED ROUTES - ADMIN ONLY
// ============================================

// 12. Get All Users (Admin only)
GET http://localhost:5000/api/users
Authorization: Bearer <ADMIN_TOKEN>

// Expected: 200 with all users
// If student tries: 403 Forbidden

// ============================================
// ERROR CODES & RESPONSES
// ============================================

// 401 Unauthorized - Missing Token
// Response: { "error": "Access token required" }

// 401 Unauthorized - Invalid Token
// Response: { "error": "Invalid or expired token" }

// 403 Forbidden - Wrong Role
// Response: { "error": "Access denied. Required role(s): instructor, admin" }

// 400 Bad Request - Missing Fields
// Response: { "error": "Please provide all required fields" }

// 400 Bad Request - User Already Exists
// Response: { "error": "User already exists" }

// 401 Bad Request - Invalid Credentials
// Response: { "error": "Invalid credentials" }

// 500 Internal Server Error
// Response: { "error": "Internal Server Error" }

// ============================================
// COMPLETE WORKFLOW EXAMPLE
// ============================================

// Step 1: Register as Instructor
POST /api/auth/register
{
  "name": "Course Creator",
  "email": "creator@example.com",
  "password": "secure123",
  "role": "instructor"
}
// Get token: token1

// Step 2: Create a Course
POST /api/courses
Authorization: Bearer token1
{
  "title": "Web Design 101",
  "description": "Learn modern web design",
  "category": "Design",
  "level": "beginner",
  "price": 49.99
}
// Get course_id: 507f1f77bcf86cd799439011

// Step 3: Register as Student
POST /api/auth/register
{
  "name": "Student User",
  "email": "student@example.com",
  "password": "learn123",
  "role": "student"
}
// Get token: token2

// Step 4: Student Views Course (no purchase logic implemented yet)
GET /api/courses/507f1f77bcf86cd799439011
// Authorization: Bearer token2 (optional for public courses)

// Step 5: Instructor Updates Course
PUT /api/courses/507f1f77bcf86cd799439011
Authorization: Bearer token1
{
  "price": 39.99
}

// ============================================
// JWT TOKEN STRUCTURE
// ============================================

// Decoded JWT contains:
// {
//   "id": "507f1f77bcf86cd799439011",          // User ID
//   "email": "user@example.com",               // User Email
//   "iat": 1584972576,                         // Issued At
//   "exp": 1585577376                          // Expiration (7 days)
// }

// Token expires based on JWT_EXPIRE in .env file (default: 7d)
// After expiration, user must login again to get new token
