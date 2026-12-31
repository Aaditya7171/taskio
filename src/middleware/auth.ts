import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../config/database';
import { User } from '../types';

export const SAFE_USER_COLUMNS = `
  id, stack_user_id, name, email, age, profile_picture_url,
  email_verified, task_reminders_enabled, two_factor_enabled,
  alerts_enabled, alerts_activated_at, created_at, updated_at
`;

export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
};

export interface AuthRequest extends Request {
  user?: User;
  file?: Express.Multer.File;
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Access token required'
      });
      return;
    }

    let user: User | null = null;

    try {
      const decoded = jwt.verify(token, getJwtSecret()) as any;

      if (decoded && decoded.userId) {
        const result = await query(
          `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = $1`,
          [decoded.userId]
        );

        if (result.rows.length > 0) {
          user = result.rows[0];
        }
      }
    } catch (jwtError: any) {
      console.warn('JWT verification failed:', jwtError?.message || 'Unknown error');
    }

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({
      success: false,
      error: 'Authentication failed'
    });
  }
};
