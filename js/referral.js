import { db } from "./firebase-config.js";
import { guard, logout } from "./guard.js";
import { collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, toast } from "./ui.js";
import { tickActive, esc } from "./util.js";

const { profile } = await guard("user");
$("#loading").hidden = true;
$("#logout").onclick = logout;
if (!tickActive(profile)) { $("#locked").hidden = false; }
else {
  $("#main").hidden = false;
  $("#code").textContent = profile.userCode;
  const link = location.origin + "/index.html?ref=" + profile.userCode;
  $("#link").value = link;
  $("#copy").onclick = async () => { try { await navigator.clipboard.writeText(link); toast("Link copied."); } catch { $("#link").select(); toast("Select and copy the link."); } };
  try {
    const s = await getDocs(query(collection(db, "referrals"), where("referrerCode", "==", profile.userCode), limit(100)));
    $("#list").innerHTML = s.docs.length ? s.docs.map(d => { const r = d.data(); return `<div class="row"><span>${esc(r.referredName)}</span><small>${esc(r.status)}</small></div>`; }).join("") : '<p class="empty">No referrals yet.</p>';
  } catch { $("#list").innerHTML = '<p class="empty">No referrals yet.</p>'; }
}
