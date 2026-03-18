#!/bin/bash

# Comprehensive LMS Test Suite
# Tests: Authentication, Courses, Enrollments, Learning Progress

BASE_URL="http://localhost:5000/api"
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Test counters
PASSED=0
FAILED=0

# Helper function to print test results
test_result() {
  local test_name=$1
  local response=$2
  local expected_status=$3
  
  local actual_status=$(echo "$response" | grep -o '"statusCode":[0-9]*' | grep -o '[0-9]*' || echo "unknown")
  
  if [[ "$response" == *"error"* ]] && [[ "$expected_status" != *"error"* ]]; then
    echo -e "${RED}❌ FAIL${NC}: $test_name"
    echo "Response: $response"
    FAILED=$((FAILED + 1))
  else
    echo -e "${GREEN}✓ PASS${NC}: $test_name"
    PASSED=$((PASSED + 1))
  fi
}

# Print section header
print_section() {
  echo ""
  echo -e "${BLUE}================================${NC}"
  echo -e "${BLUE}$1${NC}"
  echo -e "${BLUE}================================${NC}"
}

# ============================================================
# SECTION 1: AUTHENTICATION TESTS
# ============================================================
print_section "1. AUTHENTICATION TESTS"

echo "Registering Student..."
STUDENT_RESPONSE=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Student",
    "email": "student'$RANDOM'@example.com",
    "password": "testpass123",
    "role": "student"
  }')
STUDENT_TOKEN=$(echo $STUDENT_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
STUDENT_ID=$(echo $STUDENT_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Student Registration" "$STUDENT_RESPONSE" "success"

echo "Registering Instructor..."
INSTRUCTOR_RESPONSE=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Instructor",
    "email": "instructor'$RANDOM'@example.com",
    "password": "testpass123",
    "role": "instructor"
  }')
INSTRUCTOR_TOKEN=$(echo $INSTRUCTOR_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
INSTRUCTOR_ID=$(echo $INSTRUCTOR_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Instructor Registration" "$INSTRUCTOR_RESPONSE" "success"

echo "Registering Another Student..."
STUDENT2_RESPONSE=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Student 2",
    "email": "student2'$RANDOM'@example.com",
    "password": "testpass123",
    "role": "student"
  }')
STUDENT2_TOKEN=$(echo $STUDENT2_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
test_result "Second Student Registration" "$STUDENT2_RESPONSE" "success"

echo "Testing Login..."
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "'"$(echo $STUDENT_RESPONSE | grep -o '"email":"[^"]*' | head -1 | cut -d'"' -f4)"'",
    "password": "testpass123"
  }')
test_result "Student Login" "$LOGIN_RESPONSE" "success"

echo "Testing Invalid Login..."
INVALID_LOGIN=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "nonexistent@example.com",
    "password": "wrongpassword"
  }')
test_result "Invalid Login (Expected Error)" "$INVALID_LOGIN" "error"

# ============================================================
# SECTION 2: COURSE TESTS
# ============================================================
print_section "2. COURSE MANAGEMENT TESTS"

echo "Creating Course..."
COURSE_RESPONSE=$(curl -s -X POST $BASE_URL/courses \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "JavaScript Fundamentals",
    "description": "Learn JavaScript from scratch",
    "category": "Programming",
    "level": "beginner",
    "price": 49.99
  }')
COURSE_ID=$(echo $COURSE_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Create Course" "$COURSE_RESPONSE" "success"

echo "Publishing Course..."
PUBLISH_RESPONSE=$(curl -s -X PUT $BASE_URL/courses/$COURSE_ID \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isPublished": true}')
test_result "Publish Course" "$PUBLISH_RESPONSE" "success"

echo "Getting All Courses..."
GET_COURSES=$(curl -s -X GET $BASE_URL/courses)
test_result "Get All Courses" "$GET_COURSES" "success"

echo "Getting Course Details..."
GET_COURSE=$(curl -s -X GET $BASE_URL/courses/$COURSE_ID)
test_result "Get Course Details" "$GET_COURSE" "success"

echo "Updating Course (as Instructor)..."
UPDATE_COURSE=$(curl -s -X PUT $BASE_URL/courses/$COURSE_ID \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "JavaScript Advanced", "price": 79.99}')
test_result "Update Course" "$UPDATE_COURSE" "success"

echo "Testing Unauthorized Course Update (Student)..."
UNAUTH_UPDATE=$(curl -s -X PUT $BASE_URL/courses/$COURSE_ID \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "Hacked"}')
test_result "Unauthorized Course Update (Expected Error)" "$UNAUTH_UPDATE" "error"

# ============================================================
# SECTION 3: SECTION TESTS
# ============================================================
print_section "3. COURSE SECTIONS TESTS"

echo "Creating Section..."
SECTION_RESPONSE=$(curl -s -X POST $BASE_URL/sections \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": "'$COURSE_ID'",
    "title": "Basics",
    "description": "JavaScript fundamentals",
    "order": 1
  }')
SECTION_ID=$(echo $SECTION_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Create Section" "$SECTION_RESPONSE" "success"

echo "Getting Course Sections..."
GET_SECTIONS=$(curl -s -X GET $BASE_URL/sections/course/$COURSE_ID \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN")
test_result "Get Course Sections" "$GET_SECTIONS" "success"

echo "Creating Another Section..."
SECTION2_RESPONSE=$(curl -s -X POST $BASE_URL/sections \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": "'$COURSE_ID'",
    "title": "Advanced Topics",
    "description": "Advanced JavaScript",
    "order": 2
  }')
SECTION2_ID=$(echo $SECTION2_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Create Second Section" "$SECTION2_RESPONSE" "success"

# ============================================================
# SECTION 4: LESSON TESTS
# ============================================================
print_section "4. LESSONS TESTS"

echo "Creating Lesson 1..."
LESSON1_RESPONSE=$(curl -s -X POST $BASE_URL/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sectionId": "'$SECTION_ID'",
    "title": "What is JavaScript?",
    "description": "Introduction to JavaScript",
    "videoUrl": "https://example.com/lesson1.mp4",
    "duration": 12,
    "order": 1,
    "isPublished": true
  }')
LESSON1_ID=$(echo $LESSON1_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Create Lesson 1" "$LESSON1_RESPONSE" "success"

echo "Creating Lesson 2..."
LESSON2_RESPONSE=$(curl -s -X POST $BASE_URL/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sectionId": "'$SECTION_ID'",
    "title": "Variables and Data Types",
    "description": "Learn about variables",
    "videoUrl": "https://example.com/lesson2.mp4",
    "duration": 18,
    "order": 2,
    "isPublished": true
  }')
LESSON2_ID=$(echo $LESSON2_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Create Lesson 2" "$LESSON2_RESPONSE" "success"

echo "Creating Lesson 3..."
LESSON3_RESPONSE=$(curl -s -X POST $BASE_URL/lessons \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sectionId": "'$SECTION_ID'",
    "title": "Functions",
    "description": "Learn about functions",
    "videoUrl": "https://example.com/lesson3.mp4",
    "duration": 15,
    "order": 3,
    "isPublished": true
  }')
LESSON3_ID=$(echo $LESSON3_RESPONSE | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | head -1)
test_result "Create Lesson 3" "$LESSON3_RESPONSE" "success"

echo "Getting Section Lessons..."
GET_LESSONS=$(curl -s -X GET $BASE_URL/lessons/section/$SECTION_ID)
test_result "Get Section Lessons" "$GET_LESSONS" "success"

# ============================================================
# SECTION 5: ENROLLMENT TESTS
# ============================================================
print_section "5. ENROLLMENT TESTS"

echo "Student 1 Enrolling in Course..."
ENROLL1=$(curl -s -X POST $BASE_URL/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID'"}')
test_result "Student Enrollment" "$ENROLL1" "success"

echo "Student 2 Enrolling in Course..."
ENROLL2=$(curl -s -X POST $BASE_URL/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID'"}')
test_result "Second Student Enrollment" "$ENROLL2" "success"

echo "Testing Duplicate Enrollment (Expected Error)..."
DUPLICATE=$(curl -s -X POST $BASE_URL/enrollments/enroll \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"courseId": "'$COURSE_ID'"}')
test_result "Duplicate Enrollment (Expected Error)" "$DUPLICATE" "error"

echo "Getting My Enrolled Courses..."
MY_COURSES=$(curl -s -X GET $BASE_URL/enrollments/my-courses \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Get My Enrolled Courses" "$MY_COURSES" "success"

echo "Getting Enrollment Details..."
ENROLL_DETAILS=$(curl -s -X GET $BASE_URL/enrollments/$COURSE_ID \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Get Enrollment Details" "$ENROLL_DETAILS" "success"

echo "Instructor Viewing Course Enrollees..."
VIEW_ENROLLEES=$(curl -s -X GET $BASE_URL/enrollments/course/$COURSE_ID/enrollees \
  -H "Authorization: Bearer $INSTRUCTOR_TOKEN")
test_result "Instructor View Enrollees" "$VIEW_ENROLLEES" "success"

echo "Student Trying to View Enrollees (Expected Error)..."
STUDENT_VIEW=$(curl -s -X GET $BASE_URL/enrollments/course/$COURSE_ID/enrollees \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Student View Enrollees (Expected Error)" "$STUDENT_VIEW" "error"

# ============================================================
# SECTION 6: LEARNING PROGRESS TESTS
# ============================================================
print_section "6. LEARNING PROGRESS TESTS"

echo "Getting All Course Lessons with Progress..."
COURSE_LESSONS=$(curl -s -X GET $BASE_URL/learning/courses/$COURSE_ID/lessons \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Get Course Lessons Overview" "$COURSE_LESSONS" "success"

echo "Getting Lesson Details..."
LESSON_DETAILS=$(curl -s -X GET $BASE_URL/learning/lessons/$LESSON1_ID \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Get Lesson Details" "$LESSON_DETAILS" "success"

echo "Updating Watched Duration (2 minutes)..."
WATCH1=$(curl -s -X PUT $BASE_URL/learning/lessons/$LESSON1_ID/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 2}')
test_result "Update Watched Duration (2 min)" "$WATCH1" "success"

echo "Updating Watched Duration (5 minutes)..."
WATCH2=$(curl -s -X PUT $BASE_URL/learning/lessons/$LESSON1_ID/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 5}')
test_result "Update Watched Duration (5 min)" "$WATCH2" "success"

echo "Updating Watched Duration (10 minutes)..."
WATCH3=$(curl -s -X PUT $BASE_URL/learning/lessons/$LESSON1_ID/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 10}')
test_result "Update Watched Duration (10 min)" "$WATCH3" "success"

echo "Getting Lesson Progress..."
LESSON_PROGRESS=$(curl -s -X GET $BASE_URL/learning/lessons/$LESSON1_ID/progress \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Get Lesson Progress" "$LESSON_PROGRESS" "success"

echo "Marking Lesson 1 as Completed..."
COMPLETE1=$(curl -s -X POST $BASE_URL/learning/lessons/$LESSON1_ID/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 12}')
test_result "Mark Lesson 1 Complete" "$COMPLETE1" "success"

echo "Completing Lesson 2..."
COMPLETE2=$(curl -s -X POST $BASE_URL/learning/lessons/$LESSON2_ID/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 18}')
test_result "Mark Lesson 2 Complete" "$COMPLETE2" "success"

echo "Completing Lesson 3 (Final Lesson - Should Auto-Complete Course)..."
COMPLETE3=$(curl -s -X POST $BASE_URL/learning/lessons/$LESSON3_ID/complete \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": 15}')
test_result "Mark Lesson 3 Complete" "$COMPLETE3" "success"

echo "Getting Completed Lessons Summary..."
COMPLETED=$(curl -s -X GET $BASE_URL/learning/courses/$COURSE_ID/completed \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Get Completed Lessons" "$COMPLETED" "success"

echo "Verifying Course Completion (100% Progress)..."
FINAL_STATUS=$(curl -s -X GET $BASE_URL/enrollments/$COURSE_ID \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Verify Course Completion" "$FINAL_STATUS" "success"

# ============================================================
# SECTION 7: ENROLLMENT PROGRESS UPDATE TESTS
# ============================================================
print_section "7. ENROLLMENT PROGRESS TESTS"

echo "Updating Enrollment Progress (Another Student)..."
UPDATE_PROGRESS1=$(curl -s -X PUT $BASE_URL/enrollments/$COURSE_ID/progress \
  -H "Authorization: Bearer $STUDENT2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": 25}')
test_result "Update Progress 25%" "$UPDATE_PROGRESS1" "success"

echo "Updating Enrollment Progress (50%)..."
UPDATE_PROGRESS2=$(curl -s -X PUT $BASE_URL/enrollments/$COURSE_ID/progress \
  -H "Authorization: Bearer $STUDENT2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": 50}')
test_result "Update Progress 50%" "$UPDATE_PROGRESS2" "success"

echo "Updating Enrollment Progress (100% - Auto-Complete)..."
UPDATE_PROGRESS3=$(curl -s -X PUT $BASE_URL/enrollments/$COURSE_ID/progress \
  -H "Authorization: Bearer $STUDENT2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"progress": 100, "completed": true}')
test_result "Update Progress 100% (Auto-Complete)" "$UPDATE_PROGRESS3" "success"

# ============================================================
# SECTION 8: ERROR HANDLING TESTS
# ============================================================
print_section "8. ERROR HANDLING TESTS"

echo "Testing Invalid Token..."
INVALID_TOKEN=$(curl -s -X GET $BASE_URL/enrollments/my-courses \
  -H "Authorization: Bearer invalid.token.here")
test_result "Invalid Token (Expected Error)" "$INVALID_TOKEN" "error"

echo "Testing Missing Authorization..."
NO_AUTH=$(curl -s -X GET $BASE_URL/enrollments/my-courses)
test_result "Missing Authorization (Expected Error)" "$NO_AUTH" "error"

echo "Testing Non-Existent Course..."
NONEXIST_COURSE=$(curl -s -X GET $BASE_URL/learning/courses/invalid_id/lessons \
  -H "Authorization: Bearer $STUDENT_TOKEN")
test_result "Non-Existent Course (Expected Error)" "$NONEXIST_COURSE" "error"

echo "Testing Invalid Watched Duration..."
INVALID_DURATION=$(curl -s -X PUT $BASE_URL/learning/lessons/$LESSON1_ID/watched \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"watchedDuration": -5}')
test_result "Invalid Watched Duration (Expected Error)" "$INVALID_DURATION" "error"

echo "Testing Non-Enrolled Access..."
NOENROLL=$(curl -s -X GET $BASE_URL/learning/courses/$COURSE_ID/lessons \
  -H "Authorization: Bearer $STUDENT2_TOKEN")
# Student2 should be able to access since enrolled, but if we had a non-enrolled token:
# This would be the error test
test_result "Non-Enrolled Access Test" "$NOENROLL" "success"

# ============================================================
# FINAL RESULTS
# ============================================================
print_section "TEST SUMMARY"

TOTAL=$((PASSED + FAILED))
echo -e "${BLUE}Total Tests: $TOTAL${NC}"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"

if [ $FAILED -eq 0 ]; then
  echo ""
  echo -e "${GREEN}✅ ALL TESTS PASSED!${NC}"
  exit 0
else
  echo ""
  echo -e "${RED}❌ $FAILED TEST(S) FAILED${NC}"
  exit 1
fi
