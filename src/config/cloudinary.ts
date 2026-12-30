import { v2 as cloudinary } from 'cloudinary';

const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

interface UploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  error?: string;
}

export const uploadToCloudinary = async (
  fileBuffer: Buffer,
  fileName: string,
  folder: string = 'taskio'
): Promise<UploadResult> => {
  if (!hasCloudinaryConfig) {
    return { success: false, error: 'Cloudinary environment variables are not configured' };
  }

  try {
    return await new Promise<UploadResult>((resolve) => {
      cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: fileName,
          resource_type: 'auto',
          overwrite: true,
          invalidate: true,
          transformation: [
            { quality: 'auto:good' },
            { fetch_format: 'auto' }
          ]
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            resolve({ success: false, error: error.message });
          } else if (result) {
            resolve({
              success: true,
              url: result.secure_url,
              publicId: result.public_id
            });
          } else {
            resolve({ success: false, error: 'Unknown upload error' });
          }
        }
      ).end(fileBuffer);
    });
  } catch (error: any) {
    console.error('Cloudinary upload error:', error);
    return { success: false, error: error.message };
  }
};

export const deleteFromCloudinary = async (publicId: string): Promise<{
  success: boolean;
  error?: string;
}> => {
  if (!hasCloudinaryConfig) {
    return { success: false, error: 'Cloudinary environment variables are not configured' };
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId);
    if (result.result === 'ok') {
      return { success: true };
    }
    console.error('Failed to delete from Cloudinary:', result);
    return { success: false, error: 'Failed to delete file' };
  } catch (error: any) {
    console.error('Cloudinary delete error:', error);
    return { success: false, error: error.message };
  }
};

export const testCloudinaryConnection = async (): Promise<{
  success: boolean;
  error?: string;
}> => {
  if (!hasCloudinaryConfig) {
    return { success: false, error: 'Cloudinary environment variables are not configured' };
  }

  try {
    const result = await cloudinary.api.ping();
    if (result.status === 'ok') {
      return { success: true };
    }
    console.error('Cloudinary connection failed:', result);
    return { success: false, error: 'Connection test failed' };
  } catch (error: any) {
    console.error('Cloudinary connection error:', error);
    return { success: false, error: error.message };
  }
};

export default cloudinary;
