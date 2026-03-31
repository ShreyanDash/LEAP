import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  increment,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDWiD0ut5zN7UI9r7-aYRUcXbetyQLIWaE",
  authDomain: "leap-2af75.firebaseapp.com",
  projectId: "leap-2af75",
  storageBucket: "leap-2af75.firebasestorage.app",
  messagingSenderId: "379274521865",
  appId: "1:379274521865:web:58766be3d6585a392037d8",
  measurementId: "G-Q1N84YFZJQ"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// ─── Auth helpers ───

export async function loginWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signupWithEmail(
  email: string,
  password: string,
  name: string,
  ageGroup: string
) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });

  // Create Firestore profile
  await setDoc(doc(db, 'users', cred.user.uid), {
    uid: cred.user.uid,
    name,
    email,
    ageGroup,
    role: 'student',
    xp: 0,
    level: 'Beginner Explorer',
    streak: 0,
    lastActive: serverTimestamp(),
    createdAt: serverTimestamp(),
  });

  return cred.user;
}

export async function loginWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  const userDoc = await getDoc(doc(db, 'users', cred.user.uid));

  if (!userDoc.exists()) {
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      name: cred.user.displayName || 'User',
      email: cred.user.email || '',
      ageGroup: 'young-adult',
      role: 'student',
      xp: 0,
      level: 'Beginner Explorer',
      streak: 0,
      lastActive: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  }

  return cred.user;
}

export async function logout() {
  await signOut(auth);
}

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ─── Profile helpers ───

export async function getUserProfile(uid: string) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function addXP(uid: string, xp: number, activity: string) {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) return;

  const data = snap.data();
  const newXP = (data.xp || 0) + xp;
  const newLevel = getLevel(newXP);

  await updateDoc(ref, {
    xp: increment(xp),
    level: newLevel,
    lastActive: serverTimestamp(),
  });

  return { xp: newXP, level: newLevel };
}

export async function updateStreak(uid: string) {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) return { streak: 0 };

  const data = snap.data();
  const lastActive = data.lastActive?.toDate?.() || new Date(0);
  const now = new Date();
  const diffHours =
    (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60);

  let newStreak = data.streak || 0;
  if (diffHours >= 24 && diffHours < 48) {
    newStreak += 1;
  } else if (diffHours >= 48) {
    newStreak = 1;
  }

  await updateDoc(ref, {
    streak: newStreak,
    lastActive: serverTimestamp(),
  });

  return { streak: newStreak };
}

function getLevel(xp: number): string {
  if (xp >= 1000) return 'Language Legend';
  if (xp >= 600) return 'Master Translator';
  if (xp >= 300) return 'Word Scholar';
  if (xp >= 100) return 'Eager Explorer';
  return 'Beginner Explorer';
}
