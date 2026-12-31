import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyBxrpRKCfpyI0DSdDr7VHvS7uh9dzblWug',
  authDomain: 'taskio-181f9.firebaseapp.com',
  projectId: 'taskio-181f9',
  storageBucket: 'taskio-181f9.firebasestorage.app',
  messagingSenderId: '414130592765',
  appId: '1:414130592765:web:ddf0896704bef406741794',
  measurementId: 'G-Y4743Q0J73'
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export default app;
