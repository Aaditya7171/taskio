import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/database';
import { ApiResponse } from '../types';
import { sendPasswordResetEmail, send2FAEmail } from '../services/emailService';

const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      res.status(400).json({
        success: false,
        error: 'User already exists with this email'
      } as ApiResponse);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO users (name, email, password_hash, email_verified, task_reminders_enabled)
       VALUES ($1, $2, $3, FALSE, FALSE)
       RETURNING id, name, email, age, profile_picture_url, email_verified, task_reminders_enabled, created_at, updated_at`,
      [name, email, passwordHash]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { userId: user.id },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      data: { user, token },
      message: 'User registered successfully'
    } as ApiResponse);
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register user'
    } as ApiResponse);
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: 'Email and password are required'
      } as ApiResponse);
      return;
    }

    const result = await query(
      `SELECT id, stack_user_id, name, email, password_hash, age, profile_picture_url,
              email_verified, task_reminders_enabled, two_factor_enabled, created_at, updated_at
       FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      } as ApiResponse);
      return;
    }

    const user = result.rows[0];

    if (!user.password_hash) {
      res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      } as ApiResponse);
      return;
    }

    let isValidPassword = false;
    try {
      isValidPassword = await bcrypt.compare(password, user.password_hash);
    } catch (bcryptError: any) {
      console.error('Bcrypt comparison error:', bcryptError.message);
      res.status(500).json({
        success: false,
        error: 'Authentication error'
      } as ApiResponse);
      return;
    }

    if (!isValidPassword) {
      res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      } as ApiResponse);
      return;
    }

    if (user.two_factor_enabled && user.email_verified) {
      const otp = generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await query(
        `UPDATE users
         SET otp_token = $1, otp_expires = $2, otp_purpose = '2fa_login', updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [otp, expiresAt, user.id]
      );

      await send2FAEmail(user.email, otp, user.name);

      res.json({
        success: true,
        data: {
          requires2FA: true,
          userId: user.id
        },
        message: '2FA code sent to your email'
      } as ApiResponse);
      return;
    }

    const token = jwt.sign(
      { userId: user.id },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const { password_hash, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: {
        user: userWithoutPassword,
        token
      },
      message: 'Login successful'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Login error:', error.message);

    if (error.code === 'ECONNRESET' || error.code === 'ENOTFOUND') {
      res.status(503).json({
        success: false,
        error: 'Database connection error. Please try again later.'
      } as ApiResponse);
    } else if (error.code === '28P01') {
      res.status(503).json({
        success: false,
        error: 'Database authentication failed'
      } as ApiResponse);
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to login'
      } as ApiResponse);
    }
  }
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Access token required'
      } as ApiResponse);
      return;
    }

    const decoded = jwt.verify(token, getJwtSecret()) as any;

    if (!decoded || !decoded.userId) {
      res.status(401).json({
        success: false,
        error: 'Invalid token'
      } as ApiResponse);
      return;
    }

    const newToken = jwt.sign(
      { userId: decoded.userId },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: { token: newToken },
      message: 'Token refreshed successfully'
    } as ApiResponse);
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      error: 'Failed to refresh token'
    } as ApiResponse);
  }
};

export const verify2FA = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, otp } = req.body;

    if (!userId || !otp) {
      res.status(400).json({
        success: false,
        error: 'User ID and OTP are required'
      } as ApiResponse);
      return;
    }

    const result = await query(
      `SELECT id, stack_user_id, name, email, age, profile_picture_url,
              email_verified, task_reminders_enabled, two_factor_enabled,
              otp_token, otp_expires, otp_purpose, created_at, updated_at
       FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'User not found'
      } as ApiResponse);
      return;
    }

    const user = result.rows[0];

    if (!user.otp_token || user.otp_purpose !== '2fa_login') {
      res.status(400).json({
        success: false,
        error: 'No 2FA code found. Please try logging in again.'
      } as ApiResponse);
      return;
    }

    if (new Date() > new Date(user.otp_expires)) {
      res.status(400).json({
        success: false,
        error: '2FA code has expired. Please try logging in again.'
      } as ApiResponse);
      return;
    }

    if (user.otp_token !== otp) {
      res.status(400).json({
        success: false,
        error: 'Invalid 2FA code'
      } as ApiResponse);
      return;
    }

    await query(
      `UPDATE users
       SET otp_token = NULL, otp_expires = NULL, otp_purpose = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    const token = jwt.sign(
      { userId: user.id },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const { otp_token, otp_expires, otp_purpose, ...userWithoutSensitive } = user;

    res.json({
      success: true,
      data: {
        user: userWithoutSensitive,
        token
      },
      message: '2FA verification successful'
    } as ApiResponse);
  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify 2FA code'
    } as ApiResponse);
  }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({
        success: false,
        error: 'Email is required'
      } as ApiResponse);
      return;
    }

    const result = await query(
      'SELECT id, name, email, email_verified FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      res.json({
        success: true,
        message: 'If an account with this email exists, a password reset code has been sent.'
      } as ApiResponse);
      return;
    }

    const user = result.rows[0];

    if (!user.email_verified) {
      res.status(400).json({
        success: false,
        error: 'Please verify your email address first'
      } as ApiResponse);
      return;
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await query(
      `UPDATE users
       SET otp_token = $1, otp_expires = $2, otp_purpose = 'forgot_password', updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [otp, expiresAt, user.id]
    );

    await sendPasswordResetEmail(user.email, otp, user.name);

    res.json({
      success: true,
      message: 'Password reset code sent to your email'
    } as ApiResponse);
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send password reset code'
    } as ApiResponse);
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      res.status(400).json({
        success: false,
        error: 'Email, OTP, and new password are required'
      } as ApiResponse);
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long'
      } as ApiResponse);
      return;
    }

    const result = await query(
      `SELECT id, name, email, otp_token, otp_expires, otp_purpose
       FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: 'User not found'
      } as ApiResponse);
      return;
    }

    const user = result.rows[0];

    if (!user.otp_token || user.otp_purpose !== 'forgot_password') {
      res.status(400).json({
        success: false,
        error: 'No password reset code found. Please request a new one.'
      } as ApiResponse);
      return;
    }

    if (new Date() > new Date(user.otp_expires)) {
      res.status(400).json({
        success: false,
        error: 'Password reset code has expired. Please request a new one.'
      } as ApiResponse);
      return;
    }

    if (user.otp_token !== otp) {
      res.status(400).json({
        success: false,
        error: 'Invalid password reset code'
      } as ApiResponse);
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await query(
      `UPDATE users
       SET password_hash = $1, otp_token = NULL, otp_expires = NULL, otp_purpose = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [passwordHash, user.id]
    );

    res.json({
      success: true,
      message: 'Password reset successfully'
    } as ApiResponse);
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset password'
    } as ApiResponse);
  }
};

export const googleAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    const { googleUser, idToken } = req.body;

    if (!googleUser || !idToken) {
      res.status(400).json({
        success: false,
        error: 'Google user data and ID token are required'
      } as ApiResponse);
      return;
    }

    const { uid, email, displayName, photoURL, emailVerified } = googleUser;

    if (!email) {
      res.status(400).json({
        success: false,
        error: 'Email is required from Google account'
      } as ApiResponse);
      return;
    }

    const existingUserResult = await query(
      'SELECT * FROM users WHERE email = $1 OR google_id = $2',
      [email, uid]
    );

    let user;

    if (existingUserResult.rows.length > 0) {
      user = existingUserResult.rows[0];

      await query(
        `UPDATE users
         SET google_id = $1,
             profile_picture_url = COALESCE(profile_picture_url, $2),
             email_verified = CASE WHEN email_verified = false THEN $3 ELSE email_verified END,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [uid, photoURL, emailVerified, user.id]
      );

      const updatedUserResult = await query(
        'SELECT * FROM users WHERE id = $1',
        [user.id]
      );
      user = updatedUserResult.rows[0];
    } else {
      const userId = randomUUID();

      await query(
        `INSERT INTO users (
          id, google_id, name, email, profile_picture_url,
          email_verified, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [userId, uid, displayName, email, photoURL, emailVerified]
      );

      const newUserResult = await query(
        'SELECT * FROM users WHERE id = $1',
        [userId]
      );
      user = newUserResult.rows[0];
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        authMethod: 'google'
      },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const { password_hash, password_reset_token, password_reset_expires, otp_token, otp_expires, otp_purpose, ...safeUser } = user;

    res.json({
      success: true,
      data: {
        user: safeUser,
        token,
        authMethod: 'google'
      },
      message: 'Google authentication successful'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Google authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Google authentication failed'
    } as ApiResponse);
  }
};
