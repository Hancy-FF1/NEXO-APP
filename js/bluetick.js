import { db } from "./firebase-config.js";
import { guard, logout } from "./guard.js";
import { collection, doc, getDoc, getDocs, addDoc, query, where, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, toast, setLoading, rs } from "./ui.js";
import { tickActive, esc, fmtDate } from "./util.js";
import { PLANS, METHODS } from "./plans.js";

const { user, profile } = await guard("user");
$("#logout").onclick = logout;
const on = tickActive(profile);
$("#tick").textContent = on ? "Active until " + fmtDate(profile.blueTickExpiry) : "Not active";
$("#tick").className = "pill " + (on ? "ok" : "off");
$("#plan").innerHTML = Object.entries(PLANS).map(([k, p]) => `<option value="${k}">${p.label} - ${rs(p.price)}</option>`).join("");
$("#method").innerHTML = Object.entries(METHODS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");

try { $("#how").textContent = (await getDoc(doc(db, "settings", "payment"))).data()?.text || "Payment details will be shown here by admin."; } catch {}

async function load() {
  const s = await getDocs(query(collection(db, "payments"), where("userId", "==", user.uid), limit(30)));
  const items = s.docs.map(d => d.data()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  $("#list").innerHTML = items.length ? items.map(p => `<div class="row"><span>${esc(PLANS[p.plan]?.label)} · ${esc(METHODS[p.method])}</span><b>${rs(p.amount)}</b><small>${esc(p.status)}</small></div>`).join("") : '<p class="empty">No payments yet.</p>';
  return items;
}
let items = await load();

$("#pay").onclick = async (e) => {
  const btn = e.target, ref = $("#ref").value.trim(), plan = $("#plan").value;
  if (ref.length < 3) return toast("Enter your transaction ID.", "err");
  if (items.filter(p => p.status === "pending").length >= 3) return toast("You already have pending payments. Wait for admin.", "err");
  setLoading(btn, true);
  try {
    await addDoc(collection(db, "payments"), {
      userId: user.uid, userName: profile.displayName || "", plan, amount: PLANS[plan].price,
      method: $("#method").value, reference: ref, status: "pending", createdAt: serverTimestamp()
    });
    $("#ref").value = ""; toast("Submitted. Admin will verify your payment.", "ok", 6000);
    items = await load();
  } catch { toast("Could not submit. Try again.", "err"); }
  setLoading(btn, false);
};
