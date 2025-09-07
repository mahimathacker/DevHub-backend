
import multer from 'multer';
import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { env } from '../utils/env';

// Supported image types
const ALLOWED_IMAGE_TYPES = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp'
];

// Maximum file size (5MB)
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_FILE_SIZE,
    },
    fileFilter: (req: any, file: any, cb: any) => {
        // Check file type
        if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
            return cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed'), false);
        }
        
        // Check file size
        if (file.size > MAX_FILE_SIZE) {
            return cb(new Error('File size exceeds 5MB limit'), false);
        }
        
        cb(null, true);
    },
});

// Enhanced S3 upload function with better error handling
export async function uploadToS3Stream(fileBuffer: Buffer, fileName: string, contentType: string): Promise<string> {
    // Validate input parameters
    if (!fileBuffer || fileBuffer.length === 0) {
        throw new Error('File buffer is empty or invalid');
    }
    
    if (!fileName || fileName.trim() === '') {
        throw new Error('File name is required');
    }
    
    if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
        throw new Error('Invalid content type. Only images are allowed');
    }
    
    // Validate file size
    if (fileBuffer.length > MAX_FILE_SIZE) {
        throw new Error('File size exceeds 5MB limit');
    }

    const s3Client = new S3Client({
        region: env.AWS_REGION,
        credentials: {
            accessKeyId: env.AWS_ACCESS_KEY,
            secretAccessKey: env.AWS_SECRET_KEY,
        }
    });

    const upload = new Upload({
        client: s3Client,
        params: {
            Bucket: env.AWS_BUCKET_NAME,
            Key: fileName,
            Body: fileBuffer,
            ContentType: contentType,
            CacheControl: 'public, max-age=31536000', // 1 year cache
            // Note: ACL is removed because the bucket doesn't allow ACLs
            // Make sure the bucket has a public read policy configured
        }
    });

    try {
        // Add upload progress logging
        upload.on("httpUploadProgress", (progress) => {
            if (progress.loaded && progress.total) {
                const percentage = Math.round((progress.loaded / progress.total) * 100);
                console.log(`Upload progress for ${fileName}: ${percentage}%`);
            }
        });
        
        await upload.done();
        
        // Generate the public URL
        const encodedKey = encodeURIComponent(fileName);
        const url = `https://${env.AWS_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${encodedKey}`;
        
        console.log(`Successfully uploaded ${fileName} to S3`);
        return url;

    } catch (error) {
        console.error('S3 upload error:', error);
        throw new Error(`Failed to upload file to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

// Function to upload multiple images for Q&A
export async function uploadMultipleImagesToS3(files: Express.Multer.File[], userId: string, type: 'questions' | 'answers'): Promise<string[]> {
    if (!files || files.length === 0) {
        return [];
    }
    
    if (files.length > 5) {
        throw new Error('Maximum 5 images allowed per upload');
    }
    
    const uploadPromises = files.map(async (file, index) => {
        const timestamp = Date.now();
        const fileName = `${type}/${userId}/${timestamp}-${index}-${file.originalname}`;
        
        try {
            return await uploadToS3Stream(file.buffer, fileName, file.mimetype);
        } catch (error) {
            console.error(`Failed to upload image ${index}:`, error);
            throw error;
        }
    });
    
    try {
        const urls = await Promise.all(uploadPromises);
        console.log(`Successfully uploaded ${urls.length} images for ${type}`);
        return urls;
    } catch (error) {
        console.error('Failed to upload multiple images:', error);
        throw error;
    }
}

// Function to delete image from S3 (for cleanup)
export async function deleteImageFromS3(imageUrl: string): Promise<void> {
    try {
        const s3Client = new S3Client({
            region: env.AWS_REGION,
            credentials: {
                accessKeyId: env.AWS_ACCESS_KEY,
                secretAccessKey: env.AWS_SECRET_KEY,
            }
        });
        
        // Extract key from URL
        const url = new URL(imageUrl);
        const key = decodeURIComponent(url.pathname.substring(1)); // Remove leading slash
        
        const { DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
        
        await s3Client.send(new DeleteObjectsCommand({
            Bucket: env.AWS_BUCKET_NAME,
            Delete: {
                Objects: [{ Key: key }]
            }
        }));
        
        console.log(`Successfully deleted image: ${key}`);
    } catch (error) {
        console.error('Failed to delete image from S3:', error);
        // Don't throw error for cleanup operations
    }
}
