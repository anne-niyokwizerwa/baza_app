import { initializeApp } from "firebase/app";
import { 
    getAuth, 
    GoogleAuthProvider, 
    signInWithPopup, 
    signInWithRedirect, 
    getRedirectResult 
} from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAVFF-2hxh2xpj44d5vOcHl8557h2QdS1A",
    authDomain: "baza-db50c.firebaseapp.com",
    projectId: "baza-db50c",
    storageBucket: "baza-db50c.firebasestorage.app",
    messagingSenderId: "1096577175590",
    appId: "1:1096577175590:web:798107404d3b668e9716e7"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Force Google to show the account selection screen every time
googleProvider.setCustomParameters({
    prompt: "select_account"
});

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const signInWithGoogleRedirect = () => signInWithRedirect(auth, googleProvider);
export const checkGoogleRedirectResult = () => getRedirectResult(auth);