import { db } from "./firebase-config.js";
import { guard, logout } from "./guard.js";
import { collection, doc, getDoc, getDocs, addDoc, query, where, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, rs } from "./ui.js";
import { esc, safeUrl } from "./util.js";

const { user, profile } = await guard("user");
$("#logout").onclick = logout;
const [wR, sR, pR, hR] = await Promise.allSettled([
  getDoc(doc(db, "wallets", user.uid)),
  getDoc(doc(db, "settings", "coins")),
  getDocs(query(collection(db, "affiliate_products"), where("active", "==", true))),
  getDocs(query(collection(db, "affiliate_coins"), where("userId", "==", user.uid), limit(50)))
]);
$("#loading").hidden = true;
const w = (wR.status === "fulfilled" && wR.value.data()) || {};
const rate = Number((sR.status === "fulfilled" && sR.value.data()?.rate) || 0);
$("#coins").textContent = Number(w.coins || 0).toLocaleString();
$("#pcoins").textContent = Number(w.pendingCoins || 0).toLocaleString();
$("#value").textContent = rate ? rs((w.coins || 0) * rate) : "Set by admin";

const code = profile.userCode;
const link = (u) => u.includes("{CODE}") ? u.replace(/\{CODE\}/g, encodeURIComponent(code)) : u + (u.includes("?") ? "&" : "?") + "sub=" + encodeURIComponent(code);
const prods = pR.status === "fulfilled" ? pR.value.docs.map(d => ({ id: d.id, ...d.data() })) : [];
$("#list").innerHTML = prods.length ? prods.map(p => `<div class="card">
  ${p.image && /^https?:\/\//i.test(p.image) ? `<img src="${esc(p.image)}" alt="" style="max-width:100%;border-radius:10px;margin-bottom:8px">` : ""}
  <h3>${esc(p.name)}</h3><p class="muted">${esc(p.description)}</p>
  <p>Price: <b>${rs(p.price)}</b> · Earn <b>${esc(p.coins)} coins</b></p>
  <a class="btn" data-pid="${p.id}" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(link(p.url || "")))}">Get my link / Buy</a></div>`).join("") : '<p class="empty">No products yet.</p>';
$("#list").onclick = (e) => {
  const a = e.target.closest("a[data-pid]"); if (!a) return;
  addDoc(collection(db, "affiliate_clicks"), { userId: user.uid, productId: a.dataset.pid, createdAt: serverTimestamp() }).catch(() => {});
};

const hist = (hR.status === "fulfilled" ? hR.value.docs.map(d => d.data()) : []).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
$("#hist").innerHTML = hist.length ? hist.map(h => `<div class="row"><span>Order ${esc(h.orderId)}</span><b>${esc(h.coins)} coins</b><small>${esc(h.type)}</small></div>`).join("") : '<p class="empty">No coin activity yet.</p>';
    
