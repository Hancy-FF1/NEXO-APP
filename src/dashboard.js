import {auth,db,configured} from "./firebase.js";
import {onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {doc,getDoc,collection,addDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
const $=id=>document.getElementById(id);let currentUser=null;
const selected=JSON.parse(sessionStorage.getItem("nexoSelectedPlan")||"null");
if(selected){$("plan").value=selected.plan;$("amount").value=selected.amount;}
$("dash-logout").addEventListener("click",async()=>{if(auth)await signOut(auth);location.href="../index.html";});
if(!configured){$("account-info").textContent="Firebase setup required."; $("payment-message").textContent="This is a preview. Configure Firebase to submit requests.";}
else onAuthStateChanged(auth,async user=>{
 currentUser=user;
 if(!user){$("account-info").textContent="Not signed in. Please log in from the home page.";return;}
 $("account-info").textContent=`${user.displayName||"Creator"} · ${user.email} · ${user.emailVerified?"Verified email":"Email not verified"}`;
 try{const snap=await getDoc(doc(db,"users",user.uid));if(snap.exists())$("referral-code").textContent=snap.data().referralCode||"No referral code yet.";}catch(e){$("referral-code").textContent="Could not load profile.";}
});
$("payment-form").addEventListener("submit",async e=>{
 e.preventDefault();
 if(!configured||!currentUser){$("payment-message").textContent="Sign in and configure Firebase first.";return;}
 if(!currentUser.emailVerified){$("payment-message").textContent="Verify your email before submitting.";return;}
 if(!$("plan").value||!$("amount").value){$("payment-message").textContent="Choose a plan from the home page first.";return;}
 try{
  await addDoc(collection(db,"blueTickRequests"),{uid:currentUser.uid,email:currentUser.email,plan:$("plan").value,amountNpr:Number($("amount").value),transactionReference:$("transaction").value.trim(),note:$("note").value.trim(),status:"pending",createdAt:serverTimestamp()});
  $("payment-message").textContent="Request submitted. It will remain pending until admin review.";
  $("payment-form").reset();$("plan").value=selected?.plan||"";$("amount").value=selected?.amount||"";
 }catch(err){$("payment-message").textContent="Could not submit request: "+err.message;}
});
