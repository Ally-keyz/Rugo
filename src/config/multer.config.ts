import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { BadRequestException } from '@nestjs/common';
import * as multer from 'multer';

export const imageFileFilter = (req, file, callback) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedMimes.includes(file.mimetype)) {
    return callback(
      new BadRequestException({
        success: false,
        message: {
          en: 'Only JPEG, PNG, and WebP images are allowed.',
          rw: 'Amafoto ya JPEG, PNG, na WebP gusa ni yemewe.',
        },
      }),
      false,
    );
  }
  callback(null, true);
};

export const multerOptions: MulterOptions = {
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 20,
  },
};

export const singleImageOptions: MulterOptions = {
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
};
