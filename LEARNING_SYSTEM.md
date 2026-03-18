# Learning System Documentation

Complete system documentation for the learning/lesson tracking system that allows students to track their progress through course lessons with video player support.

## Overview

The learning system enables:
- Students to view all lessons in their enrolled courses
- Video lesson playback with progress tracking
- Mark lessons as completed
- Track watched duration for each lesson
- Overall course progress calculation based on lesson completion
- Instructors to see what lessons students have completed
- Automatic course completion when all lessons are done
- Navigation between lessons

## Models

### LessonProgress Model

**File:** `models/LessonProgress.js`

**Fields:**
```javascript
{
  user: ObjectId (ref: User, required),
  lesson: ObjectId (ref: Lesson, required),
  completed: Boolean (default: false),
  completedAt: Date (nullable),
  watchedDuration: Number (minutes, default: 0),
  lastWatchedAt: Date (nullable),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

**Unique Constraint:**
- Cannot track same lesson twice for same user (user + lesson combination is unique)

**Fields Explanation:**
- `user` - Reference to the student user
- `lesson` - Reference to the lesson being tracked
- `completed` - Whether lesson is marked complete
- `completedAt` - Timestamp when lesson was marked complete
- `watchedDuration` - Minutes of video watched
- `lastWatchedAt` - Last time student watched this lesson
- `createdAt` - When progress tracking started
- `updatedAt` - Last update to progress

---

## API Endpoints

### 1. Get Lessons by Course

**Endpoint:**
```http
GET /api/learning/courses/:courseId/lessons
Authorization: Bearer <token>
```

**URL Parameters:**
- `:courseId` - ID of the course

**Response (200 OK):**
```json
{
  "course": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "JavaScript Fundamentals",
    "description": "Learn JavaScript from scratch",
    "category": "Programming"
  },
  "enrollment": {
    "enrolledAt": "2026-03-17T10:00:00Z",
    "currentEnrollmentProgress": 45
  },
  "progress": {
    "completedLessons": 9,
    "totalLessons": 20,
    "percentageComplete": 45
  },
  "sections": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "title": "Basics",
      "description": "JavaScript fundamentals",
      "order": 1,
      "lessons": [
        {
          "_id": "507f1f77bcf86cd799439021",
          "title": "What is JavaScript?",
          "videoUrl": "https://example.com/lesson1.mp4",
          "duration": 12,
          "order": 1,
          "description": "Introduction to JavaScript",
          "thumbnail": "https://example.com/thumb1.jpg",
          "isPublished": true,
          "completed": true,
          "watchedDuration": 12,
          "completedAt": "2026-03-17T11:30:00Z",
          "lastWatchedAt": "2026-03-17T11:30:00Z"
        },
        {
          "_id": "507f1f77bcf86cd799439022",
          "title": "Setting Up Your Environment",
          "videoUrl": "https://example.com/lesson2.mp4",
          "duration": 15,
          "order": 2,
          "completed": false,
          "watchedDuration": 8,
          "completedAt": null,
          "lastWatchedAt": "2026-03-17T12:00:00Z"
        }
      ]
    }
  ]
}
```

**Errors:**
- 403 Forbidden - Not enrolled in course
- 404 Not Found - Course doesn't exist
- 401 Unauthorized - Not authenticated

---

### 2. Get Single Lesson Details

**Endpoint:**
```http
GET /api/learning/lessons/:lessonId
Authorization: Bearer <token>
```

**URL Parameters:**
- `:lessonId` - ID of the lesson

**Response (200 OK):**
```json
{
  "lesson": {
    "_id": "507f1f77bcf86cd799439021",
    "title": "What is JavaScript?",
    "description": "Introduction to JavaScript",
    "videoUrl": "https://example.com/lesson1.mp4",
    "duration": 12,
    "thumbnail": "https://example.com/thumb1.jpg",
    "order": 1,
    "isPublished": true
  },
  "course": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "JavaScript Fundamentals"
  },
  "section": {
    "_id": "507f1f77bcf86cd799439020",
    "title": "Basics"
  },
  "progress": {
    "completed": false,
    "completedAt": null,
    "watchedDuration": 8,
    "lastWatchedAt": "2026-03-17T12:00:00Z"
  },
  "navigation": {
    "nextLesson": {
      "_id": "507f1f77bcf86cd799439022",
      "title": "Setting Up Your Environment",
      "order": 2
    },
    "previousLesson": null
  }
}
```

**Auto-Creates Progress:**
- If no progress exists, creates initial progress record (0 minutes watched)

**Errors:**
- 403 Forbidden - Not enrolled in course
- 404 Not Found - Lesson doesn't exist
- 401 Unauthorized - Not authenticated

---

### 3. Mark Lesson Completed

**Endpoint:**
```http
POST /api/learning/lessons/:lessonId/complete
Authorization: Bearer <token>
Content-Type: application/json
```

**URL Parameters:**
- `:lessonId` - ID of the lesson

**Request Body:**
```json
{
  "watchedDuration": 12
}
```

**Response (200 OK):**
```json
{
  "message": "Lesson marked as completed",
  "progress": {
    "_id": "507f1f77bcf86cd799439030",
    "lesson": "507f1f77bcf86cd799439021",
    "completed": true,
    "completedAt": "2026-03-17T12:30:00Z",
    "watchedDuration": 12,
    "lastWatchedAt": "2026-03-17T12:30:00Z"
  },
  "courseProgress": {
    "currentProgress": 50,
    "completedLessons": 10,
    "totalLessons": 20
  }
}
```

**Auto-Completion Logic:**
- `completedAt` automatically set to current time
- `lastWatchedAt` updated
- `watchedDuration` capped at lesson duration (can't watch more than duration)
- Enrollment progress recalculated automatically
- If course progress reaches 100%, enrollment marked as completed

**Effects:**
- Updates LessonProgress record
- Recalculates Enrollment progress percentage
- Marks Enrollment as completed if all lessons done
- Updates Enrollment.completedAt timestamp

**Errors:**
- 403 Forbidden - Not enrolled in course
- 404 Not Found - Lesson doesn't exist
- 401 Unauthorized - Not authenticated

---

### 4. Update Watched Duration

**Endpoint:**
```http
PUT /api/learning/lessons/:lessonId/watched
Authorization: Bearer <token>
Content-Type: application/json
```

**URL Parameters:**
- `:lessonId` - ID of the lesson

**Request Body:**
```json
{
  "watchedDuration": 8.5
}
```

**Response (200 OK):**
```json
{
  "message": "Watch duration updated",
  "progress": {
    "watchedDuration": 8.5,
    "lastWatchedAt": "2026-03-17T12:15:00Z",
    "lessonDuration": 12
  }
}
```

**Purpose:**
- Called during video playback to update progress
- Useful for keep-alive during extended watching
- Doesn't mark lesson as complete
- Capped at lesson duration

**Errors:**
- 400 Bad Request - Invalid or missing watchedDuration
- 403 Forbidden - Not enrolled in course
- 404 Not Found - Lesson doesn't exist
- 401 Unauthorized - Not authenticated

---

### 5. Get Lesson Progress

**Endpoint:**
```http
GET /api/learning/lessons/:lessonId/progress
Authorization: Bearer <token>
```

**URL Parameters:**
- `:lessonId` - ID of the lesson

**Response (200 OK):**
```json
{
  "lessonId": "507f1f77bcf86cd799439021",
  "completed": false,
  "watchedDuration": 8.5,
  "completedAt": null,
  "lastWatchedAt": "2026-03-17T12:15:00Z"
}
```

**For Non-Existent Progress:**
```json
{
  "lessonId": "507f1f77bcf86cd799439021",
  "completed": false,
  "watchedDuration": 0,
  "completedAt": null
}
```

**Errors:**
- 404 Not Found - Lesson doesn't exist
- 401 Unauthorized - Not authenticated

---

### 6. Get Completed Lessons

**Endpoint:**
```http
GET /api/learning/courses/:courseId/completed
Authorization: Bearer <token>
```

**URL Parameters:**
- `:courseId` - ID of the course

**Response (200 OK):**
```json
{
  "courseId": "507f1f77bcf86cd799439011",
  "totalLessons": 20,
  "completedCount": 9,
  "completedLessons": [
    {
      "_id": "507f1f77bcf86cd799439021",
      "title": "What is JavaScript?",
      "watchedDuration": 12,
      "completedAt": "2026-03-17T11:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439023",
      "title": "Variables and Data Types",
      "watchedDuration": 18,
      "completedAt": "2026-03-17T11:45:00Z"
    }
  ]
}
```

**Errors:**
- 403 Forbidden - Not enrolled in course
- 404 Not Found - Course doesn't exist
- 401 Unauthorized - Not authenticated

---

## Authorization Matrix

| Endpoint | Get Lessons | Get Details | Mark Complete | Update Duration | Get Progress | Get Completed |
|----------|-------------|-------------|----------------|-----------------|--------------|---------------|
| Enrolled Student | ✅ Own | ✅ Own | ✅ Own | ✅ Own | ✅ Own | ✅ Own |
| Non-Enrolled | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 |
| Instructor | ✅ Own | ✅ Own | ✅ Own | ✅ Own | ✅ Own | ✅ Own |
| Admin | ✅ All | ✅ All | ✅ All | ✅ All | ✅ All | ✅ All |

---

## Use Cases

### Use Case 1: Student Starts Learning

```bash
# 1. Get all lessons in enrolled course
GET /api/learning/courses/<COURSE_ID>/lessons
# Response: All sections with lessons showing completion status

# 2. Click on first lesson to view details
GET /api/learning/lessons/<LESSON_ID>
# Response: Lesson details, video URL, progress, and navigation

# 3. Video player starts, periodically updates watched duration
PUT /api/learning/lessons/<LESSON_ID>/watched
{
  "watchedDuration": 2.5
}
# Response: Updated watched duration

# 4. Student watches more
PUT /api/learning/lessons/<LESSON_ID>/watched
{
  "watchedDuration": 5.0
}
# Response: Updated to 5 minutes

# 5. Student finishes lesson
POST /api/learning/lessons/<LESSON_ID>/complete
{
  "watchedDuration": 12
}
# Response: Marked complete, course progress updated
```

### Use Case 2: Track Learning Progress

```bash
# GET all lessons to see progress
GET /api/learning/courses/<COURSE_ID>/lessons
# Response: 
# - completedLessons: 5
# - totalLessons: 20
# - percentageComplete: 25%

# GET specific lesson progress
GET /api/learning/lessons/<LESSON_ID>/progress
# Response: completion status, duration watched

# VIEW all completed lessons
GET /api/learning/courses/<COURSE_ID>/completed
# Response: List of completed lessons with timestamps
```

### Use Case 3: Resume Learning

```bash
# Get course lessons overview
GET /api/learning/courses/<COURSE_ID>/lessons
# Response: Shows which lessons completed, which in progress

# Click on next uncompleted lesson
GET /api/learning/lessons/<NEXT_LESSON_ID>
# Response: Lesson with navigation to previous/next

# Resume watching with previously watched duration
# Video player shows: "Resume from 8 minutes out of 12"
```

### Use Case 4: Auto-Complete Course

```bash
# Student completes final lesson
POST /api/learning/lessons/<FINAL_LESSON_ID>/complete
{
  "watchedDuration": 15
}
# Response:
# - courseProgress: 100%
# - Enrollment marked as completed
# - completedAt timestamp set
# - Student can now get certificate
```

---

## Progress Calculation

### Lesson Progress
- **0% to 99%**: Lesson not completed (watchedDuration < lessonDuration)
- **100%**: Lesson completed (marked explicitly or all sections watched)

### Course Progress
```
courseProgress = (completedLessons / totalLessons) * 100
```

**Example:**
- Total Lessons: 20
- Completed: 5
- Progress: (5 / 20) * 100 = 25%

### Auto-Completion Trigger
- When course progress reaches 100%
- Enrollment.completed set to true
- Enrollment.completedAt timestamp recorded

---

## Video Player Integration

### Video URL
- Provided in lesson.videoUrl (standard video URL)
- Supports streaming formats: MP4, WebM, HLS (M3U8)

### Duration Tracking
- Lesson has `duration` field (in minutes)
- Compare watchedDuration to lesson.duration for progress bar
- Code: ```javascript
const progressPercent = (watchedDuration / lessonDuration) * 100;
```

### Keep-Alive During Playback
```javascript
// Send update every 10 seconds of playback
setInterval(() => {
  fetch(`/api/learning/lessons/${lessonId}/watched`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      watchedDuration: currentPlaybackTime
    })
  });
}, 10000);
```

### Completion Detection
```javascript
// When video ends
videoElement.addEventListener('ended', () => {
  fetch(`/api/learning/lessons/${lessonId}/complete`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      watchedDuration: lessonDuration
    })
  });
});
```

---

## Data Relationships

```
Course
  ↓
Enrollment (Student progress overall)
  ↓
Section ← LessonProgress (Individual lesson tracking) ← Lesson
  ↓
Lesson
  ↓
LessonProgress (Student's progress on this lesson)
```

---

## Integration with Enrollment System

### Progress Synchronization
- Enrollment.progress updated automatically when lesson completed
- Based on: (completedLessons / totalLessons) * 100
- Updated on every lesson completion

### Completion Cascade
1. Student completes lesson
2. LessonProgress.completed = true
3. System calculates course progress
4. Updates Enrollment.progress
5. If progress = 100%, Enrollment.completed = true

### Watched Duration
- Tracked separately from completion
- Allows resume functionality
- Supports partial watching

---

## Best Practices

1. **Continuous Progress Updates**
   - Update watchedDuration every 10-30 seconds
   - Provides accurate resume capability
   - Reduces data loss on disconnect

2. **Mark Complete Only Once**
   - Check if already completed before marking
   - Prevents duplicate completion records
   - Watch duration is final marker

3. **Resume from Last Position**
   - Get lesson progress before playing
   - Initialize video to lastWatchedAt position
   - Show "Resume" vs "Start" UI accordingly

4. **Progress Indicators**
   - Show course progress bar
   - Highlight completed lessons
   - Show completion percentages

5. **Navigation**
   - Use nextLesson/previousLesson for navigation
   - Disable "previous" on first lesson
   - Disable "next" on last lesson

6. **Offline Handling**
   - Cache lesson data locally
   - Queue progress updates
   - Sync when connection restored

---

## Error Handling

### Not Enrolled in Course
```json
{
  "error": "You are not enrolled in this course",
  "statusCode": 403
}
```
**Solution:** User must enroll first via enrollments API

### Lesson Not Found
```json
{
  "error": "Lesson not found",
  "statusCode": 404
}
```
**Solution:** Verify lesson ID is correct

### Invalid Watched Duration
```json
{
  "error": "Please provide valid watchedDuration",
  "statusCode": 400
}
```
**Solution:** Provide non-negative number, capped at lesson duration

---

## Future Enhancements

- [ ] Video playback quality selection
- [ ] Playback speed control tracking
- [ ] Subtitle/closed caption toggles
- [ ] Time-based progress milestones
- [ ] Quiz/assignment completion requirement
- [ ] Peer learning indicators
- [ ] Video timestamp notes/bookmarks
- [ ] Advanced analytics dashboard
- [ ] Learning path recommendations
- [ ] Mobile-offline video caching

---

## API Summary

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | /api/learning/courses/:courseId/lessons | ✅ | Get all lessons with progress |
| GET | /api/learning/lessons/:lessonId | ✅ | Get lesson details |
| POST | /api/learning/lessons/:lessonId/complete | ✅ | Mark lesson completed |
| PUT | /api/learning/lessons/:lessonId/watched | ✅ | Update watched duration |
| GET | /api/learning/lessons/:lessonId/progress | ✅ | Get lesson progress |
| GET | /api/learning/courses/:courseId/completed | ✅ | Get completed lessons |

**Total: 6 API Endpoints**

---

## Testing

See [LEARNING_TESTING.md](LEARNING_TESTING.md) for comprehensive testing examples with cURL, Fetch, and Postman scripts.
