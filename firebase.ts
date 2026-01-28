import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAT3eX5khTW2JiUctJAzfQA7-HOclKYsxI",
  authDomain: "tasjil-lghiyab.firebaseapp.com",
  projectId: "tasjil-lghiyab",
  storageBucket: "tasjil-lghiyab.firebasestorage.app",
  messagingSenderId: "139376127216",
  appId: "1:139376127216:web:474b931e31685164fee635"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);