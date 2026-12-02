import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut, sendEmailVerification } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Resolves with {user, profile}. Redirects if not signed in or wrong role.
export function guard(requiredRole) {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, async (user) => {
      if (!user) return location.replace("index.html");
      const snap = await getDoc(doc(db, "users", user.uid));
      const profile = snap.exists() ? snap.data() : null;
      if (!profile || profile.status === "banned") { await signOut(auth); return location.replace("index.html"); }
      if (requiredRole === "admin" && profile.role !== "admin") return location.replace("dashboard.html");
      if (requiredRole === "user" && profile.role === "admin") return location.replace("admin.html");
      resolve({ user, profile });
    });
  });
}
export const logout = () => signOut(auth).then(() => location.replace("index.html"));
export const resendVerify = () => sendEmailVerification(auth.currentUser);
