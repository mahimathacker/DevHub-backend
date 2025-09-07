# Postman Testing Guide for Q&A Endpoints

## Overview
This guide provides step-by-step instructions for testing the Q&A module endpoints using Postman, including authentication, file uploads, and all CRUD operations.

## Prerequisites

### 1. **Setup Postman**
- Download and install [Postman](https://www.postman.com/downloads/)
- Create a new collection for Q&A testing

### 2. **Environment Variables**
Create a new environment in Postman with these variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `base_url` | API base URL | `http://localhost:5051/api/v1` |
| `auth_token` | JWT token for authentication | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `user_id` | Current user ID | `123e4567-e89b-12d3-a456-426614174000` |

### 3. **Get Authentication Token**
First, you need to get a valid JWT token:

```http
POST {{base_url}}/auth/login
Content-Type: application/json

{
  "email": "your-email@example.com",
  "password": "your-password"
}
```

Save the `access_token` from the response to your `auth_token` environment variable.

## Testing Categories

### 1. **Create Category**
```http
POST {{base_url}}/qa/categories
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "name": "Blockchain Development",
  "slug": "blockchain-development"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Category created successfully",
  "data": {
    "id": "uuid",
    "name": "Blockchain Development",
    "slug": "blockchain-development",
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. **Get All Categories**
```http
GET {{base_url}}/qa/categories
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Categories retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "name": "Blockchain Development",
      "slug": "blockchain-development",
      "created_at": "2024-01-01T00:00:00.000Z",
      "updated_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### 3. **Get Category by ID**
```http
GET {{base_url}}/qa/categories/{{category_id}}
```

### 4. **Update Category**
```http
PUT {{base_url}}/qa/categories/{{category_id}}
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "name": "Updated Blockchain Development",
  "slug": "updated-blockchain-development"
}
```

### 5. **Delete Category**
```http
DELETE {{base_url}}/qa/categories/{{category_id}}
Authorization: Bearer {{auth_token}}
```

## Testing Questions

### 1. **Create Question (Text Only)**
```http
POST {{base_url}}/qa/questions
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "title": "How to implement smart contracts?",
  "description": "I'm new to blockchain development and want to learn how to create smart contracts. Can someone provide a step-by-step guide?",
  "category_id": "{{category_id}}",
  "status": "open"
}
```

### 2. **Create Question with Images**
```http
POST {{base_url}}/qa/questions
Authorization: Bearer {{auth_token}}
Content-Type: multipart/form-data

// Form Data:
title: How to implement smart contracts?
description: I'm new to blockchain development and want to learn how to create smart contracts. Can someone provide a step-by-step guide?
category_id: {{category_id}}
status: open
images: [Select files] // Up to 5 images
```

**Postman Setup for File Upload:**
1. Select `POST` method
2. Set URL to `{{base_url}}/qa/questions`
3. Go to `Body` tab
4. Select `form-data`
5. Add fields:
   - `title` (Text)
   - `description` (Text)
   - `category_id` (Text)
   - `status` (Text)
   - `images` (File) - Click the file icon next to the key field
6. Select your image files

### 3. **Get All Questions**
```http
GET {{base_url}}/qa/questions
```

**With Query Parameters:**
```http
GET {{base_url}}/qa/questions?category_id={{category_id}}&search=smart&sort=latest&page=1&limit=10
```

**Query Parameters:**
- `category_id`: Filter by category
- `search`: Search in title and description
- `sort`: `latest`, `oldest`, `highest_votes`, `popular`
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

### 4. **Get Question by ID**
```http
GET {{base_url}}/qa/questions/{{question_id}}
```

### 5. **Get Question by Slug**
```http
GET {{base_url}}/qa/questions/slug/{{question_slug}}
```

### 6. **Update Question**
```http
PUT {{base_url}}/qa/questions/{{question_id}}
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "title": "Updated: How to implement smart contracts?",
  "description": "Updated description with more details...",
  "category_id": "{{category_id}}",
  "status": "open"
}
```

### 7. **Vote on Question**
```http
POST {{base_url}}/qa/questions/{{question_id}}/vote
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "vote": "up"
}
```

**Vote Options:**
- `"up"`: Upvote
- `"down"`: Downvote

### 8. **Get User Vote on Question**
```http
GET {{base_url}}/qa/questions/{{question_id}}/vote
Authorization: Bearer {{auth_token}}
```

### 9. **Delete Question**
```http
DELETE {{base_url}}/qa/questions/{{question_id}}
Authorization: Bearer {{auth_token}}
```

## Testing Answers

### 1. **Create Answer (Text Only)**
```http
POST {{base_url}}/qa/answers
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "description": "Here's a step-by-step guide to implement smart contracts...",
  "question_id": "{{question_id}}"
}
```

### 2. **Create Answer with Images**
```http
POST {{base_url}}/qa/answers
Authorization: Bearer {{auth_token}}
Content-Type: multipart/form-data

// Form Data:
description: Here's a step-by-step guide to implement smart contracts...
question_id: {{question_id}}
images: [Select files] // Up to 5 images
```

### 3. **Get All Answers**
```http
GET {{base_url}}/qa/answers
```

**With Query Parameters:**
```http
GET {{base_url}}/qa/answers?question_id={{question_id}}&sort=latest&page=1&limit=10
```

### 4. **Get Answer by ID**
```http
GET {{base_url}}/qa/answers/{{answer_id}}
```

### 5. **Get Answers by Question ID**
```http
GET {{base_url}}/qa/questions/{{question_id}}/answers?sort=best_first&page=1&limit=10
```

**Sort Options:**
- `latest`: Newest first
- `oldest`: Oldest first
- `highest_votes`: Most votes first
- `best_first`: Best answers first

### 6. **Update Answer**
```http
PUT {{base_url}}/qa/answers/{{answer_id}}
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "description": "Updated answer with more details...",
  "is_best": true
}
```

### 7. **Vote on Answer**
```http
POST {{base_url}}/qa/answers/{{answer_id}}/vote
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "vote": "up"
}
```

### 8. **Accept Answer**
```http
POST {{base_url}}/qa/answers/{{answer_id}}/accept
Authorization: Bearer {{auth_token}}
```

### 9. **Get User Vote on Answer**
```http
GET {{base_url}}/qa/answers/{{answer_id}}/vote
Authorization: Bearer {{auth_token}}
```

### 10. **Delete Answer**
```http
DELETE {{base_url}}/qa/answers/{{answer_id}}
Authorization: Bearer {{auth_token}}
```

## Postman Collection Setup

### 1. **Create Collection**
1. Click "New" → "Collection"
2. Name it "Q&A API Testing"
3. Add description: "Testing Q&A module endpoints"

### 2. **Create Folders**
Create these folders in your collection:
- **Authentication**
- **Categories**
- **Questions**
- **Answers**

### 3. **Add Environment Variables**
In your environment, add these variables:

| Variable | Initial Value | Current Value |
|----------|---------------|---------------|
| `base_url` | `http://localhost:5051/api/v1` | `http://localhost:5051/api/v1` |
| `auth_token` | (empty) | (your JWT token) |
| `category_id` | (empty) | (created category ID) |
| `question_id` | (empty) | (created question ID) |
| `answer_id` | (empty) | (created answer ID) |

### 4. **Test Scripts**
Add this test script to automatically save IDs:

**For Create Category:**
```javascript
if (pm.response.code === 201) {
    const response = pm.response.json();
    pm.environment.set("category_id", response.data.id);
}
```

**For Create Question:**
```javascript
if (pm.response.code === 201) {
    const response = pm.response.json();
    pm.environment.set("question_id", response.data.id);
}
```

**For Create Answer:**
```javascript
if (pm.response.code === 201) {
    const response = pm.response.json();
    pm.environment.set("answer_id", response.data.id);
}
```

## Testing Scenarios

### 1. **Complete Q&A Flow**
1. Create a category
2. Create a question in that category
3. Create multiple answers to the question
4. Vote on the question and answers
5. Accept the best answer
6. Update and delete content

### 2. **Authentication Testing**
1. Test protected endpoints without token (should return 401)
2. Test with invalid token (should return 401)
3. Test with valid token (should work)

### 3. **File Upload Testing**
1. Test with single image
2. Test with multiple images (up to 5)
3. Test with invalid file types
4. Test with files larger than 5MB

### 4. **Validation Testing**
1. Test with missing required fields
2. Test with invalid data types
3. Test with empty strings
4. Test with very long text

### 5. **Pagination Testing**
1. Test with different page numbers
2. Test with different limit values
3. Test sorting options
4. Test search functionality

## Common Test Cases

### 1. **Authentication Error**
```http
POST {{base_url}}/qa/questions
Content-Type: application/json

{
  "title": "Test Question",
  "description": "Test Description",
  "category_id": "{{category_id}}"
}
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Unauthorized"
}
```

### 2. **Validation Error**
```http
POST {{base_url}}/qa/questions
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "title": "Hi",
  "description": "Short",
  "category_id": "invalid-uuid"
}
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "title": ["Title must be at least 5 characters"],
    "description": ["Description must be at least 10 characters"],
    "category_id": ["Invalid category ID"]
  }
}
```

### 3. **File Upload Error**
```http
POST {{base_url}}/qa/questions
Authorization: Bearer {{auth_token}}
Content-Type: multipart/form-data

// Try uploading a .txt file instead of image
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Only JPEG, PNG, GIF, and WebP images are allowed"
}
```

## Troubleshooting

### 1. **CORS Issues**
If you get CORS errors, make sure your server is running and configured properly.

### 2. **Authentication Issues**
- Check if your token is valid and not expired
- Ensure you're using the correct token format: `Bearer <token>`
- Try logging in again to get a fresh token

### 3. **File Upload Issues**
- Check file size (max 5MB)
- Ensure file type is supported (JPEG, PNG, GIF, WebP)
- Make sure you're using `form-data` not `raw` JSON

### 4. **Database Issues**
- Ensure your database is running
- Check if migrations have been applied
- Verify environment variables are set correctly

## Best Practices

### 1. **Organize Your Tests**
- Group related endpoints in folders
- Use descriptive names for requests
- Add comments to explain complex test scenarios

### 2. **Use Environment Variables**
- Never hardcode URLs or tokens
- Use variables for dynamic data
- Set up different environments for dev/staging/prod

### 3. **Add Test Scripts**
- Automatically save IDs from responses
- Validate response structure
- Check status codes and error messages

### 4. **Test Edge Cases**
- Test with empty data
- Test with very large data
- Test with special characters
- Test concurrent requests

### 5. **Document Your Tests**
- Add descriptions to requests
- Document expected responses
- Note any special requirements

This comprehensive guide should help you thoroughly test all Q&A endpoints using Postman! 