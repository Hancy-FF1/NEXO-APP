export const $ = (s) => document.querySelector(s);
export function toast(msg, type = "ok", ms = 3500) {
  const t = document.createElement("div");
  t.className = "toast " + type; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
export function setLoading(btn, on) { btn.disabled = on; btn.dataset.t ??= btn.textContent; btn.textContent = on ? "Please wait…" : btn.dataset.t; }
export const rs = (n) => "Rs. " + Number(n || 0).toLocaleString("en-IN");
export function friendly(e) {
  const m = {
    "auth/email-already-in-use": "This email is already registered.",
    "auth/invalid-credential": "Wrong email or password.",
    "auth/invalid-email": "Invalid email address.",
    "auth/weak-password": "Password must be at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
    "auth/network-request-failed": "No internet connection."
  };
  return m[e.code] || "Something went wrong. Try again.";
}
