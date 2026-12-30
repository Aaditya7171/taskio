import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID || '414130592765-your-client-id.apps.googleusercontent.com'
);

export interface GoogleUserInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: boolean;
}

export interface GoogleTokenPayload {
  iss: string;
  aud: string;
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture: string;
  given_name: string;
  family_name: string;
  iat: number;
  exp: number;
}

export async function verifyGoogleToken(idToken: string): Promise<GoogleUserInfo | null> {
  return null;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleTokenPayload | null> {
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return null;
    }

    return payload as GoogleTokenPayload;
  } catch (error) {
    console.error('Google token verification failed:', error);
    return null;
  }
}

export function extractUserInfo(payload: GoogleTokenPayload): GoogleUserInfo {
  return {
    uid: payload.sub,
    email: payload.email,
    displayName: payload.name,
    photoURL: payload.picture,
    emailVerified: payload.email_verified
  };
}
