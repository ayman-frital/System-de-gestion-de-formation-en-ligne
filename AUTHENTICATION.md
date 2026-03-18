# Authentication System Documentation

This document explains how the authentication system works in this MERN Learning Management System.

## Overview

The authentication system includes:
- **JWT (JSON Web Tokens)** for stateless authentication
- **bcrypt** for secure password hashing
- **Authentication Middleware** to protect routes
- **Role-based Access Control (RBAC)** for authorization

## Architecture

### 1. User Model (`models/User.js`)

The User model includes:
- `name` - User's full name
- `email` - Unique email address
- `password` - Hashed using bcrypt (never stored in plain text)
- `role` - One of: 'student', 'instructor', 'admin'
- `avatar` - Profile image URL (optional)
- `isActive` - Account status
- `timestamps` - Auto-managed creation/update dates

**Password Security:**
- Passwords are automatically hashed before saving using bcrypt with salt rounds of 10
- `comparePassword()` method provided for login validation

### 2. Authentication Flow

#### Registration (`POST /api/auth/register`)

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "securepassword123",
    "role": "student"
  }'
```

**Response:**
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "student"
  }
}
```

#### Login (`POST /api/auth/login`)

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "securepassword123"
  }'
```

**Response:** Same as registration - returns JWT token

### 3. Using Authentication Tokens

Include the JWT token in the `Authorization` header:

```bash
curl -X GET http://localhost:5000/api/users/profile \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Token Format:**
```
Authorization: Bearer <token>
```

## Middleware

### Authentication Middleware (`middleware/auth.js`)

**File:** `middleware/auth.js`  
**Function:** `authenticateToken`

Protects routes by verifying the JWT token.

**Usage:**
```javascript
const { authenticateToken } = require('../middleware/auth');

router.get('/protected-route', authenticateToken, (req, res) => {
  // req.user contains the decoded JWT payload
  console.log(req.user.id);    // User ID
  console.log(req.user.email); // User email
});
```

**Token Validation:**
- Extracts token from `Authorization: Bearer <token>` header
- Verifies using JWT_SECRET from environment
- Returns 401 if token is missing
- Returns 403 if token is invalid or expired

### Role Middleware (`middleware/roleMiddleware.js`)

**File:** `middleware/roleMiddleware.js`  
**Function:** `authorizeRole(...allowedRoles)`

Controls access based on user roles.

**Available Roles:**
- `'student'` - Default role for learners
- `'instructor'` - Role for course creators
- `'admin'` - Full system access

**Usage:**

```javascript
const { authorizeRole } = require('../middleware/roleMiddleware');

// Only admins can access
router.get('/admin-panel', authenticateToken, authorizeRole('admin'), (req, res) => {
  res.json({ message: 'Admin only' });
});

// Instructors and admins can create courses
router.post('/courses', 
  authenticateToken, 
  authorizeRole('instructor', 'admin'), 
  createCourse
);

// Multiple role check
router.put('/manage', 
  authenticateToken, 
  authorizeRole('instructor', 'admin', 'student'), 
  manageHandler
);
```

**Error Response (403 Forbidden):**
```json
{
  "error": "Access denied. Required role(s): instructor, admin"
}
```

## Protected Routes by Role

### Public Routes (No Authentication Required)
- `GET /api/health` - Server health check
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/courses` - List all published courses
- `GET /api/courses/:id` - Get course details

### Student Routes (Authentication Required)
- `GET /api/users/profile` - Get own profile
- `PUT /api/users/profile` - Update own profile

### Instructor Routes (Authentication + Role Check)
- `POST /api/courses` - Create course ✅ Updated with roleMiddleware
- `PUT /api/courses/:id` - Update own course
- `DELETE /api/courses/:id` - Delete own course

### Admin Routes (Authentication + Admin Role)
- `GET /api/users` - Get all users ✅ Updated with roleMiddleware

## Environment Configuration

**File:** `.env`

```env
# JWT Configuration
JWT_SECRET=your_super_secret_key_change_this_in_production
JWT_EXPIRE=7d

# Other settings...
```

**Important:**
- Change JWT_SECRET in production to a strong random value
- Never commit .env file to version control
- Use at least 32 characters for JWT_SECRET in production

## Complete Authentication Flow Example

### 1. Register a New User

```bash
POST /api/auth/register
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "password": "mypassword123",
  "role": "instructor"
}
```

Response includes `token`.

### 2. Use Token to Create a Course

```bash
POST /api/courses
Authorization: Bearer <token_from_register>
{
  "title": "Advanced JavaScript",
  "description": "Learn advanced JS concepts",
  "category": "Programming",
  "level": "advanced",
  "price": 49.99
}
```

The `authenticateToken` middleware verifies the token and attaches user info to `req.user`.  
The `authorizeRole('instructor', 'admin')` middleware checks that user role is instructor or admin.

### 3. Get User Profile

```bash
GET /api/users/profile
Authorization: Bearer <token>
```

Response:
```json
{
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Jane Smith",
    "email": "jane@example.com",
    "role": "instructor",
    "avatar": null,
    "isActive": true,
    "createdAt": "2026-03-17T10:00:00Z",
    "updatedAt": "2026-03-17T10:00:00Z"
  }
}
```

## Error Handling

### 401 Unauthorized

Missing or invalid authentication:

```json
{
  "error": "Access token required"
}
```

```json
{
  "error": "Invalid or expired token"
}
```

### 403 Forbidden

Authenticated but lacks permissions:

```json
{
  "error": "Access denied. Required role(s): admin"
}
```

### 400 Bad Request

Missing required fields:

```json
{
  "error": "Please provide all required fields"
}
```

```json
{
  "error": "User already exists"
}
```

### 401 Invalid Credentials

Wrong email/password:

```json
{
  "error": "Invalid credentials"
}
```

## Security Best Practices

1. **Password Storage**
   - Never store plain text passwords
   - Always use bcrypt with proper salt rounds
   - Minimum 8 characters required at validation

2. **JWT Security**
   - Use strong JWT_SECRET (32+ characters)
   - Set reasonable expiration times (7 days default)
   - Include refresh token mechanism for production

3. **CORS Protection**
   - Restrict allowed origins in .env
   - Only allow trusted frontend URLs

4. **HTTPS in Production**
   - Always use HTTPS for authentication endpoints
   - Never send tokens over unencrypted connections

5. **Input Validation**
   - Validate email format
   - Validate password strength
   - Sanitize all inputs

6. **Rate Limiting**
   - Implement rate limiting on auth endpoints
   - Prevent brute force attacks

7. **Error Messages**
   - Don't reveal user existence in error messages
   - Use generic messages: "Invalid credentials"
   - Log detailed errors server-side only

## Testing Authentication

### Using Postman

1. **Register User:**
   - Method: POST
   - URL: http://localhost:5000/api/auth/register
   - Body (raw, JSON):
   ```json
   {
     "name": "Test User",
     "email": "test@example.com",
     "password": "password123",
     "role": "student"
   }
   ```

2. **Copy the returned token**

3. **Access Protected Route:**
   - Method: GET
   - URL: http://localhost:5000/api/users/profile
   - Headers: 
     - Key: Authorization
     - Value: Bearer {paste_token}

### Using JavaScript/Fetch

```javascript
// Register
const registerRes = await fetch('http://localhost:5000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'John Doe',
    email: 'john@example.com',
    password: 'secure123',
    role: 'student'
  })
});

const { token } = await registerRes.json();

// Use token
const profileRes = await fetch('http://localhost:5000/api/users/profile', {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${token}` }
});

const profile = await profileRes.json();
console.log(profile.user);
```

## Extending Authentication

### Adding New Roles

Update the User model `role` enum in `models/User.js`:

```javascript
role: {
  type: String,
  enum: ['student', 'instructor', 'admin', 'moderator'], // Add 'moderator'
  default: 'student',
},
```

### Custom Middleware

Create `middleware/customAuth.js`:

```javascript
const customCheck = (req, res, next) => {
  if (req.user.email.endsWith('@admin.com')) {
    next();
  } else {
    res.status(403).json({ error: 'Not an admin email' });
  }
};

module.exports = { customCheck };
```

Use in routes:

```javascript
router.get('/admin-only', authenticateToken, customCheck, handler);
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Token expired | User needs to login again |
| Invalid token | Check JWT_SECRET matches in .env |
| Role denied | Check user role in database |
| Missing token | Add header: `Authorization: Bearer <token>` |
| CORS error | Check CORS_ORIGIN in .env |

## Next Steps

1. Implement refresh token mechanism
2. Add email verification for registration
3. Add password reset functionality
4. Implement OAuth (Google, GitHub login)
5. Add 2FA (Two-Factor Authentication)
6. Implement permission-based access control (PBAC)
