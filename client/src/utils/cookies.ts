import Cookies from 'js-cookie';

const COOKIE_OPTIONS = {
  expires: 30,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/'
};

export const COOKIE_KEYS = {
  THEME: 'taskio_theme',
  AUTH_TOKEN: 'taskio_auth_token',
  USER_DATA: 'taskio_user_data'
};

export const cookieUtils = {
  set: (key: string, value: any, options?: Cookies.CookieAttributes) => {
    try {
      const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
      Cookies.set(key, serializedValue, { ...COOKIE_OPTIONS, ...options });
      return true;
    } catch (error) {
      console.error('Error setting cookie:', error);
      return false;
    }
  },

  get: <T = any>(key: string, defaultValue?: T): T | null => {
    try {
      const value = Cookies.get(key);
      if (!value) return defaultValue || null;

      try {
        return JSON.parse(value);
      } catch {
        return value as T;
      }
    } catch (error) {
      console.error('Error getting cookie:', error);
      return defaultValue || null;
    }
  },

  remove: (key: string) => {
    try {
      Cookies.remove(key, { path: '/' });
      return true;
    } catch (error) {
      console.error('Error removing cookie:', error);
      return false;
    }
  },

  exists: (key: string): boolean => {
    return Cookies.get(key) !== undefined;
  },

  clearAll: () => {
    try {
      Object.values(COOKIE_KEYS).forEach(key => {
        Cookies.remove(key, { path: '/' });
      });
      return true;
    } catch (error) {
      console.error('Error clearing cookies:', error);
      return false;
    }
  }
};

export const themeCookies = {
  setTheme: (theme: 'light' | 'dark' | 'system') => {
    return cookieUtils.set(COOKIE_KEYS.THEME, theme);
  },

  getTheme: (): 'light' | 'dark' | 'system' => {
    return cookieUtils.get(COOKIE_KEYS.THEME, 'system') || 'system';
  },

  removeTheme: () => {
    return cookieUtils.remove(COOKIE_KEYS.THEME);
  }
};

export const authCookies = {
  setAuthToken: (token: string) => {
    return cookieUtils.set(COOKIE_KEYS.AUTH_TOKEN, token, {
      expires: 7,
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production'
    });
  },

  getAuthToken: (): string | null => {
    return cookieUtils.get(COOKIE_KEYS.AUTH_TOKEN);
  },

  removeAuthToken: () => {
    return cookieUtils.remove(COOKIE_KEYS.AUTH_TOKEN);
  },

  setUserData: (userData: any) => {
    return cookieUtils.set(COOKIE_KEYS.USER_DATA, userData, {
      expires: 7
    });
  },

  getUserData: (): any => {
    return cookieUtils.get(COOKIE_KEYS.USER_DATA);
  },

  removeUserData: () => {
    return cookieUtils.remove(COOKIE_KEYS.USER_DATA);
  },

  clearAuthCookies: () => {
    authCookies.removeAuthToken();
    authCookies.removeUserData();
  }
};

export default cookieUtils;
