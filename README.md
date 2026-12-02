# NEXO EARN — Phase 1 starter

This is a modular website starter. It includes a landing page, Firebase email/password authentication, a creator dashboard, Blue Tick plan selection, payment-reference submission, and an admin review screen.

## Important before launch
- This is a starter build, not a live payment system.
- No QR is configured. Do not accept payment using an unofficial QR.
- A submitted transaction reference is not proof of payment. Admin must check the merchant account before approving.
- Never put admin passwords, private keys, service-account JSON, or payment secrets in frontend files.
- The admin page is not secure by itself; Firestore Rules are the actual access control.

## 1. Create/configure Firebase
1. Open Firebase Console and create/select your NEXO project.
2. Add a Web App and copy its Firebase config.
3. In Authentication > Sign-in method, enable Email/Password.
4. In Firestore Database, create a database.
5. Replace the `PASTE_...` values in `src/firebase.js` with your web app config.
6. Add your website domain under Authentication > Settings > Authorized domains.

## 2. Create the first admin account
1. Register your own account through the website.
2. In Firestore, create a collection named `admins`.
3. Create a document whose document ID is exactly your Firebase Authentication UID.
4. Set a field `uid` with that same UID.
5. The account must be signed in with that UID to open admin requests.
Do not make admin documents writable by website users. The rules deny client writes to `admins`.

## 3. Publish
Use Firebase Hosting or another static host. For Firebase Hosting, install Firebase CLI on a computer/terminal, run `firebase login`, `firebase use YOUR_PROJECT_ID`, then `firebase deploy`.
On Android only, you can edit files using a code editor or GitHub Codespaces; Firebase Console can be used for project configuration. Upload the whole folder, not only `index.html`.

## 4. Firestore Rules
Publish the included `firestore.rules` in Firestore > Rules. Test rules in Firebase Rules Playground before public launch.

## 5. QR and payments — later phase
When you obtain an official merchant QR or gateway credentials, the admin settings can be extended to display the QR and payment instructions. For reliable automatic confirmation, use an official payment provider API/webhook through a trusted backend. Never trust a screenshot alone.

## Current limitations
- Referral code is generated on account creation, but referral rewards are not implemented yet.
- Blue Tick requests are stored as `pending`; admin review changes request status. Automatic badge activation, campaign management, withdrawal wallet, and referral rewards are later phases.
- No bank/wallet withdrawal is enabled in this phase.
