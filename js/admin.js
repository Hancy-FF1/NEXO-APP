import { db } from "./firebase-config.js";
import { guard, logout } from "./guard.js";
import { collection, getCountFromServer, query, where, getDocs, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { $ } from "./ui.js";

const { profile } = await guard("admin");
$("#who").textContent = profile.displayName;
$("#logout").onclick = logout;
const count = async (q) => (await getCountFromServer(q)).data().count;
$("#nUsers").textContent = await count(collection(db, "users"));
$("#nTick").textContent = await count(query(collection(db, "users"), where("blueTick", "==", true)));
$("#nWd").textContent = await count(query(collection(db, "withdrawals"), where("status", "==", "pending"))).catch(() => 0);
const us = await getDocs(query(collection(db, "users"), orderBy("createdAt", "desc"), limit(20)));
$("#users").innerHTML = us.docs.map(d => { const u = d.data(); return `<div class="row"><span>${u.displayName}</span><small>${u.email}</small><small>${u.userCode}</small></div>`; }).join("");
