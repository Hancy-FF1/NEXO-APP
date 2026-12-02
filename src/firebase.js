// Firebase Web SDK setup. Paste your own Firebase project's web-app config below.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDiDkvBR-SKmbtIELIlUugg20DQOyTeqA8",
    authDomain: "nexxoapps1.firebaseapp.com",
    projectId: "nexxoapps1",
    storageBucket: "nexxoapps1.firebasestorage.app",
    messagingSenderId: "807184378381",
    appId: "1:807184378381:web:135edfe201b1f8d5924344",
  };

const configured = !Object.values(firebaseConfig).some(v => String(v).startsWith("PASTE_"));
let app, auth, db;
if (configured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}
export { app, auth, db, configured };
