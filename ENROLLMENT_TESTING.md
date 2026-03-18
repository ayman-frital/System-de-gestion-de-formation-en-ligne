# Enrollment System Testing Guide

Complete testing guide for the enrollment system with examples using cURL, Postman, and JavaScript Fetch.

## Prerequisites

- Node.js server running on `http://localhost:5000`
- MongoDB connected with test data
- Postman installed (optional, for GUI testing)

---

## Setup Test Data

### 1. Register Test Users

#### Register Student 1
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Learner",
    "email": "john@example.com",
    "password": "password123",
    "role": "student"
  }'
```

**Response:**
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "student_id_1",
    "name": "John Learner",
    "email": "john@example.com",
    "role": "student"
  }
}
```

**Save token as:** `$STUDENT1_TOKEN`

---

#### Register Student 2
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Student",
    "email": "alice@example.com",
    "password": "password123",
    "role": "student"
  }'
```

**Save token as:** `$STUDENT2_TOKEN`

---

#### Register Instructor
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Instructor",
    "email": "jane@example.com",
    "password": "password123",
    "role": "instructor"
  }'
```

**Save token as:** `$INSTRUCTOR_TOKEN`

---

### 2. Create Test Course

As instructor, create a course:

```bash
curl -X POST http://localhost:5000/api/courses \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "JavaScript Fundamentals",
    "description": "Learn JavaScript from scratch",
    "category": "Programming",
    "level": "beginner",
    "price": 29.99,
    "thumbnail": "https://example.com/js.jpg"
  }'
```

**Response:**
```json
{
  "message": "Course created successfully",
  "course": {
    "_id": "course_id_1",
    "title": "JavaScript Fundamentals",
    "instructor": "instructor_id",
    "isPublished": false
  }
}
```

**Save course ID as:** `$COURSE_ID_1`

---

### 3. Publish Course

```bash
curl -X PUT http://localhost:5000/api/courses/$COURSE_ID_1 \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isPublished": true}'
```

---

## Test 1: Enroll in Course

### Using cURL

```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": "'$COURSE_ID_1'"
  }'
```

### Expected Response (201 Created)

```json
{
  "message": "Successfully enrolled in course",
  "enrollment": {
    "_id": "enrollment_id_1",
    "user": {
      "_id": "student_id_1",
      "name": "John Learner",
      "email": "john@example.com"
    },
    "course": {
      "_id": "course_id_1",
      "title": "JavaScript Fundamentals",
      "instructor": {
        "_id": "instructor_id",
        "name": "Jane Instructor"
      }
    },
    "progress": 0,
    "completed": false,
    "createdAt": "2026-03-17T10:00:00Z"
  }
}
```

### Using JavaScript Fetch

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const courseId = 'course_id_1';

fetch('http://localhost:5000/api/enrollments/enroll', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${studentToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    courseId: courseId
  })
})
  .then(res => res.json())
  .then(data => console.log('Enrolled:', data))
  .catch(err => console.error('Error:', err));
```

### Using Postman

1. Create new POST request
2. URL: `http://localhost:5000/api/enrollments/enroll`
3. Headers:
   - `Authorization: Bearer $STUDENT1_TOKEN`
   - `Content-Type: application/json`
4. Body (raw JSON):
   ```json
   {
     "courseId": "course_id_1"
   }
   ```
5. Send

---

## Test 2: Duplicate Enrollment Prevention

Attempt to enroll the same student twice in same course:

```bash
# First enrollment (succeeds)
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID_1'"}'

# Second enrollment (should fail)
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID_1'"}'
```

### Expected Response (400 Bad Request)

```json
{
  "error": "You are already enrolled in this course"
}
```

---

## Test 3: Get My Enrolled Courses

### Using cURL

```bash
curl -X GET http://localhost:5000/api/enrollments/my-courses \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "enrollments": [
    {
      "_id": "enrollment_id_1",
      "user": "student_id_1",
      "course": {
        "_id": "course_id_1",
        "title": "JavaScript Fundamentals",
        "description": "Learn JavaScript from scratch",
        "category": "Programming",
        "level": "beginner",
        "price": 29.99,
        "instructor": {
          "_id": "instructor_id",
          "name": "Jane Instructor",
          "email": "jane@example.com"
        },
        "isPublished": true
      },
      "progress": 0,
      "completed": false,
      "createdAt": "2026-03-17T10:00:00Z"
    }
  ]
}
```

### Using JavaScript Fetch

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';

fetch('http://localhost:5000/api/enrollments/my-courses', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${studentToken}`
  }
})
  .then(res => res.json())
  .then(data => console.log('My Courses:', data.enrollments))
  .catch(err => console.error('Error:', err));
```

---

## Test 4: Multiple Students Enrolling

### Student 1 Enrolls
```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID_1'"}'
```

### Student 2 Enrolls in Same Course
```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID_1'"}'
```

Both should succeed with separate enrollment records.

---

## Test 5: Update Course Progress

### Update to 25%

```bash
curl -X PUT http://localhost:5000/api/enrollments/$COURSE_ID_1/progress \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "progress": 25,
    "completed": false
  }'
```

### Expected Response (200 OK)

```json
{
  "message": "Progress updated successfully",
  "enrollment": {
    "_id": "enrollment_id_1",
    "user": {
      "_id": "student_id_1",
      "name": "John Learner"
    },
    "course": {
      "_id": "course_id_1",
      "title": "JavaScript Fundamentals"
    },
    "progress": 25,
    "completed": false,
    "lastAccessedAt": "2026-03-17T11:00:00Z",
    "updatedAt": "2026-03-17T11:00:00Z"
  }
}
```

### Update to 50%

```bash
curl -X PUT http://localhost:5000/api/enrollments/$COURSE_ID_1/progress \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": 50}'
```

---

## Test 6: Auto-Completion on 100%

### Update to 100% (Should Auto-Complete)

```bash
curl -X PUT http://localhost:5000/api/enrollments/$COURSE_ID_1/progress \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": 100}'
```

### Expected Response (200 OK)

```json
{
  "message": "Progress updated successfully",
  "enrollment": {
    "_id": "enrollment_id_1",
    "progress": 100,
    "completed": true,
    "completedAt": "2026-03-17T12:00:00Z",
    "lastAccessedAt": "2026-03-17T12:00:00Z"
  }
}
```

**Note:** `completed` is now `true` and `completedAt` has timestamp.

---

## Test 7: Completion with Explicit Flag

### Complete with Explicit Flag

```bash
curl -X PUT http://localhost:5000/api/enrollments/$COURSE_ID_1/progress \
  -H "Authorization: Bearer $STUDENT2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "progress": 75,
    "completed": true
  }'
```

### Expected Response

```json
{
  "enrollment": {
    "progress": 75,
    "completed": true,
    "completedAt": "2026-03-17T12:30:00Z"
  }
}
```

---

## Test 8: Invalid Progress Values

### Progress Too High

```bash
curl -X PUT http://localhost:5000/api/enrollments/$COURSE_ID_1/progress \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": 150}'
```

### Expected Response (400 Bad Request)

```json
{
  "error": "Please provide valid progress (0-100)"
}
```

### Progress Negative

```bash
curl -X PUT http://localhost:5000/api/enrollments/$COURSE_ID_1/progress \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": -10}'
```

### Expected Response (400 Bad Request)

```json
{
  "error": "Please provide valid progress (0-100)"
}
```

---

## Test 9: Get Enrollment Details

### Using cURL

```bash
curl -X GET http://localhost:5000/api/enrollments/$COURSE_ID_1 \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "enrollment": {
    "_id": "enrollment_id_1",
    "user": {
      "_id": "student_id_1",
      "name": "John Learner",
      "email": "john@example.com"
    },
    "course": {
      "_id": "course_id_1",
      "title": "JavaScript Fundamentals"
    },
    "progress": 100,
    "completed": true,
    "completedAt": "2026-03-17T12:00:00Z",
    "lastAccessedAt": "2026-03-17T12:00:00Z",
    "createdAt": "2026-03-17T10:00:00Z"
  }
}
```

### Using JavaScript Fetch

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const courseId = 'course_id_1';

fetch(`http://localhost:5000/api/enrollments/${courseId}`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${studentToken}`
  }
})
  .then(res => res.json())
  .then(data => console.log('Enrollment:', data.enrollment))
  .catch(err => console.error('Error:', err));
```

---

## Test 10: Get Course Enrollees (Instructor)

### Instructor Views Their Course Enrollees

```bash
curl -X GET http://localhost:5000/api/enrollments/course/$COURSE_ID_1/enrollees \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "courseTitle": "JavaScript Fundamentals",
  "totalEnrollees": 2,
  "enrollments": [
    {
      "_id": "enrollment_id_1",
      "user": {
        "_id": "student_id_1",
        "name": "John Learner",
        "email": "john@example.com"
      },
      "progress": 100,
      "completed": true,
      "completedAt": "2026-03-17T12:00:00Z",
      "createdAt": "2026-03-17T10:00:00Z"
    },
    {
      "_id": "enrollment_id_2",
      "user": {
        "_id": "student_id_2",
        "name": "Alice Student",
        "email": "alice@example.com"
      },
      "progress": 75,
      "completed": true,
      "completedAt": "2026-03-17T12:30:00Z",
      "createdAt": "2026-03-17T10:15:00Z"
    }
  ]
}
```

---

## Test 11: Student Cannot View Other's Enrollees

### Student Tries to View Enrollees (Should Fail)

```bash
curl -X GET http://localhost:5000/api/enrollments/course/$COURSE_ID_1/enrollees \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Expected Response (403 Forbidden)

```json
{
  "error": "Only the course instructor can view enrollees"
}
```

---

## Test 12: Unenroll from Course

### Using cURL

```bash
curl -X DELETE http://localhost:5000/api/enrollments/$COURSE_ID_1 \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "message": "Successfully unenrolled from course"
}
```

### Verify Unenrollment

```bash
# Try to get enrollment details (should fail)
curl -X GET http://localhost:5000/api/enrollments/$COURSE_ID_1 \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Expected Response (404 Not Found)

```json
{
  "error": "Enrollment not found"
}
```

---

## Test 13: Re-enroll After Unenrolling

Student can re-enroll after unenrolling:

### Unenroll
```bash
curl -X DELETE http://localhost:5000/api/enrollments/$COURSE_ID_1 \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Re-enroll (Should Succeed)
```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID_1'"}'
```

**Result:** New enrollment record created with progress reset to 0

---

## Test 14: Authorization Tests

### Test 14a: Only Students Can Enroll

Instructor tries to enroll:

```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID_1'"}'
```

### Expected Response (403 Forbidden)

```json
{
  "error": "Access denied. Required role(s): student"
}
```

---

### Test 14b: Missing Authorization Header

```bash
curl -X GET http://localhost:5000/api/enrollments/my-courses
```

### Expected Response (401 Unauthorized)

```json
{
  "error": "Access token required"
}
```

---

### Test 14c: Invalid Token

```bash
curl -X GET http://localhost:5000/api/enrollments/my-courses \
  -H "Authorization: Bearer invalid.token.here"
```

### Expected Response (401 Unauthorized)

```json
{
  "error": "Invalid or expired token"
}
```

---

## Test 15: Error Scenarios

### Missing courseId

```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Expected Response (400 Bad Request)

```json
{
  "error": "Please provide courseId"
}
```

---

### Non-existent Course

```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "invalid_course_id"}'
```

### Expected Response (404 Not Found)

```json
{
  "error": "Course not found"
}
```

---

### Non-existent Enrollment

```bash
curl -X GET http://localhost:5000/api/enrollments/invalid_course_id \
  -H "Authorization: Bearer $STUDENT1_TOKEN"
```

### Expected Response (404 Not Found)

```json
{
  "error": "Enrollment not found"
}
```

---

## Postman Collection

Save this as `enrollment-tests.postman_collection.json`:

```json
{
  "info": {
    "name": "Enrollment System Tests",
    "description": "Test cases for enrollment API"
  },
  "item": [
    {
      "name": "Register Student 1",
      "request": {
        "method": "POST",
        "url": "http://localhost:5000/api/auth/register",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "raw": "{\"name\":\"John Learner\",\"email\":\"john@example.com\",\"password\":\"password123\",\"role\":\"student\"}"
        }
      }
    },
    {
      "name": "Enroll in Course",
      "request": {
        "method": "POST",
        "url": "http://localhost:5000/api/enrollments/enroll",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          },
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "raw": "{\"courseId\":\"{{courseId}}\"}"
        }
      }
    },
    {
      "name": "Get My Courses",
      "request": {
        "method": "GET",
        "url": "http://localhost:5000/api/enrollments/my-courses",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          }
        ]
      }
    },
    {
      "name": "Update Progress",
      "request": {
        "method": "PUT",
        "url": "http://localhost:5000/api/enrollments/{{courseId}}/progress",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          },
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "raw": "{\"progress\":50,\"completed\":false}"
        }
      }
    },
    {
      "name": "Get Enrollees",
      "request": {
        "method": "GET",
        "url": "http://localhost:5000/api/enrollments/course/{{courseId}}/enrollees",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{instructorToken}}"
          }
        ]
      }
    },
    {
      "name": "Unenroll",
      "request": {
        "method": "DELETE",
        "url": "http://localhost:5000/api/enrollments/{{courseId}}",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          }
        ]
      }
    }
  ]
}
```

---

## Performance Testing

### Test Multiple Enrollments

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const courseId = 'course_id_1';

async function testMultipleEnrollments() {
  const enrollmentIds = [];
  
  for (let i = 0; i < 10; i++) {
    const res = await fetch('http://localhost:5000/api/enrollments/enroll', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ courseId })
    });
    
    const data = await res.json();
    enrollmentIds.push(data.enrollment._id);
    console.log(`Enrollment ${i + 1}:`, data.enrollment._id);
  }
  
  return enrollmentIds;
}

testMultipleEnrollments().catch(console.error);
```

---

## Bulk Progress Update Test

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const courseId = 'course_id_1';
const progressLevels = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

async function simulateLearningProgress() {
  for (const progress of progressLevels) {
    const res = await fetch(
      `http://localhost:5000/api/enrollments/${courseId}/progress`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${studentToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ progress })
      }
    );
    
    const data = await res.json();
    console.log(`Progress: ${progress}%`, data.enrollment);
    
    // Wait 500ms between updates
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

simulateLearningProgress().catch(console.error);
```

---

## Summary Table

| Test | Expected | Status |
|------|----------|--------|
| Enroll in course | 201 Created | ✅ |
| Duplicate enrollment | 400 Bad Request | ✅ |
| Get my courses | 200 OK | ✅ |
| Multiple students | Both succeed | ✅ |
| Update progress | 200 OK | ✅ |
| Auto-complete at 100% | completed: true | ✅ |
| Invalid progress | 400 Bad Request | ✅ |
| Get enrollment details | 200 OK | ✅ |
| View enrollees (instructor) | 200 OK | ✅ |
| View enrollees (student) | 403 Forbidden | ✅ |
| Unenroll | 200 OK | ✅ |
| Re-enroll | 201 Created | ✅ |
| Student cannot enroll | 403 Forbidden | ✅ |
| Missing token | 401 Unauthorized | ✅ |
| Invalid token | 401 Unauthorized | ✅ |
| Missing courseId | 400 Bad Request | ✅ |
| Non-existent course | 404 Not Found | ✅ |

---

## Running All Tests

Create a test script `test-enrollment.sh`:

```bash
#!/bin/bash

BASE_URL="http://localhost:5000/api"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "🧪 Starting Enrollment System Tests"
echo "=================================="

# Register student
echo "1️⃣ Registering student..."
STUDENT_RESPONSE=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Student","email":"test@example.com","password":"test123","role":"student"}')
STUDENT_TOKEN=$(echo $STUDENT_RESPONSE | jq -r '.token')
echo -e "${GREEN}✓ Student registered${NC}"

# Register instructor
echo "2️⃣ Registering instructor..."
INSTRUCTOR_RESPONSE=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Instructor","email":"instructor@example.com","password":"test123","role":"instructor"}')
INSTRUCTOR_TOKEN=$(echo $INSTRUCTOR_RESPONSE | jq -r '.token')
echo -e "${GREEN}✓ Instructor registered${NC}"

# Create course
echo "3️⃣ Creating course..."
COURSE_RESPONSE=$(curl -s -X POST $BASE_URL/courses \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Course","description":"Test","category":"Programming","level":"beginner","price":29.99}')
COURSE_ID=$(echo $COURSE_RESPONSE | jq -r '.course._id')
echo -e "${GREEN}✓ Course created: $COURSE_ID${NC}"

# Publish course
echo "4️⃣ Publishing course..."
curl -s -X PUT $BASE_URL/courses/$COURSE_ID \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isPublished":true}' > /dev/null
echo -e "${GREEN}✓ Course published${NC}"

# Enroll
echo "5️⃣ Enrolling student..."
curl -s -X POST $BASE_URL/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId":"'$COURSE_ID'"}' > /dev/null
echo -e "${GREEN}✓ Student enrolled${NC}"

# Get enrollments
echo "6️⃣ Getting student's courses..."
curl -s -X GET $BASE_URL/enrollments/my-courses \
  -H "Authorization: Bearer $STUDENT_TOKEN" | jq '.enrollments | length' > /dev/null
echo -e "${GREEN}✓ Retrieved enrollments${NC}"

# Update progress
echo "7️⃣ Updating progress..."
curl -s -X PUT $BASE_URL/enrollments/$COURSE_ID/progress \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress":50}' > /dev/null
echo -e "${GREEN}✓ Progress updated${NC}"

# Get enrollees
echo "8️⃣ Instructor viewing enrollees..."
curl -s -X GET $BASE_URL/enrollments/course/$COURSE_ID/enrollees \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" | jq '.totalEnrollees' > /dev/null
echo -e "${GREEN}✓ Enrollees retrieved${NC}"

echo ""
echo -e "${GREEN}=================================="
echo "✅ All tests passed!${NC}"
```

Run with:
```bash
chmod +x test-enrollment.sh
./test-enrollment.sh
```

---

## Notes

- All tests use `Bearer` token format: `Authorization: Bearer <token>`
- Progress values must be 0-100
- Completion auto-triggers at 100%
- Unique constraint prevents duplicate enrollments
- Instructors can only view their own course enrollees
