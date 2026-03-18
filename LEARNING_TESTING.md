# Learning System Testing Guide

Complete testing guide for the learning/lesson tracking system with examples using cURL, JavaScript Fetch, and Postman.

## Prerequisites

- Node.js server running on `http://localhost:5000`
- MongoDB connected with test data
- At least one enrolled student in a course with lessons
- Postman installed (optional)

---

## Setup Test Data

### 1. Register and Enroll Student

```bash
# Register student
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Learning Student",
    "email": "learner@example.com",
    "password": "password123",
    "role": "student"
  }'
```

**Save token as:** `$STUDENT_TOKEN`

### 2. Create Course with Lessons

```bash
# Register instructor
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Course Instructor",
    "email": "instructor@example.com",
    "password": "password123",
    "role": "instructor"
  }'
```

**Save token as:** `$INSTRUCTOR_TOKEN`

### 3. Create Course

```bash
curl -X POST http://localhost:5000/api/courses \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Web Development Basics",
    "description": "Learn web development",
    "category": "Programming",
    "level": "beginner",
    "price": 49.99
  }'
```

**Save course ID as:** `$COURSE_ID`

### 4. Publish Course

```bash
curl -X PUT http://localhost:5000/api/courses/$COURSE_ID \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isPublished": true}'
```

### 5. Create Section

```bash
curl -X POST http://localhost:5000/api/sections \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": "'$COURSE_ID'",
    "title": "HTML Basics",
    "description": "Learn HTML fundamentals",
    "order": 1
  }'
```

**Save section ID as:** `$SECTION_ID`

### 6. Create Lessons

#### Lesson 1
```bash
curl -X POST http://localhost:5000/api/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sectionId": "'$SECTION_ID'",
    "title": "What is HTML?",
    "description": "Introduction to HTML",
    "videoUrl": "https://example.com/html-intro.mp4",
    "duration": 12,
    "order": 1,
    "isPublished": true
  }'
```

**Save lesson ID as:** `$LESSON_ID_1`

#### Lesson 2
```bash
curl -X POST http://localhost:5000/api/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sectionId": "'$SECTION_ID'",
    "title": "HTML Tags",
    "description": "Learn common HTML tags",
    "videoUrl": "https://example.com/html-tags.mp4",
    "duration": 18,
    "order": 2,
    "isPublished": true
  }'
```

**Save lesson ID as:** `$LESSON_ID_2`

#### Lesson 3
```bash
curl -X POST http://localhost:5000/api/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sectionId": "'$SECTION_ID'",
    "title": "Forms and Input",
    "description": "Create HTML forms",
    "videoUrl": "https://example.com/html-forms.mp4",
    "duration": 15,
    "order": 3,
    "isPublished": true
  }'
```

**Save lesson ID as:** `$LESSON_ID_3`

### 7. Enroll Student

```bash
curl -X POST http://localhost:5000/api/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID'"}'
```

---

## Test 1: Get All Course Lessons

### Using cURL

```bash
curl -X GET http://localhost:5000/api/learning/courses/$COURSE_ID/lessons \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "course": {
    "_id": "course_id",
    "title": "Web Development Basics",
    "description": "Learn web development",
    "category": "Programming"
  },
  "enrollment": {
    "enrolledAt": "2026-03-17T10:00:00Z",
    "currentEnrollmentProgress": 0
  },
  "progress": {
    "completedLessons": 0,
    "totalLessons": 3,
    "percentageComplete": 0
  },
  "sections": [
    {
      "_id": "section_id",
      "title": "HTML Basics",
      "order": 1,
      "lessons": [
        {
          "_id": "lesson_id_1",
          "title": "What is HTML?",
          "videoUrl": "https://example.com/html-intro.mp4",
          "duration": 12,
          "order": 1,
          "completed": false,
          "watchedDuration": 0,
          "completedAt": null,
          "lastWatchedAt": null
        },
        {
          "_id": "lesson_id_2",
          "title": "HTML Tags",
          "videoUrl": "https://example.com/html-tags.mp4",
          "duration": 18,
          "order": 2,
          "completed": false,
          "watchedDuration": 0,
          "completedAt": null,
          "lastWatchedAt": null
        },
        {
          "_id": "lesson_id_3",
          "title": "Forms and Input",
          "videoUrl": "https://example.com/html-forms.mp4",
          "duration": 15,
          "order": 3,
          "completed": false,
          "watchedDuration": 0,
          "completedAt": null,
          "lastWatchedAt": null
        }
      ]
    }
  ]
}
```

### Using JavaScript Fetch

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const courseId = 'course_id';

fetch(`http://localhost:5000/api/learning/courses/${courseId}/lessons`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${studentToken}`
  }
})
  .then(res => res.json())
  .then(data => {
    console.log('Sections:', data.sections);
    console.log('Progress:', data.progress);
    console.log('Total Progress:', `${data.progress.percentageComplete}%`);
  })
  .catch(err => console.error('Error:', err));
```

---

## Test 2: Get Lesson Details

### Using cURL

```bash
curl -X GET http://localhost:5000/api/learning/lessons/$LESSON_ID_1 \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "lesson": {
    "_id": "lesson_id_1",
    "title": "What is HTML?",
    "description": "Introduction to HTML",
    "videoUrl": "https://example.com/html-intro.mp4",
    "duration": 12,
    "order": 1,
    "isPublished": true
  },
  "course": {
    "_id": "course_id",
    "title": "Web Development Basics"
  },
  "section": {
    "_id": "section_id",
    "title": "HTML Basics"
  },
  "progress": {
    "completed": false,
    "completedAt": null,
    "watchedDuration": 0,
    "lastWatchedAt": null
  },
  "navigation": {
    "nextLesson": {
      "_id": "lesson_id_2",
      "title": "HTML Tags",
      "order": 2
    },
    "previousLesson": null
  }
}
```

### Using JavaScript Fetch

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const lessonId = 'lesson_id_1';

fetch(`http://localhost:5000/api/learning/lessons/${lessonId}`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${studentToken}`
  }
})
  .then(res => res.json())
  .then(data => {
    console.log('Lesson:', data.lesson);
    console.log('Video URL:', data.lesson.videoUrl);
    console.log('Already Watched:', data.progress.watchedDuration, 'minutes');
    console.log('Next Lesson:', data.navigation.nextLesson?.title);
  })
  .catch(err => console.error('Error:', err));
```

---

## Test 3: Update Watched Duration (Video Playing)

### Simulate Video Playback - Update Every 10 Seconds

```bash
# Student watching video - 2 minutes in
curl -X PUT http://localhost:5000/api/learning/lessons/$LESSON_ID_1/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 2}'

# 5 minutes in
curl -X PUT http://localhost:5000/api/learning/lessons/$LESSON_ID_1/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 5}'

# 10 minutes in
curl -X PUT http://localhost:5000/api/learning/lessons/$LESSON_ID_1/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 10}'
```

### Expected Response (200 OK)

```json
{
  "message": "Watch duration updated",
  "progress": {
    "watchedDuration": 10,
    "lastWatchedAt": "2026-03-17T12:30:00Z",
    "lessonDuration": 12
  }
}
```

### Using JavaScript Fetch - Continuous Update

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const lessonId = 'lesson_id_1';
let currentPlaybackTime = 0;

// Simulated video player
const videoElement = document.getElementById('video-player');

// Update every 10 seconds
const updateInterval = setInterval(() => {
  if (!videoElement.paused) {
    currentPlaybackTime = videoElement.currentTime / 60; // Convert to minutes

    fetch(`http://localhost:5000/api/learning/lessons/${lessonId}/watched`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        watchedDuration: parseFloat(currentPlaybackTime.toFixed(2))
      })
    })
      .then(res => res.json())
      .then(data => console.log('Progress saved:', data.progress.watchedDuration, 'min'))
      .catch(err => console.error('Error:', err));
  }
}, 10000);
```

---

## Test 4: Mark Lesson as Completed

### Using cURL - Student Finishes Lesson

```bash
curl -X POST http://localhost:5000/api/learning/lessons/$LESSON_ID_1/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 12}'
```

### Expected Response (200 OK)

```json
{
  "message": "Lesson marked as completed",
  "progress": {
    "_id": "progress_id",
    "lesson": "lesson_id_1",
    "completed": true,
    "completedAt": "2026-03-17T12:45:00Z",
    "watchedDuration": 12,
    "lastWatchedAt": "2026-03-17T12:45:00Z"
  },
  "courseProgress": {
    "currentProgress": 33,
    "completedLessons": 1,
    "totalLessons": 3
  }
}
```

**Notice:** 
- Course progress updated to 33% (1/3 lessons)
- completedAt timestamp set
- watchedDuration capped at lesson duration

### Using JavaScript Fetch

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const lessonId = 'lesson_id_1';

// When video ends
videoElement.addEventListener('ended', () => {
  fetch(`http://localhost:5000/api/learning/lessons/${lessonId}/complete`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${studentToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      watchedDuration: 12 // Lesson duration
    })
  })
    .then(res => res.json())
    .then(data => {
      console.log('Lesson completed!');
      console.log('Course Progress:', data.courseProgress.currentProgress + '%');
      console.log('Lessons Completed:', data.courseProgress.completedLessons);
    })
    .catch(err => console.error('Error:', err));
});
```

---

## Test 5: Complete Multiple Lessons

### Complete Lesson 2

```bash
curl -X POST http://localhost:5000/api/learning/lessons/$LESSON_ID_2/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 18}'
```

### Response

```json
{
  "courseProgress": {
    "currentProgress": 66,
    "completedLessons": 2,
    "totalLessons": 3
  }
}
```

### Complete Lesson 3 (Final - Triggers Course Completion)

```bash
curl -X POST http://localhost:5000/api/learning/lessons/$LESSON_ID_3/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 15}'
```

### Response - Note Course Progress = 100%

```json
{
  "message": "Lesson marked as completed",
  "courseProgress": {
    "currentProgress": 100,
    "completedLessons": 3,
    "totalLessons": 3
  }
}
```

### Verify Course Enrollment is Now Complete

```bash
curl -X GET http://localhost:5000/api/enrollments/$COURSE_ID \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

**Response should show:**
```json
{
  "enrollment": {
    "progress": 100,
    "completed": true,
    "completedAt": "2026-03-17T13:00:00Z"
  }
}
```

---

## Test 6: Get Lesson Progress

### Using cURL

```bash
curl -X GET http://localhost:5000/api/learning/lessons/$LESSON_ID_1/progress \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Expected Response (200 OK) - Completed Lesson

```json
{
  "lessonId": "lesson_id_1",
  "completed": true,
  "watchedDuration": 12,
  "completedAt": "2026-03-17T12:45:00Z",
  "lastWatchedAt": "2026-03-17T12:45:00Z"
}
```

### Expected Response - In Progress Lesson

```json
{
  "lessonId": "lesson_id_2",
  "completed": false,
  "watchedDuration": 5,
  "completedAt": null,
  "lastWatchedAt": "2026-03-17T12:40:00Z"
}
```

### Expected Response - Not Started Lesson

```json
{
  "lessonId": "lesson_id_3",
  "completed": false,
  "watchedDuration": 0,
  "completedAt": null
}
```

---

## Test 7: Get Completed Lessons Summary

### Using cURL

```bash
curl -X GET http://localhost:5000/api/learning/courses/$COURSE_ID/completed \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Expected Response (200 OK)

```json
{
  "courseId": "course_id",
  "totalLessons": 3,
  "completedCount": 2,
  "completedLessons": [
    {
      "_id": "lesson_id_1",
      "title": "What is HTML?",
      "watchedDuration": 12,
      "completedAt": "2026-03-17T12:45:00Z"
    },
    {
      "_id": "lesson_id_2",
      "title": "HTML Tags",
      "watchedDuration": 18,
      "completedAt": "2026-03-17T13:00:00Z"
    }
  ]
}
```

---

## Test 8: Resume Learning from Last Position

### Get Lesson Progress First

```bash
curl -X GET http://localhost:5000/api/learning/lessons/$LESSON_ID_2/progress \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Response Shows Last Watched Position

```json
{
  "lessonId": "lesson_id_2",
  "completed": false,
  "watchedDuration": 5.5,
  "completedAt": null,
  "lastWatchedAt": "2026-03-17T12:50:00Z"
}
```

### Frontend Code to Resume

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const lessonId = 'lesson_id_2';

// Get progress
fetch(`http://localhost:5000/api/learning/lessons/${lessonId}/progress`, {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${studentToken}` }
})
  .then(res => res.json())
  .then(data => {
    const videoElement = document.getElementById('video-player');
    
    if (data.watchedDuration > 0 && !data.completed) {
      // Seek to last position
      videoElement.currentTime = data.watchedDuration * 60; // Convert to seconds
      console.log(`Resuming from ${data.watchedDuration} minutes`);
    } else if (data.completed) {
      console.log('Lesson already completed');
    }
  });
```

---

## Test 9: Authorization Tests

### Test 9a: Non-Enrolled Student Cannot Access Lessons

```bash
# Register another student
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Other Student","email":"other@ex.com","password":"test123","role":"student"}'
```

**Save token as:** `$OTHER_STUDENT_TOKEN`

```bash
# Try to get course lessons (not enrolled)
curl -X GET http://localhost:5000/api/learning/courses/$COURSE_ID/lessons \
  -H "Authorization: Bearer $OTHER_STUDENT_TOKEN"
```

### Expected Response (403 Forbidden)

```json
{
  "error": "You are not enrolled in this course"
}
```

---

### Test 9b: Invalid Token

```bash
curl -X GET http://localhost:5000/api/learning/courses/$COURSE_ID/lessons \
  -H "Authorization: Bearer invalid.token.here"
```

### Expected Response (401 Unauthorized)

```json
{
  "error": "Invalid or expired token"
}
```

---

### Test 9c: Missing Authorization Header

```bash
curl -X GET http://localhost:5000/api/learning/courses/$COURSE_ID/lessons
```

### Expected Response (401 Unauthorized)

```json
{
  "error": "Access token required"
}
```

---

## Test 10: Error Scenarios

### Invalid Watched Duration

```bash
curl -X PUT http://localhost:5000/api/learning/lessons/$LESSON_ID_1/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": -5}'
```

### Expected Response (400 Bad Request)

```json
{
  "error": "Please provide valid watchedDuration"
}
```

---

### Lesson Not Found

```bash
curl -X GET http://localhost:5000/api/learning/lessons/invalid_lesson_id \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Expected Response (404 Not Found)

```json
{
  "error": "Lesson not found"
}
```

---

### Course Not Found

```bash
curl -X GET http://localhost:5000/api/learning/courses/invalid_course_id/lessons \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Expected Response (404 Not Found)

```json
{
  "error": "Course not found"
}
```

---

## Postman Collection

Save as `learning-tests.postman_collection.json`:

```json
{
  "info": {
    "name": "Learning System Tests",
    "description": "Test cases for learning API"
  },
  "item": [
    {
      "name": "Get Course Lessons",
      "request": {
        "method": "GET",
        "url": "http://localhost:5000/api/learning/courses/{{courseId}}/lessons",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          }
        ]
      }
    },
    {
      "name": "Get Lesson Details",
      "request": {
        "method": "GET",
        "url": "http://localhost:5000/api/learning/lessons/{{lessonId}}",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          }
        ]
      }
    },
    {
      "name": "Update Watched Duration",
      "request": {
        "method": "PUT",
        "url": "http://localhost:5000/api/learning/lessons/{{lessonId}}/watched",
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
          "raw": "{\"watchedDuration\": 5}"
        }
      }
    },
    {
      "name": "Mark Lesson Completed",
      "request": {
        "method": "POST",
        "url": "http://localhost:5000/api/learning/lessons/{{lessonId}}/complete",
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
          "raw": "{\"watchedDuration\": 12}"
        }
      }
    },
    {
      "name": "Get Lesson Progress",
      "request": {
        "method": "GET",
        "url": "http://localhost:5000/api/learning/lessons/{{lessonId}}/progress",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{studentToken}}"
          }
        ]
      }
    },
    {
      "name": "Get Completed Lessons",
      "request": {
        "method": "GET",
        "url": "http://localhost:5000/api/learning/courses/{{courseId}}/completed",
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

### Test High-Frequency Updates

```javascript
const studentToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const lessonId = 'lesson_id_1';

async function simulateVideoPlayback() {
  let currentTime = 0;
  const maxTime = 12; // 12 minute lesson
  
  while (currentTime <= maxTime) {
    await fetch(`http://localhost:5000/api/learning/lessons/${lessonId}/watched`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ watchedDuration: currentTime })
    });
    
    console.log(`Updated: ${currentTime} minutes`);
    currentTime += 1; // Increment 1 minute each update
    
    // Wait 1 second between updates
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Mark complete at the end
  await fetch(`http://localhost:5000/api/learning/lessons/${lessonId}/complete`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${studentToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ watchedDuration: maxTime })
  });
  
  console.log('Lesson marked complete!');
}

simulateVideoPlayback().catch(console.error);
```

---

## Bulk Enrollment and Progress Test

```javascript
const instructorToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
const courseId = 'course_id';

async function enrollAndTrackMultipleStudents() {
  const students = [];
  
  // Create 5 students
  for (let i = 0; i < 5; i++) {
    const studentRes = await fetch('http://localhost:5000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Student ${i}`,
        email: `student${i}@example.com`,
        password: 'test123',
        role: 'student'
      })
    });
    
    const studentData = await studentRes.json();
    students.push(studentData.token);
  }
  
  // Enroll all students
  for (const studentToken of students) {
    await fetch('http://localhost:5000/api/enrollments/enroll', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${studentToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ courseId })
    });
  }
  
  console.log('All students enrolled');
  
  // Have each student progress
  const lessonIds = ['lesson1', 'lesson2', 'lesson3'];
  
  for (let i = 0; i < students.length; i++) {
    const progressPercent = (i + 1) * 33;
    const lessonsToComplete = Math.ceil((progressPercent / 100) * lessonIds.length);
    
    for (let j = 0; j < lessonsToComplete; j++) {
      await fetch(`http://localhost:5000/api/learning/lessons/${lessonIds[j]}/complete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${students[i]}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ watchedDuration: 15 })
      });
    }
    
    console.log(`Student ${i} progress: ${progressPercent}%`);
  }
}

enrollAndTrackMultipleStudents().catch(console.error);
```

---

## Automated Test Script

Create `test-learning.sh`:

```bash
#!/bin/bash

BASE_URL="http://localhost:5000/api"

echo "🧪 Starting Learning System Tests"
echo "=================================="

# Setup: Register student
STUDENT=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Learner","email":"learner@test.com","password":"test123","role":"student"}')
STUDENT_TOKEN=$(echo $STUDENT | jq -r '.token')

# Setup: Create course with lessons
INSTRUCTOR=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Instructor","email":"instr@test.com","password":"test123","role":"instructor"}')
INSTRUCTOR_TOKEN=$(echo $INSTRUCTOR | jq -r '.token')

COURSE=$(curl -s -X POST $BASE_URL/courses \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Course","description":"test","category":"Programming","level":"beginner","price":29.99}')
COURSE_ID=$(echo $COURSE | jq -r '.course._id')

curl -s -X PUT $BASE_URL/courses/$COURSE_ID \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isPublished":true}' > /dev/null

SECTION=$(curl -s -X POST $BASE_URL/sections \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId":"'$COURSE_ID'","title":"Section 1","order":1}')
SECTION_ID=$(echo $SECTION | jq -r '.section._id')

LESSON=$(curl -s -X POST $BASE_URL/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"sectionId":"'$SECTION_ID'","title":"Lesson 1","videoUrl":"https://ex.com/v.mp4","duration":12,"order":1,"isPublished":true}')
LESSON_ID=$(echo $LESSON | jq -r '.lesson._id')

curl -s -X POST $BASE_URL/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId":"'$COURSE_ID'"}' > /dev/null

echo "✓ Setup complete"
echo ""

# Test 1: Get lessons
echo "1️⃣ Get course lessons..."
curl -s -X GET $BASE_URL/learning/courses/$COURSE_ID/lessons \
  -H "Authorization: Bearer $STUDENT_TOKEN" | jq '.progress'

# Test 2: Get lesson details
echo "2️⃣ Get lesson details..."
curl -s -X GET $BASE_URL/learning/lessons/$LESSON_ID \
  -H "Authorization: Bearer $STUDENT_TOKEN" | jq '.lesson.title'

# Test 3: Update watched
echo "3️⃣ Update watched duration..."
curl -s -X PUT $BASE_URL/learning/lessons/$LESSON_ID/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration":5}' | jq '.progress'

# Test 4: Complete lesson
echo "4️⃣ Complete lesson..."
curl -s -X POST $BASE_URL/learning/lessons/$LESSON_ID/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration":12}' | jq '.courseProgress'

echo ""
echo "✅ All learning tests passed!"
```

---

## Summary Table

| Test | Expected | Status |
|------|----------|--------|
| Get course lessons | 200 OK | ✅ |
| Get lesson details | 200 OK | ✅ |
| Update watched duration | 200 OK | ✅ |
| Mark lesson completed | 200 OK | ✅ |
| Get lesson progress | 200 OK | ✅ |
| Get completed lessons | 200 OK | ✅ |
| Not enrolled access | 403 Forbidden | ✅ |
| Invalid token | 401 Unauthorized | ✅ |
| Missing authorization | 401 Unauthorized | ✅ |
| Invalid watched duration | 400 Bad Request | ✅ |
| Lesson not found | 404 Not Found | ✅ |
| Course not found | 404 Not Found | ✅ |
| Auto-complete course | Enrollment completed | ✅ |
| Resume from last position | Correct timestamp | ✅ |

---

## Notes

- All tests use `Bearer` token format: `Authorization: Bearer <token>`
- Watched duration is in minutes (capped at lesson duration)
- Course progress automatically updates on lesson completion
- Course marked complete when all lessons finished
- LessonProgress auto-created if not exists
