import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  UserCredential
} from 'firebase/auth';
import { auth, googleProvider } from '@/config/firebase';
import { authCookies } from '@/utils/cookies';
import { api } from '@/utils/api';

export interface GoogleAuthResult {
  success: boolean;
  user?: any;
  token?: string;
  error?: string;
  requiresVerification?: boolean;
}

export interface GoogleUserInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: boolean;
}

class GoogleAuthService {
  async signInWithPopup(): Promise<GoogleAuthResult> {
    try {
      let result: UserCredential;
      try {
        result = await signInWithPopup(auth, googleProvider);
      } catch (popupError: any) {
        if (
          popupError.code === 'auth/popup-blocked' ||
          popupError.code === 'auth/popup-closed-by-user' ||
          popupError.message?.includes('Cross-Origin-Opener-Policy') ||
          popupError.message?.includes('window.closed')
        ) {
          await this.signInWithRedirect();
          return { success: true };
        }
        throw popupError;
      }

      const user = result.user;
      if (!user) {
        return { success: false, error: 'No user data received from Google' };
      }

      const idToken = await user.getIdToken();
      const googleUserInfo: GoogleUserInfo = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        emailVerified: user.emailVerified
      };

      return await this.authenticateWithBackend(googleUserInfo, idToken);
    } catch (error: any) {
      console.error('Google Sign-In error:', error);

      if (error.code === 'auth/popup-closed-by-user') {
        return { success: false, error: 'Sign-in was cancelled' };
      }
      if (error.code === 'auth/popup-blocked') {
        return { success: false, error: 'Popup was blocked by browser. Please allow popups and try again.' };
      }
      if (error.code === 'auth/cancelled-popup-request') {
        return { success: false, error: 'Another sign-in popup is already open' };
      }

      return { success: false, error: error.message || 'Failed to sign in with Google' };
    }
  }

  async signInWithRedirect(): Promise<void> {
    await signInWithRedirect(auth, googleProvider);
  }

  async handleRedirectResult(): Promise<GoogleAuthResult | null> {
    try {
      const result = await getRedirectResult(auth);
      if (!result) return null;

      const user = result.user;
      const idToken = await user.getIdToken();
      const googleUserInfo: GoogleUserInfo = {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        emailVerified: user.emailVerified
      };

      return await this.authenticateWithBackend(googleUserInfo, idToken);
    } catch (error: any) {
      console.error('Google Sign-In redirect result error:', error);
      return { success: false, error: error.message || 'Failed to handle Google sign-in redirect' };
    }
  }

  private async authenticateWithBackend(googleUser: GoogleUserInfo, idToken: string): Promise<GoogleAuthResult> {
    try {
      const response = await api.post('/auth/google', { googleUser, idToken });

      if (response.data.success && response.data.data) {
        const { user, token } = response.data.data;
        authCookies.setAuthToken(token);
        authCookies.setUserData(user);
        return { success: true, user, token };
      }

      return { success: false, error: response.data.error || 'Backend authentication failed' };
    } catch (error: any) {
      console.error('Backend authentication error:', error);
      return {
        success: false,
        error: error.response?.data?.error || 'Failed to authenticate with server'
      };
    }
  }

  async signOut(): Promise<void> {
    await signOut(auth);
    authCookies.clearAuthCookies();
  }
}

export const googleAuthService = new GoogleAuthService();
export default googleAuthService;
