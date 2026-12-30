import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

// Everyone shares one Firebase account. Its password is checked by Firebase and
// must never be written in this code, which is public.
const STAFF_EMAIL = 'staff@lampoon-ads.invalid';

// Resolves to an error message, or null once signed in.
export async function signIn(password) {
  try {
    await signInWithEmailAndPassword(auth, STAFF_EMAIL, password);
    return null;
  } catch (err) {
    return {
      'auth/network-request-failed': 'You seem to be offline. Check your connection and try again.',
      'auth/too-many-requests': 'Too many tries. Wait a moment, then try again.',
    }[err.code] || 'That’s not the password. Try again.';
  }
}
