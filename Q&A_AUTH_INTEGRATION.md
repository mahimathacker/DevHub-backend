# Q&A Authentication Integration

## Overview
The Q&A module has been updated to use the same authentication pattern as the comments module, providing consistent authentication across the application.

## Authentication Pattern

### ✅ **Consistent with Comments Module**
- Uses `Request` and `Response` types directly (not `AuthenticatedRequest`)
- Accesses user ID via `req.user?.id`
- Uses `verifySupabaseToken` middleware for protected routes
- Simple "Unauthorized" error messages

### ✅ **Middleware Integration**
- `verifySupabaseToken` middleware applied to protected routes
- Automatic user authentication and token validation
- User object attached to request via middleware

## Updated Files

### 1. **Handler Functions**
All Q&A handlers now use the same pattern:

```typescript
// Before (complex typing)
export const createQuestion = async (
  req: AuthenticatedRequest<{}, any>,
  res: Response<ApiResponse<Question>>
) => {
  const user_id = req.user?.id;
  // ...
}

// After (simple typing like comments)
export const createQuestion = async (
  req: Request,
  res: Response<ApiResponse<Question>>
) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized'
    });
  }
  // ...
}
```

### 2. **Route Definitions**
Routes now use simple handler calls:

```typescript
// Before (complex type casting)
router.post('/questions', verifySupabaseToken, (req, res, next) => {
  questionHandlers.createQuestion(req as AuthenticatedRequest, res).catch(next);
});

// After (simple calls like comments)
router.post('/questions', verifySupabaseToken, (req, res, next) => {
  questionHandlers.createQuestion(req, res).catch(next);
});
```

## Authentication Flow

### 1. **Protected Routes**
Routes that require authentication:
- `POST /api/v1/qa/categories` - Create category
- `PUT /api/v1/qa/categories/:id` - Update category
- `DELETE /api/v1/qa/categories/:id` - Delete category
- `POST /api/v1/qa/questions` - Create question
- `PUT /api/v1/qa/questions/:id` - Update question
- `DELETE /api/v1/qa/questions/:id` - Delete question
- `POST /api/v1/qa/questions/:id/vote` - Vote on question
- `GET /api/v1/qa/questions/:id/vote` - Get user vote
- `POST /api/v1/qa/answers` - Create answer
- `PUT /api/v1/qa/answers/:id` - Update answer
- `DELETE /api/v1/qa/answers/:id` - Delete answer
- `POST /api/v1/qa/answers/:id/vote` - Vote on answer
- `POST /api/v1/qa/answers/:id/accept` - Accept answer
- `GET /api/v1/qa/answers/:id/vote` - Get user answer vote

### 2. **Public Routes**
Routes that don't require authentication:
- `GET /api/v1/qa/categories` - Get all categories
- `GET /api/v1/qa/categories/:id` - Get category by ID
- `GET /api/v1/qa/questions` - Get all questions
- `GET /api/v1/qa/questions/:id` - Get question by ID
- `GET /api/v1/qa/questions/slug/:slug` - Get question by slug
- `GET /api/v1/qa/answers` - Get all answers
- `GET /api/v1/qa/answers/:id` - Get answer by ID
- `GET /api/v1/qa/questions/:id/answers` - Get answers by question ID

## Error Handling

### Authentication Errors
```json
{
  "success": false,
  "message": "Unauthorized"
}
```

### Validation Errors
```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "title": ["Title must be at least 5 characters"]
  }
}
```

## User Access Pattern

### Getting User ID
```typescript
const user_id = req.user?.id;

if (!user_id) {
  return res.status(401).json({
    success: false,
    message: 'Unauthorized'
  });
}
```

### User-Specific Operations
- Questions and answers are automatically associated with the authenticated user
- Users can only edit/delete their own content
- Voting is tied to the authenticated user
- Image uploads are organized by user ID

## Security Features

### ✅ **Token Validation**
- Supabase JWT tokens validated on every protected request
- Automatic token refresh handling
- Secure cookie-based authentication

### ✅ **User Authorization**
- Users can only modify their own content
- Proper ownership checks before updates/deletes
- Vote tracking per user

### ✅ **Input Validation**
- Zod schema validation for all inputs
- File type and size validation for uploads
- SQL injection prevention via Drizzle ORM

## Frontend Integration

### Setting Authorization Header
```javascript
const headers = {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
};

// For file uploads
const formData = new FormData();
formData.append('title', questionData.title);
formData.append('description', questionData.description);
// ... add other fields

const response = await fetch('/api/v1/qa/questions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});
```

### Handling Authentication Errors
```javascript
if (response.status === 401) {
  // Redirect to login or refresh token
  window.location.href = '/login';
  return;
}

const data = await response.json();
if (!data.success) {
  console.error('Error:', data.message);
}
```

## Comparison with Comments Module

| Feature | Comments Module | Q&A Module |
|---------|----------------|------------|
| Request Type | `Request` | `Request` |
| User Access | `req.user?.id` | `req.user?.id` |
| Error Message | "Unauthorized" | "Unauthorized" |
| Middleware | `verifySupabaseToken` | `verifySupabaseToken` |
| Route Pattern | Simple handlers | Simple handlers |
| Authentication | Required for create/update/delete | Required for create/update/delete |

## Benefits of This Integration

### ✅ **Consistency**
- Same authentication pattern across modules
- Consistent error messages and status codes
- Unified user experience

### ✅ **Maintainability**
- Simpler code structure
- Easier to understand and debug
- Reduced complexity in type definitions

### ✅ **Security**
- Centralized authentication logic
- Consistent security checks
- Proper user authorization

### ✅ **Performance**
- Efficient middleware usage
- Minimal overhead
- Fast authentication checks

## Testing Authentication

### Test Protected Routes
```bash
# Without token (should fail)
curl -X POST http://localhost:5051/api/v1/qa/questions \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","description":"Test","category_id":"uuid"}'

# With token (should succeed)
curl -X POST http://localhost:5051/api/v1/qa/questions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","description":"Test","category_id":"uuid"}'
```

### Test Public Routes
```bash
# Should work without token
curl http://localhost:5051/api/v1/qa/categories
curl http://localhost:5051/api/v1/qa/questions
```

The Q&A module now follows the exact same authentication pattern as the comments module, ensuring consistency and maintainability across the application. 