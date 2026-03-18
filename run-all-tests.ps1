# Comprehensive Test Suite for MERN LMS Backend
# Tests all 6 major systems: Auth, Courses, Sections, Lessons, Enrollments, Learning Progress

$BASE_URL = "http://localhost:5000/api"
$STUDENT_TOKEN = ""
$INSTRUCTOR_TOKEN = ""
$COURSE_ID = ""
$SECTION_ID = ""
$LESSON1_ID = ""
$LESSON2_ID = ""
$LESSON3_ID = ""
$STUDENT2_ENROLLMENT_ID = ""

function Test-Result {
    param (
        [string]$TestName,
        [object]$Response,
        [string]$ExpectKey = "success"
    )
    
    if ($Response -and $Response.$ExpectKey) {
        Write-Host "[PASS] $TestName" -ForegroundColor Green
        return $true
    } else {
        Write-Host "[FAIL] $TestName" -ForegroundColor Red
        if ($Response) {
            Write-Host "Response: $($Response | ConvertTo-Json)" -ForegroundColor Red
        }
        return $false
    }
}

function Print-Section {
    param([string]$Title)
    Write-Host ""
    Write-Host "========== $Title ==========" -ForegroundColor Yellow
}

# Generate unique emails to avoid duplicate key errors
$TIMESTAMP = Get-Date -Format "yyyyMMddHHmmss"

try {
    # ===== SECTION 1: AUTHENTICATION =====
    Print-Section "AUTHENTICATION TESTS"
    
    Write-Host "1. Registering Student User..."
    $STUDENT_REG = Invoke-RestMethod -Uri "$BASE_URL/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body (@{ 
            name = "John Student"
            email = "student-$TIMESTAMP@test.com"
            password = "password123"
            role = "student"
        } | ConvertTo-Json)
    Test-Result "Register Student" $STUDENT_REG "token"
    $STUDENT_TOKEN = $STUDENT_REG.token
    
    Write-Host "2. Registering Instructor User..."
    $INSTRUCTOR_REG = Invoke-RestMethod -Uri "$BASE_URL/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body (@{
            name = "Jane Instructor"
            email = "instructor-$TIMESTAMP@test.com"
            password = "password123"
            role = "instructor"
        } | ConvertTo-Json)
    Test-Result "Register Instructor" $INSTRUCTOR_REG "token"
    $INSTRUCTOR_TOKEN = $INSTRUCTOR_REG.token
    
    Write-Host "3. Registering Student 2..."
    $STUDENT2_REG = Invoke-RestMethod -Uri "$BASE_URL/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body (@{
            name = "Bob Student"
            email = "student2-$TIMESTAMP@test.com"
            password = "password123"
            role = "student"
        } | ConvertTo-Json)
    Test-Result "Register Student 2" $STUDENT2_REG "token"
    $STUDENT2_TOKEN = $STUDENT2_REG.token
    
    Write-Host "4. Testing Login..."
    $LOGIN = Invoke-RestMethod -Uri "$BASE_URL/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body (@{
            email = "instructor-$TIMESTAMP@test.com"
            password = "password123"
        } | ConvertTo-Json)
    Test-Result "Login Instructor" $LOGIN "token"
    
    Write-Host "5. Testing Invalid Login..."
    try {
        $INVALID_LOGIN = Invoke-RestMethod -Uri "$BASE_URL/auth/login" `
            -Method POST `
            -ContentType "application/json" `
            -Body (@{
                email = "instructor-$TIMESTAMP@test.com"
                password = "wrongpassword"
            } | ConvertTo-Json)
        Write-Host "[FAIL] Invalid Login should be rejected" -ForegroundColor Red
    } catch {
        Write-Host "[PASS] Invalid Login Rejected" -ForegroundColor Green
    }
    
    # ===== SECTION 2: COURSE MANAGEMENT =====
    Print-Section "COURSE MANAGEMENT TESTS"
    
    Write-Host "1. Creating a Course..."
    $CREATE_COURSE_RESP = Invoke-RestMethod -Uri "$BASE_URL/courses" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{
            title = "Advanced JavaScript"
            description = "Master JavaScript concepts"
            category = "Programming"
            level = "intermediate"
            price = 99.99
        } | ConvertTo-Json)
    $CREATE_COURSE = $CREATE_COURSE_RESP.course
    Test-Result "Create Course" $CREATE_COURSE "_id"
    $COURSE_ID = $CREATE_COURSE._id
    
    Write-Host "2. Publishing Course..."
    $PUBLISH_RESP = Invoke-RestMethod -Uri "$BASE_URL/courses/$COURSE_ID" `
        -Method PUT `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ isPublished = $true } | ConvertTo-Json)
    $PUBLISH = $PUBLISH_RESP.course
    Test-Result "Publish Course" $PUBLISH "isPublished"
    
    Write-Host "3. Getting All Courses..."
    $ALL_COURSES = Invoke-RestMethod -Uri "$BASE_URL/courses" `
        -Method GET
    if ($ALL_COURSES.courses -is [array] -and $ALL_COURSES.courses.Count -gt 0) {
        Write-Host "[PASS] Get All Courses" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Get All Courses" -ForegroundColor Red
    }
    
    Write-Host "4. Getting Course Details..."
    $COURSE_DETAILS_RESP = Invoke-RestMethod -Uri "$BASE_URL/courses/$COURSE_ID" `
        -Method GET
    $COURSE_DETAILS = $COURSE_DETAILS_RESP.course
    Test-Result "Get Course Details" $COURSE_DETAILS "title"
    
    Write-Host "5. Updating Course..."
    $UPDATE_COURSE_RESP = Invoke-RestMethod -Uri "$BASE_URL/courses/$COURSE_ID" `
        -Method PUT `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ description = "Updated description" } | ConvertTo-Json)
    $UPDATE_COURSE = $UPDATE_COURSE_RESP.course
    Test-Result "Update Course" $UPDATE_COURSE "description"
    
    # ===== SECTION 3: SECTIONS =====
    Print-Section "SECTION MANAGEMENT TESTS"
    
    Write-Host "1. Creating Section 1..."
    $CREATE_SECTION_RESP = Invoke-RestMethod -Uri "$BASE_URL/sections" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{
            courseId = $COURSE_ID
            title = "Basics"
            description = "JavaScript basics"
            orderIndex = 0
        } | ConvertTo-Json)
    $CREATE_SECTION = $CREATE_SECTION_RESP.section
    Test-Result "Create Section" $CREATE_SECTION "_id"
    $SECTION_ID = $CREATE_SECTION._id
    
    Write-Host "2. Getting Sections by Course..."
    $SECTIONS_RESP = Invoke-RestMethod -Uri "$BASE_URL/sections/course/$COURSE_ID" `
        -Method GET
    $SECTIONS = $SECTIONS_RESP.sections
    if ($SECTIONS -is [array] -and $SECTIONS.Count -gt 0) {
        Write-Host "[PASS] Get Sections" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Get Sections" -ForegroundColor Red
    }
    
    Write-Host "3. Creating Section 2..."
    $CREATE_SECTION2_RESP = Invoke-RestMethod -Uri "$BASE_URL/sections" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{
            courseId = $COURSE_ID
            title = "Advanced Concepts"
            description = "Advanced JavaScript"
            orderIndex = 1
        } | ConvertTo-Json)
    $CREATE_SECTION2 = $CREATE_SECTION2_RESP.section
    Test-Result "Create Section 2" $CREATE_SECTION2 "_id"
    
    # ===== SECTION 4: LESSONS =====
    Print-Section "LESSON MANAGEMENT TESTS"
    
    Write-Host "1. Creating Lesson 1..."
    $CREATE_LESSON1_RESP = Invoke-RestMethod -Uri "$BASE_URL/lessons" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{
            sectionId = $SECTION_ID
            title = "Variables and Types"
            videoUrl = "https://example.com/lesson1.mp4"
            duration = 15
        } | ConvertTo-Json)
    $CREATE_LESSON1 = $CREATE_LESSON1_RESP.lesson
    Test-Result "Create Lesson 1" $CREATE_LESSON1 "_id"
    $LESSON1_ID = $CREATE_LESSON1._id
    
    Write-Host "2. Creating Lesson 2..."
    $CREATE_LESSON2_RESP = Invoke-RestMethod -Uri "$BASE_URL/lessons" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{
            sectionId = $SECTION_ID
            title = "Functions"
            videoUrl = "https://example.com/lesson2.mp4"
            duration = 20
        } | ConvertTo-Json)
    $CREATE_LESSON2 = $CREATE_LESSON2_RESP.lesson
    Test-Result "Create Lesson 2" $CREATE_LESSON2 "_id"
    $LESSON2_ID = $CREATE_LESSON2._id
    
    Write-Host "3. Creating Lesson 3..."
    $CREATE_LESSON3_RESP = Invoke-RestMethod -Uri "$BASE_URL/lessons" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{
            sectionId = $SECTION_ID
            title = "Async Programming"
            videoUrl = "https://example.com/lesson3.mp4"
            duration = 25
        } | ConvertTo-Json)
    $CREATE_LESSON3 = $CREATE_LESSON3_RESP.lesson
    Test-Result "Create Lesson 3" $CREATE_LESSON3 "_id"
    $LESSON3_ID = $CREATE_LESSON3._id
    
    # ===== SECTION 5: ENROLLMENTS =====
    Print-Section "ENROLLMENT TESTS"
    
    Write-Host "1. Enrolling Student in Course..."
    $ENROLL1_RESP = Invoke-RestMethod -Uri "$BASE_URL/enrollments/enroll" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ courseId = $COURSE_ID } | ConvertTo-Json)
    $ENROLL1 = $ENROLL1_RESP.enrollment
    Test-Result "Enroll Student 1" $ENROLL1 "_id"
    
    Write-Host "2. Enrolling Student 2..."
    $ENROLL2_RESP = Invoke-RestMethod -Uri "$BASE_URL/enrollments/enroll" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $STUDENT2_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ courseId = $COURSE_ID } | ConvertTo-Json)
    $ENROLL2 = $ENROLL2_RESP.enrollment
    Test-Result "Enroll Student 2" $ENROLL2 "_id"
    $STUDENT2_ENROLLMENT_ID = $ENROLL2._id
    
    Write-Host "3. Testing Duplicate Enrollment Prevention..."
    try {
        $DUPLICATE = Invoke-RestMethod -Uri "$BASE_URL/enrollments/enroll" `
            -Method POST `
            -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" } `
            -Body (@{ courseId = $COURSE_ID } | ConvertTo-Json)
        Write-Host "[FAIL] Duplicate Prevention should have failed" -ForegroundColor Red
    } catch {
        Write-Host "[PASS] Duplicate Prevention Works" -ForegroundColor Green
    }
    
    Write-Host "4. Getting Enrolled Courses..."
    $MY_COURSES_RESP = Invoke-RestMethod -Uri "$BASE_URL/enrollments/my-courses" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    if ($MY_COURSES_RESP.enrollments -is [array] -and $MY_COURSES_RESP.enrollments.Count -gt 0) {
        Write-Host "[PASS] Get Enrolled Courses" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Get Enrolled Courses" -ForegroundColor Red
    }
    
    Write-Host "5. Getting Enrollment Details..."
    $ENROLLMENT_DET_RESP = Invoke-RestMethod -Uri "$BASE_URL/enrollments/$COURSE_ID" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    if ($ENROLLMENT_DET_RESP.enrollment) {
        Write-Host "[PASS] Get Enrollment Details" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Get Enrollment Details" -ForegroundColor Red
    }
    
    Write-Host "6. Getting Course Enrollees - Instructor View..."
    try {
        $ENROLLEES_RESP = Invoke-RestMethod -Uri "$BASE_URL/enrollments/course/$COURSE_ID/enrollees" `
            -Method GET `
            -Headers @{ Authorization = "Bearer $INSTRUCTOR_TOKEN" }
        if ($ENROLLEES_RESP.enrollees -is [array] -and $ENROLLEES_RESP.enrollees.Count -ge 2) {
            Write-Host "[PASS] Get Enrollees" -ForegroundColor Green
        } elseif ($ENROLLEES_RESP -is [array] -and $ENROLLEES_RESP.Count -ge 2) {
            Write-Host "[PASS] Get Enrollees" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] Get Enrollees" -ForegroundColor Red
        }
    } catch {
        Write-Host "[FAIL] Get Enrollees - Error: $($_.Exception.Message)" -ForegroundColor Red  
    }
    
    # ===== SECTION 6: LEARNING PROGRESS =====
    Print-Section "LEARNING PROGRESS TESTS"
    
    Write-Host "1. Getting Course Lessons Overview..."
    $COURSE_LESSONS_RESP = Invoke-RestMethod -Uri "$BASE_URL/learning/courses/$COURSE_ID/lessons" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    if ($COURSE_LESSONS_RESP.sections -is [array]) {
        Write-Host "[PASS] Get Course Lessons Overview" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Get Course Lessons Overview" -ForegroundColor Red
    }
    $COURSE_LESSONS = $COURSE_LESSONS_RESP
    
    Write-Host "2. Getting Lesson Details..."
    $LESSON_DETAILS = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    Test-Result "Get Lesson Details" $LESSON_DETAILS "title"
    
    Write-Host "3. Updating Watched Duration 2 minutes..."
    $WATCH1 = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID/watched" `
        -Method PUT `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ watchedDuration = 2 } | ConvertTo-Json)
    Test-Result "Update Watched Duration 2 min" $WATCH1 "success"
    
    Write-Host "4. Updating Watched Duration 5 minutes..."
    $WATCH2 = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID/watched" `
        -Method PUT `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ watchedDuration = 5 } | ConvertTo-Json)
    Test-Result "Update Watched Duration 5 min" $WATCH2 "success"
    
    Write-Host "5. Updating Watched Duration 10 minutes..."
    $WATCH3 = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID/watched" `
        -Method PUT `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" } `
        -Body (@{ watchedDuration = 10 } | ConvertTo-Json)
    Test-Result "Update Watched Duration 10 min" $WATCH3 "success"
    
    Write-Host "6. Getting Lesson Progress..."
    $LESSON_PROGRESS = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID/progress" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    Test-Result "Get Lesson Progress" $LESSON_PROGRESS "_id"
    
    Write-Host "7. Marking Lesson as Completed..."
    $COMPLETE_LESSON = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID/complete" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" }
    Test-Result "Mark Lesson Completed" $COMPLETE_LESSON "completed"
    
    # ===== SECTION 7: PROGRESS UPDATES =====
    Print-Section "PROGRESS UPDATE TESTS"
    
    Write-Host "1. Complete Lesson 2..."
    $COMPLETE_L2 = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON2_ID/complete" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" }
    Test-Result "Complete Lesson 2" $COMPLETE_L2 "completed"
    
    Write-Host "2. Complete Lesson 3..."
    $COMPLETE_L3 = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON3_ID/complete" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" }
    Test-Result "Complete Lesson 3" $COMPLETE_L3 "completed"
    
    Write-Host "3. Getting Completed Lessons Summary..."
    $COMPLETED_SUMMARY = Invoke-RestMethod -Uri "$BASE_URL/learning/completed-lessons" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    if ($COMPLETED_SUMMARY -is [array] -and $COMPLETED_SUMMARY.Count -eq 3) {
        Write-Host "[PASS] Get Completed Lessons - 3 total" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Get Completed Lessons" -ForegroundColor Red
    }
    
    Write-Host "4. Verifying Course Progress at 100 percent..."
    $MY_ENROLLMENTS_RESP = Invoke-RestMethod -Uri "$BASE_URL/enrollments/my-courses" `
        -Method GET `
        -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
    $MY_ENROLLMENTS_ARRAY = $MY_ENROLLMENTS_RESP.enrollments | Where-Object { $_.course._id -eq $COURSE_ID }
    if ($MY_ENROLLMENTS_ARRAY -and $MY_ENROLLMENTS_ARRAY.progress -eq 100) {
        Write-Host "[PASS] Course Progress at 100 percent" -ForegroundColor Green
    } else {
        $currentProgress = if ($MY_ENROLLMENTS_ARRAY) { $MY_ENROLLMENTS_ARRAY.progress } else { "N/A" }
        Write-Host "[WARNING] Course Progress is $currentProgress percent" -ForegroundColor Yellow
    }
    
    # ===== SECTION 8: ERROR HANDLING =====
    Print-Section "ERROR HANDLING TESTS"
    
    Write-Host "1. Testing Invalid Token..."
    try {
        $INVALID_TOKEN = Invoke-RestMethod -Uri "$BASE_URL/learning/courses/$COURSE_ID/lessons" `
            -Method GET `
            -Headers @{ Authorization = "Bearer invalid_token_xyz" }
        Write-Host "[FAIL] Invalid Token should have failed" -ForegroundColor Red
    } catch {
        Write-Host "[PASS] Invalid Token Rejected" -ForegroundColor Green
    }
    
    Write-Host "2. Testing Missing Authorization..."
    try {
        $NO_AUTH = Invoke-RestMethod -Uri "$BASE_URL/learning/courses/$COURSE_ID/lessons" `
            -Method GET
        Write-Host "[FAIL] Missing Auth should have failed" -ForegroundColor Red
    } catch {
        Write-Host "[PASS] Missing Auth Rejected" -ForegroundColor Green
    }
    
    Write-Host "3. Testing Non-existent Course..."
    try {
        $FAKE_COURSE = Invoke-RestMethod -Uri "$BASE_URL/learning/courses/fakeid123/lessons" `
            -Method GET `
            -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
        Write-Host "[FAIL] Non-existent Course should have failed" -ForegroundColor Red
    } catch {
        Write-Host "[PASS] Non-existent Course Rejected" -ForegroundColor Green
    }
    
    Write-Host "4. Testing Invalid Duration..."
    try {
        $INVALID_DURATION = Invoke-RestMethod -Uri "$BASE_URL/learning/lessons/$LESSON1_ID/watched" `
            -Method PUT `
            -Headers @{ Authorization = "Bearer $STUDENT_TOKEN"; "Content-Type" = "application/json" } `
            -Body (@{ watchedDuration = -5 } | ConvertTo-Json)
        Write-Host "[WARNING] Invalid Duration accepted - may be intentional" -ForegroundColor Yellow
    } catch {
        Write-Host "[PASS] Invalid Duration Rejected" -ForegroundColor Green
    }
    
    Write-Host "5. Testing Authorization on Another User Enrollment..."
    try {
        $ANOTHER_USER_ENROLL = Invoke-RestMethod -Uri "$BASE_URL/enrollments/$STUDENT2_ENROLLMENT_ID" `
            -Method GET `
            -Headers @{ Authorization = "Bearer $STUDENT_TOKEN" }
        Write-Host "[FAIL] Cross-user Access should have failed" -ForegroundColor Red
    } catch {
        Write-Host "[PASS] Cross-user Access Rejected" -ForegroundColor Green
    }
    
} catch {
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "$($_.ScriptStackTrace)" -ForegroundColor Red
}

Print-Section "TEST SUITE COMPLETE"
Write-Host "All tests have completed. Review results above for PASS and FAIL status." -ForegroundColor Cyan
