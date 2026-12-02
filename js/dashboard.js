import { db } from "./firebase-config.js";
import { guard, logout, resendVerify } from "./guard.js";
import { collection, doc, getDoc, getDocs, query, where, orderBy, limit, getCountFromServer } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, rs, toast } from "./ui.js";

const { user, profile } = await guard("user");
$("#hello").textContent = "Hi, " + (profile.displayName || "there");
$("#code").textContent = profile.userCode || "";
$("#logout").onclick = logout;

if (!user.emailVerified) {
  $("#verifyBar").hidden = false;
  $("#resend").onclick = async () => { try { await resendVerify(); toast("Verification email sent."); } catch { toast("Try again later.", "err"); } };
}

const exp = profile.blueTickExpiry?.toDate?.();
const active = profile.blueTick === true && exp && exp > new Date();
$("#tick").textContent = active ? "Active until " + exp.toLocaleDateString() : "Not active";
$("#tick").className = "pill " + (active ? "ok" : "off");

const w = (await getDoc(doc(db, "wallets", user.uid))).data() || {};
$("#avail").textContent = rs(w.available);
$("#pending").textContent = rs(w.pending);
$("#total").textContent = rs(w.totalEarned);
$("#coins").textContent = Number(w.coins || 0).toLocaleString();

try {
  const c = await getCountFromServer(query(collection(db, "campaigns"), where("status", "==", "active")));
  $("#campaigns").textContent = c.data().count;
} catch { $("#campaigns").textContent = "0"; }

function list(el, items, render, empty) {
  el.innerHTML = items.length ? items.map(render).join("") : `<p class="empty">${empty}</p>`;
}
try {
  const tx = await getDocs(query(collection(db, "transactions"), where("userId", "==", user.uid), orderBy("createdAt", "desc"), limit(10)));
  list($("#tx"), tx.docs.map(d => d.data()), t => `<div class="row"><span>${t.type || ""}</span><b>${rs(t.amount)}</b><small>${t.status || ""}</small></div>`, "No transactions yet.");
} catch { $("#tx").innerHTML = '<p class="empty">No transactions yet.</p>'; }
try {
  const n = await getDocs(query(collection(db, "notifications"), where("userId", "==", user.uid), orderBy("createdAt", "desc"), limit(10)));
  list($("#notes"), n.docs.map(d => d.data()), t => `<div class="row"><span>${t.title || ""}</span></div>`, "No notifications.");
} catch { $("#notes").innerHTML = '<p class="empty">No notifications.</p>'; }
