import { Response, NextFunction } from 'express';
import cache from '../config/redis';
import { AuthRequest } from './auth';

const generateCacheKey = (req: AuthRequest): string => {
  const userId = req.user?.id || 'anonymous';
  const query = JSON.stringify(req.query);
  return `cache:${userId}:${req.method}:${req.path}:${query}`;
};

export const cacheMiddleware = (expireInSeconds: number = 300) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') {
      return next();
    }

    const cacheKey = generateCacheKey(req);

    try {
      const cachedData = await cache.get(cacheKey);
      if (cachedData) {
        return res.json(cachedData);
      }

      const originalJson = res.json;
      res.json = function(data: any) {
        cache.set(cacheKey, data, expireInSeconds).catch(err => {
          console.error('Failed to cache response:', err);
        });
        return originalJson.call(this, data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      next();
    }
  };
};

export const userCacheMiddleware = (expireInSeconds: number = 600) => {
  return cacheMiddleware(expireInSeconds);
};

export const publicCacheMiddleware = (expireInSeconds: number = 1800) => {
  return cacheMiddleware(expireInSeconds);
};

export const invalidateCache = (patterns: string[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const userId = req.user?.id;
    const originalJson = res.json;
    const originalSend = res.send;

    const invalidateCacheOnSuccess = () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        patterns.forEach(pattern => {
          const cacheKey = pattern.replace(':userId', userId || 'anonymous');
          cache.del(cacheKey).catch(err => {
            console.error('Failed to invalidate cache:', err);
          });
        });
      }
    };

    res.json = function(data: any) {
      invalidateCacheOnSuccess();
      return originalJson.call(this, data);
    };

    res.send = function(data: any) {
      invalidateCacheOnSuccess();
      return originalSend.call(this, data);
    };

    next();
  };
};

export const invalidateUserTasks = invalidateCache([
  'cache::userId:GET:/api/tasks:{}',
  'cache::userId:GET:/api/tasks/stats:{}',
  'cache::userId:GET:/api/dashboard:{}'
]);

export const invalidateUserProfile = invalidateCache([
  'cache::userId:GET:/api/profile:{}',
  'cache::userId:GET:/api/auth/me:{}'
]);

export const invalidateUserHabits = invalidateCache([
  'cache::userId:GET:/api/habits:{}',
  'cache::userId:GET:/api/habits/stats:{}'
]);

export const invalidateUserNotes = invalidateCache([
  'cache::userId:GET:/api/notes:{}'
]);

export default cacheMiddleware;
