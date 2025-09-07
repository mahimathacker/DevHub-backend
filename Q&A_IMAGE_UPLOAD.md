# Q&A Image Upload with AWS S3

## Overview
The Q&A module now supports multiple image uploads for both questions and answers using AWS S3. Images are automatically uploaded to S3 and stored with public URLs for easy access.

## Features

### ✅ **Multiple Image Support**
- Up to 5 images per question/answer
- Support for JPEG, PNG, GIF, and WebP formats
- Maximum file size: 5MB per image

### ✅ **AWS S3 Integration**
- Automatic upload to configured S3 bucket
- Public URLs for easy access
- Proper file organization by user and type
- Cache control headers for performance

### ✅ **Error Handling**
- Comprehensive validation
- Detailed error messages
- Graceful failure handling

## API Endpoints

### Questions with Images

#### Create Question with Images
```http
POST /api/v1/qa/questions
Content-Type: multipart/form-data
Authorization: Bearer <token>

{
  "title": "Question title",
  "description": "Question description",
  "category_id": "uuid",
  "status": "open",
  "images": [file1, file2, file3] // Up to 5 images
}
```

#### Update Question with Images
```http
PUT /api/v1/qa/questions/:id
Content-Type: multipart/form-data
Authorization: Bearer <token>

{
  "title": "Updated title",
  "description": "Updated description",
  "images": [file1, file2] // New images will be added to existing ones
}
```

### Answers with Images

#### Create Answer with Images
```http
POST /api/v1/qa/answers
Content-Type: multipart/form-data
Authorization: Bearer <token>

{
  "description": "Answer description",
  "question_id": "uuid",
  "images": [file1, file2, file3] // Up to 5 images
}
```

#### Update Answer with Images
```http
PUT /api/v1/qa/answers/:id
Content-Type: multipart/form-data
Authorization: Bearer <token>

{
  "description": "Updated description",
  "images": [file1, file2] // New images will be added to existing ones
}
```

## File Organization

Images are organized in S3 with the following structure:
```
bucket/
├── questions/
│   └── user_id/
│       ├── timestamp-0-filename.jpg
│       ├── timestamp-1-filename.png
│       └── ...
└── answers/
    └── user_id/
        ├── timestamp-0-filename.jpg
        ├── timestamp-1-filename.png
        └── ...
```

## Environment Variables Required

Make sure these AWS environment variables are set in your `.env` file:

```env
AWS_ACCESS_KEY=your_access_key
AWS_SECRET_KEY=your_secret_key
AWS_BUCKET_NAME=your_bucket_name
AWS_REGION=your_region
```

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Question created successfully",
  "data": {
    "id": "uuid",
    "title": "Question title",
    "description": "Question description",
    "images": [
      "https://bucket.s3.region.amazonaws.com/questions/user_id/timestamp-0-filename.jpg",
      "https://bucket.s3.region.amazonaws.com/questions/user_id/timestamp-1-filename.png"
    ],
    "user_id": "user_uuid",
    "categoryId": "category_uuid",
    "status": "open",
    "viewCount": 0,
    "votes": {},
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error uploading images",
  "error": "Failed to upload file to S3: Access denied"
}
```

## Frontend Integration Example

### Using FormData with JavaScript
```javascript
const createQuestionWithImages = async (questionData, imageFiles) => {
  const formData = new FormData();
  
  // Add question data
  formData.append('title', questionData.title);
  formData.append('description', questionData.description);
  formData.append('category_id', questionData.category_id);
  formData.append('status', questionData.status);
  
  // Add images
  imageFiles.forEach((file, index) => {
    formData.append('images', file);
  });
  
  const response = await fetch('/api/v1/qa/questions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });
  
  return response.json();
};
```

### Using Axios
```javascript
import axios from 'axios';

const createQuestionWithImages = async (questionData, imageFiles) => {
  const formData = new FormData();
  
  // Add question data
  Object.keys(questionData).forEach(key => {
    formData.append(key, questionData[key]);
  });
  
  // Add images
  imageFiles.forEach(file => {
    formData.append('images', file);
  });
  
  const response = await axios.post('/api/v1/qa/questions', formData, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'multipart/form-data'
    }
  });
  
  return response.data;
};
```

## Security Features

- ✅ File type validation (only images allowed)
- ✅ File size limits (5MB per file)
- ✅ Maximum file count (5 files per upload)
- ✅ User authentication required
- ✅ Proper error handling and logging
- ✅ S3 bucket security (public read, private write)

## Performance Optimizations

- ✅ Streaming uploads to reduce memory usage
- ✅ Progress tracking for large files
- ✅ Cache control headers for better performance
- ✅ Parallel uploads for multiple files
- ✅ Automatic cleanup of failed uploads

## Troubleshooting

### Common Issues

1. **"File size exceeds 5MB limit"**
   - Compress images before upload
   - Use WebP format for better compression

2. **"Only JPEG, PNG, GIF, and WebP images are allowed"**
   - Convert images to supported formats
   - Check file extensions and MIME types

3. **"Maximum 5 images allowed per upload"**
   - Reduce the number of images
   - Split uploads into multiple requests

4. **S3 Upload Failures**
   - Check AWS credentials
   - Verify bucket permissions
   - Ensure bucket exists and is accessible

### Debug Information

The system logs detailed information about uploads:
- Upload progress percentages
- Success/failure messages
- File paths and URLs
- Error details for troubleshooting 