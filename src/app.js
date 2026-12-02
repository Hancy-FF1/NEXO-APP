import { auth, db, configured } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, onAuthStateChanged, signOut, updateProfile } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const form = $("auth-form");
let mode = "signup";
function message(text, error=false){ const el=$("auth-message"); if(el){el.textContent=text;el.style.color=error?"#ff9d9d":"#57d7ff";} }
function setMode(next){
  mode=next;
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===mode));
  if($("name-wrap")) $("name-wrap").classList.toggle("hidden",mode==="login");
  if($("auth-submit")) $("auth-submit").textContent=mode==="login"?"Log in":"Create account";
  if($("password")) $("password").autocomplete=mode==="login"?"current-password":"new-password";
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.tab)));

if(form) form.addEventListener("submit", async (e)=>{
  e.preventDefault();
  if(!configured){message("Firebase is not configured yet. Add your Firebase web config in src/firebase.js.",true);return;}
  const email=$("email").value.trim(), password=$("password").value;
  try{
    if(mode==="signup"){
      const name=$("displayName").value.trim();
      if(!name) return message("Please enter your display name.",true);
      const cred=await createUserWithEmailAndPassword(auth,email,password);
      await updateProfile(cred.user,{displayName:name});
      await setDoc(doc(db,"users",cred.user.uid),{uid:cred.user.uid,displayName:name,email,referralCode:makeReferralCode(),createdAt:serverTimestamp(),emailVerified:false,role:"user"});
      await sendEmailVerification(cred.user);
      message("Account created. Check your email and verify your address.");
    }else{
      await signInWithEmailAndPassword(auth,email,password);
      message("Login successful.");
    }
  }catch(err){message(friendlyError(err),true);}
});
function makeReferralCode(){return "NEXO"+Math.random().toString(36).slice(2,8).toUpperCase();}
function friendlyError(e){return ({ "auth/email-already-in-use":"This email is already registered.","auth/invalid-email":"Enter a valid email address.","auth/weak-password":"Use a stronger password with at least 6 characters.","auth/invalid-credential":"Email or password is incorrect.","auth/too-many-requests":"Too many attempts. Try again later."})[e.code]||e.message||"Something went wrong.";}
$("forgot-btn")?.addEventListener("click",async()=>{if(!configured)return message("Configure Firebase first.",true);const email=$("email").value.trim();if(!email)return message("Enter your email address first.",true);try{await sendPasswordResetEmail(auth,email);message("Password reset email sent.");}catch(e){message(friendlyError(e),true);}});
$("logout-btn")?.addEventListener("click",async()=>{if(auth) await signOut(auth);});
if(auth) onAuthStateChanged(auth,user=>{
  const state=$("user-state"); if(!state)return;
  state.textContent=user?`Signed in as ${user.email} · ${user.emailVerified?"Email verified":"Email not verified yet"}`:"You are not signed in.";
});
document.querySelectorAll(".plan-btn").forEach(btn=>btn.addEventListener("click",()=>{
  const plan=btn.dataset.plan, amount=btn.dataset.amount;
  if(!configured){alert(`Selected ${plan} — Rs. ${amount}. Configure Firebase before submitting a real request.`);return;}
  if(!auth.currentUser){alert("Please create an account or log in first.");location.hash="#account";return;}
  if(!auth.currentUser.emailVerified){alert("Please verify your email before requesting a Blue Tick.");return;}
  sessionStorage.setItem("nexoSelectedPlan",JSON.stringify({plan,amount}));
  location.href="pages/dashboard.html#blue-tick";
}));
if(!configured) message("Demo preview: add Firebase settings to enable accounts.");
