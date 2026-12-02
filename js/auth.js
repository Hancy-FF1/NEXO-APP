import { auth, db } from "./firebase-config.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, toast, setLoading, friendly } from "./ui.js";

const mode = { v: "login" };
const show = (m) => {
  mode.v = m;
  $("#nameWrap").hidden = m !== "register";
  $("#passWrap").hidden = m === "reset";
  $("#submit").textContent = { login: "Login", register: "Create account", reset: "Send reset link" }[m];
  $("#submit").dataset.t = $("#submit").textContent;
  $("#title").textContent = { login: "Welcome back", register: "Join NEXO EARN", reset: "Reset password" }[m];
  document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("on", b.dataset.mode === m));
};
document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => show(b.dataset.mode));

// Referral link: index.html?ref=NXABC123
try {
  const r = new URLSearchParams(location.search).get("ref");
  if (r && /^[A-Za-z0-9]{4,12}$/.test(r)) localStorage.setItem("nx_ref", r.toUpperCase());
} catch {}

async function route(user) {
  const snap = await getDoc(doc(db, "users", user.uid));
  location.replace(snap.exists() && snap.data().role === "admin" ? "admin.html" : "dashboard.html");
}

$("#form").onsubmit = async (e) => {
  e.preventDefault();
  const btn = $("#submit"), email = $("#email").value.trim(), pass = $("#password").value;
  setLoading(btn, true);
  try {
    if (mode.v === "reset") {
      await sendPasswordResetEmail(auth, email);
      toast("Reset link sent. Check your email.");
    } else if (mode.v === "register") {
      const name = $("#name").value.trim();
      if (name.length < 2) throw { code: "x", message: "Enter your name" };
      if (pass.length < 8) throw { code: "auth/weak-password" };
      const { user } = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(user, { displayName: name });
      const code = "NX" + user.uid.slice(0, 6).toUpperCase();
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid, displayName: name, email, role: "user",
        blueTick: false, blueTickExpiry: null, status: "active",
        userCode: code, createdAt: serverTimestamp()
      });
      let ref = null;
      try { ref = localStorage.getItem("nx_ref"); } catch {}
      if (ref && ref !== code) {
        await setDoc(doc(db, "referrals", user.uid), {
          referredUid: user.uid, referredName: name, referrerCode: ref,
          status: "pending", verified: false, createdAt: serverTimestamp()
        }).catch(() => {});
        try { localStorage.removeItem("nx_ref"); } catch {}
      }
      await sendEmailVerification(user);
      await signOut(auth);
      toast("Account created! NEXO EARN sent a verification link to " + email + ". Open your email (check Spam too), click the link, then login.", "ok", 9000);
      show("login");
    } else {
      const { user } = await signInWithEmailAndPassword(auth, email, pass);
      if (!user.emailVerified) {
        await sendEmailVerification(user).catch(() => {});
        await signOut(auth);
        throw { code: "x", message: "Email not verified. NEXO EARN sent a new verification link to your email. Verify it, then login." };
      }
      toast("Login successful! Welcome to NEXO EARN.");
      setTimeout(() => route(user), 1000);
    }
  } catch (err) { toast(err.code === "x" ? err.message : friendly(err), "err", 7000); }
  setLoading(btn, false);
};
show("login");
