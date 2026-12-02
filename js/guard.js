import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut, sendEmailVerification } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export function guard(requiredRole) {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, async (user) => {
      if (!user) return location.replace("index.html");
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const profile = snap.exists() ? snap.data() : null;
        if (!profile) { alert("No user record found in Firestore for " + user.email); return; }
        if (profile.status === "banned") { await signOut(auth); return location.replace("index.html"); }
        if (requiredRole === "admin" && profile.role !== "admin") return location.replace("dashboard.html");
        if (requiredRole === "user" && profile.role === "admin") return location.replace("admin.html");
        resolve({ user, profile });
      } catch (e) {
        alert("Firestore error: " + e.code + " - " + e.message);
      }
    });
  });
}
export const logout = () => signOut(auth).then(() => location.replace("index.html"));
export const resendVerify = () => sendEmailVerification(auth.currentUser);
