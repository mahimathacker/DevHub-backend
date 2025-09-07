# AWS S3 Setup for Image Uploads

## Problem
The error `AccessControlListNotSupported: The bucket does not allow ACLs` occurs because modern S3 buckets have Object Ownership set to "Bucket owner enforced" which disables ACLs.

## Solution

### 1. Configure S3 Bucket Policy

Add this bucket policy to your S3 bucket to allow public read access:

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/*"
        }
    ]
}
```

### 2. Configure CORS (if needed)

If you're uploading from a web browser, add this CORS configuration:

```json
[
    {
        "AllowedHeaders": [
            "*"
        ],
        "AllowedMethods": [
            "GET",
            "PUT",
            "POST",
            "DELETE"
        ],
        "AllowedOrigins": [
            "*"
        ],
        "ExposeHeaders": []
    }
]
```

### 3. Environment Variables

Make sure these environment variables are set:

```env
AWS_ACCESS_KEY=your_access_key
AWS_SECRET_KEY=your_secret_key
AWS_REGION=your_region
AWS_BUCKET_NAME=your_bucket_name
```

### 4. IAM Permissions

Ensure your IAM user/role has these permissions:

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": [
                "s3:PutObject",
                "s3:GetObject",
                "s3:DeleteObject"
            ],
            "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/*"
        }
    ]
}
```

## Alternative: Use ACLs (if bucket allows)

If your bucket supports ACLs, you can modify the upload function to include:

```typescript
ACL: 'public-read'
```

But this is not recommended for new buckets as ACLs are being phased out.

## Testing

After configuration, test the upload functionality:

```bash
curl -X POST http://localhost:5051/api/v1/qa/questions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "title=Test Question" \
  -F "description=Test Description" \
  -F "category_id=YOUR_CATEGORY_ID" \
  -F "images=@/path/to/image.jpg"
```

## Security Notes

- The bucket policy above makes all objects publicly readable
- Consider implementing signed URLs for private content
- Use CloudFront for better performance and security
- Regularly audit bucket permissions 