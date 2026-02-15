/**
 * SKP Travels - Firebase Configuration
 * Firebase v9 Modular SDK (compat mode for vanilla JS / CDN usage)
 * 
 * IMPORTANT: Replace the firebaseConfig values below with your
 * actual Firebase project credentials from:
 * https://console.firebase.google.com → Project Settings → General → Your apps
 * 
 * Firestore Database Rules (set in Firebase Console → Firestore → Rules):
 * 
 * rules_version = '2';
 * service cloud.firestore {
 *   match /databases/{database}/documents {
 *     match /bookings/{bookingId} {
 *       allow read, write: if true;
 *     }
 *   }
 * }
 * 
 * NOTE: The above rules allow open read/write for development.
 * For production, restrict writes and add authentication.
 */

// ============================================
// 🔥 REPLACE WITH YOUR FIREBASE CONFIG
// ============================================
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Only initialize Firebase if real credentials are provided
let db = null;

if (firebaseConfig.apiKey !== "YOUR_API_KEY" && firebaseConfig.projectId !== "YOUR_PROJECT_ID") {
    try {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        window.db = db;
        window.firebase = firebase;
        console.log('🔥 Firebase initialized successfully');
    } catch (error) {
        console.warn('⚠️ Firebase initialization failed:', error.message);
        console.log('📦 Using localStorage fallback for bookings.');
        db = null;
        window.db = null;
    }
} else {
    console.log('📦 Firebase not configured. Using localStorage for bookings.');
    console.log('� To enable cloud sync, replace YOUR_API_KEY in js/firebase-config.js with your Firebase credentials.');
    window.db = null;
    window.firebase = typeof firebase !== 'undefined' ? firebase : undefined;
}

// Export firebaseConfig globally for checks
window.firebaseConfig = firebaseConfig;
