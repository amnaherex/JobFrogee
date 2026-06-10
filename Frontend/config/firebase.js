// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC-tI8URV6-ltu-97fQBP75Blpjc5252hE",
  authDomain: "jobforge-259c2.firebaseapp.com",
  projectId: "jobforge-259c2",
  storageBucket: "jobforge-259c2.firebasestorage.app",
  messagingSenderId: "1006591808634",
  appId: "1:1006591808634:web:019910867ae47fdb1d17c3",
  measurementId: "G-9Y01QRGDGT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Get Firebase Auth instance
const auth = firebase.auth();

console.log('✅ Firebase initialized');