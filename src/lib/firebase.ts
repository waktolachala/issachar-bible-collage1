import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  type User,
} from 'firebase/auth';
import {
  initializeFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('public_profile');
facebookProvider.addScope('email');

export const db = initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId);

export const ADMIN_EMAIL = 'waktolachala22@gmail.com';

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithFacebook() {
  const result = await signInWithPopup(auth, facebookProvider);
  return result.user;
}

export function resolveUserIdentityMeta(user: User, fallbackName?: string): {
  verifiedRealName: string;
  identityProvider: string;
  socialProfilePictureUrl: string;
  socialEmailOrId: string;
} {
  const providers = user.providerData || [];
  let identityProvider = 'Verified Student/Staff';
  let providerDisplayName = '';
  let providerPhoto = '';
  let providerEmail = '';

  for (const p of providers) {
    if (p.providerId === 'google.com') {
      identityProvider = 'Google';
      providerDisplayName = p.displayName || providerDisplayName;
      providerPhoto = p.photoURL || providerPhoto;
      providerEmail = p.email || providerEmail;
      break;
    }
    if (p.providerId === 'facebook.com') {
      identityProvider = 'Facebook';
      providerDisplayName = p.displayName || providerDisplayName;
      providerPhoto = p.photoURL || providerPhoto;
      providerEmail = p.email || providerEmail;
      break;
    }
  }

  const rawPhoto = (providerPhoto || user.photoURL || '').trim();
  const safePhoto = /^https?:\/\//i.test(rawPhoto) ? rawPhoto.slice(0, 300) : '';

  return {
    verifiedRealName: (
      providerDisplayName ||
      user.displayName ||
      fallbackName ||
      user.email?.split('@')[0] ||
      'IBC Member'
    )
      .trim()
      .slice(0, 150),
    identityProvider,
    socialProfilePictureUrl: safePhoto,
    socialEmailOrId: (providerEmail || user.email || user.uid || '').trim().slice(0, 200),
  };
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
  }
  try {
    await sendEmailVerification(cred.user);
  } catch (err) {
    console.warn('Email verification dispatch skipped:', err);
  }
  return cred.user;
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function sendVerificationEmailToUser(user: User) {
  await sendEmailVerification(user);
}

export async function sendPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser() {
  await signOut(auth);
}

/**
 * Creates a Firebase Email/Password user using an isolated secondary Firebase App
 * so the currently signed-in Super Admin session stays intact.
 */
export async function createUserAccountAsAdmin(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const secondaryApp =
    getApps().find((a) => a.name === 'AdminProvisioner') ||
    initializeApp(firebaseConfig, 'AdminProvisioner');
  const secondaryAuth = getAuth(secondaryApp);
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email.trim(), password);
  const createdUser = cred.user;
  try {
    if (displayName.trim()) {
      await updateProfile(createdUser, { displayName: displayName.trim().slice(0, 120) });
    }
    try {
      await sendEmailVerification(createdUser);
    } catch (err) {
      console.warn('Email verification dispatch skipped for provisioned user:', err);
    }
  } finally {
    await signOut(secondaryAuth);
  }
  return createdUser;
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
