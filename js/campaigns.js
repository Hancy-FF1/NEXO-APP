import { db } from "./firebase-config.js";
import { guard, logout } from "./guard.js";
import { collection, doc, getDocs, setDoc, query, where, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, toast, rs } from "./ui.js";
import { tickActive, esc, safeUrl } from "./util.js";

const { user, profile } = await guard("user");
$("#logout").onclick = logout;
const types = (document.body.dataset.types || "app,normal").split(",");
const on = tickActive(profile);

const [cs, ss] = await Promise.all([
  getDocs(query(collection(db, "campaigns"), where("status", "==", "active"))),
  getDocs(query(collection(db, "campaign_submissions"), where("userId", "==", user.uid), limit(200)))
]);
$("#loading").hidden = true;
const mine = {}; ss.docs.forEach(d => mine[d.data().campaignId] = d.data().status);
const now = Date.now();
const camps = cs.docs.map(d => ({ id: d.id, ...d.data() }))
  .filter(c => types.includes(c.type) && (!c.endDate || c.endDate.toDate().getTime() > now));
const needsTick = (c) => c.type === "app" || c.type === "video";
const label = { app: "App", video: "Video", survey: "Survey", normal: "" };

function card(c) {
  const locked = needsTick(c) && !on, st = mine[c.id];
  let action;
  if (locked) action = '<span class="pill warn">Blue Tick required</span> <a class="btn" href="bluetick.html">Get Blue Tick</a>';
  else if (st) action = `<span class="pill ${st === "approved" ? "ok" : st === "rejected" ? "bad" : "warn"}">${esc(st)}</span>`;
  else action = `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(c.url))}">Open link</a>
    <input id="p-${c.id}" placeholder="Proof (username / order ID / link)" style="margin-top:8px">
    <button class="sm" data-id="${c.id}">Submit completion</button>`;
  return `<div class="card ${locked ? "lock" : ""}"><h3>${esc(c.title)} <span class="muted">${label[c.type] || ""}</span></h3>
    ${c.sponsor ? `<p class="muted">Sponsored by ${esc(c.sponsor)}</p>` : ""}
    <p><b>${rs(c.reward)}</b> reward${c.minutes ? ` · ~${esc(c.minutes)} min` : ""}</p>
    <p class="muted">${esc(c.description)}</p><p class="muted" style="white-space:pre-wrap">${esc(c.instructions)}</p>${action}</div>`;
}
$("#list").innerHTML = camps.length ? camps.map(card).join("") : '<p class="empty">Nothing available right now.</p>';

$("#list").onclick = async (e) => {
  const b = e.target.closest("button[data-id]"); if (!b) return;
  const id = b.dataset.id, proof = document.getElementById("p-" + id).value.trim();
  if (proof.length < 3) return toast("Enter your proof.", "err");
  b.disabled = true;
  try {
    await setDoc(doc(db, "campaign_submissions", id + "_" + user.uid), {
      campaignId: id, userId: user.uid, userName: profile.displayName || "",
      proof: proof.slice(0, 500), status: "pending", createdAt: serverTimestamp()
    });
    toast("Submitted. Admin will review.", "ok", 5000); setTimeout(() => location.reload(), 1200);
  } catch { toast("Could not submit (already submitted, or Blue Tick needed).", "err", 6000); b.disabled = false; }
};
