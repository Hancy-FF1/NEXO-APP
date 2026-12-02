import {auth,db,configured} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {collection,query,where,getDocs,doc,updateDoc,serverTimestamp,orderBy} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
const status=document.getElementById("admin-status"), list=document.getElementById("requests");
if(!configured){status.textContent="Configure Firebase first."; }
else onAuthStateChanged(auth,async user=>{
 if(!user){status.textContent="Please log in with an authorized admin account.";return;}
 try{
  const profile=await getDocs(query(collection(db,"admins"),where("uid","==",user.uid)));
  if(profile.empty){status.textContent="Access denied. This account is not listed as an admin.";return;}
  status.textContent="Admin signed in. Pending requests:";
  const snap=await getDocs(query(collection(db,"blueTickRequests"),where("status","==","pending"),orderBy("createdAt","desc")));
  if(snap.empty){list.textContent="No pending requests.";return;}
  snap.forEach(item=>{
   const d=item.data(), card=document.createElement("article");card.className="feature";card.style.margin="14px 0";
   const title=document.createElement("h3");title.textContent=`${d.plan} — NPR ${d.amountNpr}`;
   const detail=document.createElement("p");detail.className="muted";detail.textContent=`${d.email} · Ref: ${d.transactionReference} · ${d.note||"No note"}`;
   const approve=document.createElement("button");approve.className="btn btn-small";approve.textContent="Approve";
   const reject=document.createElement("button");reject.className="btn btn-small btn-ghost";reject.textContent="Reject";reject.style.marginLeft="8px";
   approve.onclick=()=>review(item.id,"approved");reject.onclick=()=>review(item.id,"rejected");
   card.append(title,detail,approve,reject);list.append(card);
  });
 }catch(e){status.textContent="Could not load requests. Check Firestore rules and admin setup: "+e.message;}
});
async function review(id,next){try{await updateDoc(doc(db,"blueTickRequests",id),{status:next,reviewedAt:serverTimestamp(),reviewedBy:auth.currentUser.uid});alert("Request marked "+next+".");location.reload();}catch(e){alert("Review failed: "+e.message);}}
               
