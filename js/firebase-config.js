// PASTE your Firebase web config here (Firebase Console > Project settings > Your apps > Web app).
// These values are public by design. Security comes from firestore.rules, not from hiding them.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDiDkvBR-SKmbtIELIlUugg20DQOyTeqA8",
  authDomain: "nexxoapps1.firebaseapp.com",
  projectId: "nexxoapps1",
  storageBucket: "nexxoapps1.firebasestorage.app",
  messagingSenderId: "807184378381",
  appId: "1:807184378381:web:135edfe201b1f8d5924344"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
