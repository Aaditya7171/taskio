import multer from 'multer';
import { Request } from 'express';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const storage = multer.memoryStorage();

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain', 'text/csv',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg'
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not allowed. Allowed types: ${allowedMimeTypes.join(', ')}`));
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter
});

export const uploadFile = async (
  file: Express.Multer.File,
  folder: string = 'taskio'
): Promise<{
  success: boolean;
  url?: string;
  publicId?: string;
  error?: string;
}> => {
  try {
    const fileExtension = path.extname(file.originalname);
    const fileName = `${uuidv4()}${fileExtension}`;
    return await uploadToCloudinary(file.buffer, fileName, folder);
  } catch (error: any) {
    console.error('Upload service error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const deleteFile = async (publicId: string): Promise<{
  success: boolean;
  error?: string;
}> => {
  try {
    return await deleteFromCloudinary(publicId);
  } catch (error: any) {
    console.error('Delete service error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const getPublicIdFromUrl = (url: string): string | null => {
  try {
    const regex = /\/v\d+\/(.+)\.\w+$/;
    const match = url.match(regex);
    return match && match[1] ? match[1] : null;
  } catch (error) {
    console.error('Error extracting public ID:', error);
    return null;
  }
};

export const getFileType = (mimetype: string): 'image' | 'document' | 'video' | 'audio' | 'other' => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  if (
    mimetype === 'application/pdf' ||
    mimetype === 'application/msword' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimetype === 'application/vnd.ms-excel' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mimetype === 'application/vnd.ms-powerpoint' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
    mimetype === 'text/plain' ||
    mimetype === 'text/csv'
  ) {
    return 'document';
  }
  return 'other';
};
