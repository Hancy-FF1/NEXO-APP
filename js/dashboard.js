import { db } from "./firebase-config.js";
import { guard, logout, resendVerify } from "./guard.js";
import { collection, doc, getDoc, getDocs, query, where, orderBy, limit, getCountFromServer } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, rs, toast } from "./ui.js";

const { user, profile } = await guard("user");

// Show profile data immediately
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

function list(el, items, render, empty) {
  el.innerHTML = items.length ? items.map(render).join("") : `<p class="empty">${empty}</p>`;
}

// Load everything at the same time
const [walletR, campR, txR, noteR] = await Promise.allSettled([
  getDoc(doc(db, "wallets", user.uid)),
  getCountFromServer(query(collection(db, "campaigns"), where("status", "==", "active"))),
  getDocs(query(collection(db, "transactions"), where("userId", "==", user.uid), orderBy("createdAt", "desc"), limit(10))),
  getDocs(query(collection(db, "notifications"), where("userId", "==", user.uid), orderBy("createdAt", "desc"), limit(10)))
]);

const w = (walletR.status === "fulfilled" && walletR.value.data()) || {};
$("#avail").textContent = rs(w.available);
$("#pending").textContent = rs(w.pending);
$("#total").textContent = rs(w.totalEarned);
$("#coins").textContent = Number(w.coins || 0).toLocaleString();

$("#campaigns").textContent = campR.status === "fulfilled" ? campR.value.data().count : "0";

const txs = txR.status === "fulfilled" ? txR.value.docs.map(d => d.data()) : [];
list($("#tx"), txs, t => `<div class="row"><span>${t.type || ""}</span><b>${rs(t.amount)}</b><small>${t.status || ""}</small></div>`, "No transactions yet.");

const notes = noteR.status === "fulfilled" ? noteR.value.docs.map(d => d.data()) : [];
list($("#notes"), notes, t => `<div class="row"><span>${t.title || ""}</span></div>`, "No notifications.");
