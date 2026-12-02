import { db } from "./firebase-config.js";
import { guard, logout } from "./guard.js";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, query, where, limit, runTransaction, increment, serverTimestamp, Timestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $, toast, rs } from "./ui.js";
import { esc, tickActive, safeUrl } from "./util.js";
import { PLANS, METHODS } from "./plans.js";

const { user: admin } = await guard("admin");
$("#logout").onclick = logout;
const view = $("#view");
const log = (tx, action, target) => tx.set(doc(collection(db, "admin_logs")), { adminId: admin.uid, action, target, createdAt: serverTimestamp() });
const note = (tx, uid, title) => tx.set(doc(collection(db, "notifications")), { userId: uid, title, createdAt: serverTimestamp() });
const num = (id) => Number(document.getElementById(id).value || 0);
const val = (id) => document.getElementById(id).value.trim();
const fail = (e) => toast(e.message && e.message.length < 90 ? e.message : "Action failed.", "err", 5000);

const tabs = {
  async payments() {
    const s = await getDocs(query(collection(db, "payments"), where("status", "==", "pending"), limit(50)));
    view.innerHTML = '<div class="card"><h2>Pending payments</h2>' + (s.docs.map(d => { const p = d.data(); return `<div class="item"><h3>${esc(p.userName)} · ${esc(PLANS[p.plan]?.label)} · ${rs(p.amount)}</h3>
      <div class="muted">${esc(METHODS[p.method])} · Ref: <b>${esc(p.reference)}</b></div>
      <button class="sm" data-act="payOk" data-id="${d.id}">Verified - Activate</button><button class="sm no" data-act="payNo" data-id="${d.id}">Reject</button></div>`; }).join("") || '<p class="empty">No pending payments.</p>') + '</div>';
  },
  async submissions() {
    const [s, c] = await Promise.all([getDocs(query(collection(db, "campaign_submissions"), where("status", "==", "pending"), limit(50))), getDocs(collection(db, "campaigns"))]);
    const t = {}; c.docs.forEach(d => t[d.id] = d.data());
    view.innerHTML = '<div class="card"><h2>Pending submissions</h2>' + (s.docs.map(d => { const x = d.data(), cp = t[x.campaignId] || {}; return `<div class="item"><h3>${esc(cp.title)} · ${rs(cp.reward)}</h3>
      <div class="muted">User: ${esc(x.userName)}<br>Proof: <b>${esc(x.proof)}</b></div>
      <button class="sm" data-act="subOk" data-id="${d.id}">Approve</button><button class="sm no" data-act="subNo" data-id="${d.id}">Reject</button></div>`; }).join("") || '<p class="empty">Nothing pending.</p>') + '</div>';
  },
  async referrals() {
    const s = await getDocs(query(collection(db, "referrals"), where("status", "==", "pending"), limit(50)));
    view.innerHTML = '<div class="card"><h2>Pending referrals</h2>' + (s.docs.map(d => { const r = d.data(); return `<div class="item"><h3>${esc(r.referredName)}</h3>
      <div class="muted">Referrer code: <b>${esc(r.referrerCode)}</b> · Email verified: ${r.verified ? "yes" : "NO"}</div>
      <button class="sm" ${r.verified ? "" : "disabled"} data-act="refOk" data-id="${d.id}">Approve & pay</button><button class="sm no" data-act="refNo" data-id="${d.id}">Reject</button></div>`; }).join("") || '<p class="empty">Nothing pending.</p>') + '</div>';
  },
  async campaigns() {
    const s = await getDocs(collection(db, "campaigns"));
    view.innerHTML = `<div class="card"><h2>New campaign</h2>
      <input id="c_title" placeholder="Title (e.g. AVYAN)"><select id="c_type"><option value="app">Other app referral (Blue Tick only)</option><option value="normal">Normal campaign (free users)</option></select>
      <input id="c_url" placeholder="Referral URL (https://...)"><textarea id="c_desc" placeholder="Description"></textarea><textarea id="c_ins" placeholder="Instructions"></textarea>
      <input id="c_reward" type="number" placeholder="User reward (Rs.)"><input id="c_comm" type="number" placeholder="Partner commission (Rs.)">
      <input id="c_budget" type="number" placeholder="Campaign budget (Rs.)"><input id="c_max" type="number" placeholder="Maximum participants">
      <label>End date</label><input id="c_end" type="date"><button id="c_save">Create campaign</button></div>
      <div class="card"><h2>All campaigns</h2>` + (s.docs.map(d => { const c = d.data(); return `<div class="item"><h3>${esc(c.title)} <span class="pill off">${esc(c.status)}</span></h3>
      <div class="muted">${esc(c.type)} · ${rs(c.reward)} · used ${rs(c.spent)} / ${rs(c.budget)} · ${c.approvedCount || 0}/${c.maxParticipants}</div>
      <button class="sm gray" data-act="cSet" data-v="active" data-id="${d.id}">Active</button><button class="sm gray" data-act="cSet" data-v="paused" data-id="${d.id}">Pause</button><button class="sm gray" data-act="cSet" data-v="completed" data-id="${d.id}">Complete</button><button class="sm no" data-act="cDel" data-id="${d.id}">Delete</button></div>`; }).join("") || '<p class="empty">No campaigns.</p>') + '</div>';
  },
  async settings() {
    const [p, r] = await Promise.all([getDoc(doc(db, "settings", "payment")), getDoc(doc(db, "settings", "referral"))]);
    const pd = p.data() || {}, rd = r.data() || {};
    view.innerHTML = `<div class="card"><h2>Payment instructions (shown to users)</h2>
      <textarea id="s_pay" rows="5" placeholder="eSewa: 98XXXXXXXX (Name)\nKhalti: ...\nBank: ...">${esc(pd.text)}</textarea><button id="s_paySave">Save</button></div>
      <div class="card"><h2>NEXO referral</h2><label>Reward per referral (Rs.)</label><input id="s_rw" type="number" value="${esc(rd.reward ?? 80)}">
      <label>Total budget (Rs., 0 = unlimited)</label><input id="s_bd" type="number" value="${esc(rd.budget ?? 0)}"><p class="muted">Spent: ${rs(rd.spent)}</p><button id="s_rSave">Save</button></div>`;
  }
};

const actions = {
  async payOk(id) {
    await runTransaction(db, async tx => {
      const pr = doc(db, "payments", id), p = await tx.get(pr), d = p.data();
      if (d.status !== "pending") throw new Error("Already processed");
      const ur = doc(db, "users", d.userId), u = await tx.get(ur), plan = PLANS[d.plan];
      const cur = u.data().blueTickExpiry?.toDate?.(), base = cur && cur > new Date() ? cur : new Date();
      const exp = new Date(base.getTime() + plan.days * 86400000);
      tx.update(pr, { status: "approved", reviewedBy: admin.uid, reviewedAt: serverTimestamp() });
      tx.update(ur, { blueTick: true, blueTickExpiry: Timestamp.fromDate(exp) });
      tx.set(doc(collection(db, "subscriptions")), { userId: d.userId, plan: d.plan, amount: d.amount, paymentId: id, startsAt: Timestamp.fromDate(base), expiresAt: Timestamp.fromDate(exp), createdAt: serverTimestamp() });
      note(tx, d.userId, "Blue Tick activated until " + exp.toLocaleDateString());
      log(tx, "payment_approved", id);
    });
  },
  async payNo(id) {
    const why = prompt("Reason for rejection?"); if (why === null) return;
    await runTransaction(db, async tx => {
      const pr = doc(db, "payments", id), p = await tx.get(pr), d = p.data();
      if (d.status !== "pending") throw new Error("Already processed");
      tx.update(pr, { status: "rejected", note: why.slice(0, 200), reviewedBy: admin.uid, reviewedAt: serverTimestamp() });
      note(tx, d.userId, "Payment rejected: " + why.slice(0, 100)); log(tx, "payment_rejected", id);
    });
  },
  async subOk(id) {
    await runTransaction(db, async tx => {
      const sr = doc(db, "campaign_submissions", id), s = await tx.get(sr), d = s.data();
      if (d.status !== "pending") throw new Error("Already processed");
      const cr = doc(db, "campaigns", d.campaignId), c = await tx.get(cr), cd = c.data();
      const cnt = cd.approvedCount || 0;
      if (cnt >= cd.maxParticipants) throw new Error("Max participants reached");
      if ((cd.spent || 0) + cd.reward > cd.budget) throw new Error("Campaign budget exhausted");
      tx.update(sr, { status: "approved", reviewedBy: admin.uid, reviewedAt: serverTimestamp() });
      tx.update(cr, { approvedCount: increment(1), spent: increment(cd.reward), status: cnt + 1 >= cd.maxParticipants ? "completed" : cd.status });
      tx.set(doc(db, "wallets", d.userId), { available: increment(cd.reward), totalEarned: increment(cd.reward), campaignEarnings: increment(cd.reward) }, { merge: true });
      tx.set(doc(collection(db, "transactions")), { userId: d.userId, amount: cd.reward, type: "campaign", status: "completed", campaignId: d.campaignId, createdAt: serverTimestamp() });
      note(tx, d.userId, "Reward Rs. " + cd.reward + " credited: " + cd.title); log(tx, "submission_approved", id);
    });
  },
  async subNo(id) {
    const why = prompt("Reason for rejection?"); if (why === null) return;
    await runTransaction(db, async tx => {
      const sr = doc(db, "campaign_submissions", id), s = await tx.get(sr), d = s.data();
      if (d.status !== "pending") throw new Error("Already processed");
      tx.update(sr, { status: "rejected", note: why.slice(0, 200), reviewedBy: admin.uid, reviewedAt: serverTimestamp() });
      note(tx, d.userId, "Submission rejected: " + why.slice(0, 100)); log(tx, "submission_rejected", id);
    });
  },
  async refOk(id) {
    const r0 = (await getDoc(doc(db, "referrals", id))).data();
    const q = await getDocs(query(collection(db, "users"), where("userCode", "==", r0.referrerCode), limit(1)));
    if (q.empty) throw new Error("Referrer code not found");
    const refUser = q.docs[0];
    if (refUser.id === id) throw new Error("Self-referral blocked");
    if (!tickActive(refUser.data())) throw new Error("Referrer has no active Blue Tick");
    await runTransaction(db, async tx => {
      const rr = doc(db, "referrals", id), r = await tx.get(rr), d = r.data();
      if (d.status !== "pending") throw new Error("Already processed");
      if (!d.verified) throw new Error("Referred user email not verified");
      const sr = doc(db, "settings", "referral"), st = (await tx.get(sr)).data() || {};
      const reward = Number(st.reward ?? 80), budget = Number(st.budget || 0);
      if (budget > 0 && Number(st.spent || 0) + reward > budget) throw new Error("Referral budget exhausted");
      tx.update(rr, { status: "approved", referrerUid: refUser.id, reward, reviewedBy: admin.uid, reviewedAt: serverTimestamp() });
      tx.set(sr, { spent: increment(reward) }, { merge: true });
      tx.set(doc(db, "wallets", refUser.id), { available: increment(reward), totalEarned: increment(reward), referralEarnings: increment(reward) }, { merge: true });
      tx.set(doc(collection(db, "transactions")), { userId: refUser.id, amount: reward, type: "referral", status: "completed", campaignId: "nexo_referral", createdAt: serverTimestamp() });
      note(tx, refUser.id, "Referral reward Rs. " + reward + " credited"); log(tx, "referral_approved", id);
    });
  },
  async refNo(id) { await updateDoc(doc(db, "referrals", id), { status: "rejected", reviewedBy: admin.uid }); },
  async cSet(id, b) { await updateDoc(doc(db, "campaigns", id), { status: b.dataset.v }); },
  async cDel(id) { if (confirm("Delete this campaign?")) await deleteDoc(doc(db, "campaigns", id)); }
};

view.onclick = async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  try {
    if (b.id === "c_save") {
      const url = val("c_url");
      if (!val("c_title") || !/^https?:\/\//i.test(url) || num("c_reward") <= 0 || num("c_budget") <= 0 || num("c_max") <= 0) return toast("Fill title, valid https URL, reward, budget, max participants.", "err", 5000);
      const end = val("c_end");
      await addDoc(collection(db, "campaigns"), { title: val("c_title"), type: val("c_type") || $("#c_type").value, url, description: val("c_desc"), instructions: val("c_ins"),
        reward: num("c_reward"), partnerCommission: num("c_comm"), budget: num("c_budget"), maxParticipants: num("c_max"), spent: 0, approvedCount: 0,
        endDate: end ? Timestamp.fromDate(new Date(end + "T23:59:59")) : null, status: "active", createdAt: serverTimestamp() });
      toast("Campaign created."); return tabs.campaigns();
    }
    if (b.id === "s_paySave") { await setDoc(doc(db, "settings", "payment"), { text: val("s_pay") }, { merge: true }); return toast("Saved."); }
    if (b.id === "s_rSave") { await setDoc(doc(db, "settings", "referral"), { reward: num("s_rw"), budget: num("s_bd") }, { merge: true }); return toast("Saved."); }
    const act = b.dataset.act; if (!act) return;
    b.disabled = true;
    await actions[act](b.dataset.id, b);
    toast("Done."); await tabs[current]();
  } catch (err) { fail(err); if (b) b.disabled = false; }
};

let current = "payments";
async function open(t) {
  current = t;
  document.querySelectorAll("[data-tab]").forEach(a => a.classList.toggle("on", a.dataset.tab === t));
  view.innerHTML = '<p class="empty">Loading…</p>';
  try { await tabs[t](); } catch (e) { view.innerHTML = '<p class="empty">Could not load. ' + esc(e.code || "") + '</p>'; }
}
document.querySelectorAll("[data-tab]").forEach(a => a.onclick = (e) => { e.preventDefault(); open(a.dataset.tab); });
open("payments");
