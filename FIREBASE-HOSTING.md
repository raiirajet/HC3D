# HomeCraft Firebase Hosting

Firebase Hosting serves the existing offline PWA (`homecraft/dist`), not user projects or the Android APK. No Firestore, authentication or storage changes are made.

## One-time setup
1. Create or select a dedicated Firebase project, enable Hosting and choose its default site.
2. In GitHub repository Settings > Secrets and variables > Actions > Variables create `FIREBASE_PROJECT_ID` with the Firebase project ID.
3. Use Firebase's documented GitHub Hosting integration or a dedicated service account with Firebase Hosting deployment permissions. Add its JSON credential as an Actions repository secret named `FIREBASE_SERVICE_ACCOUNT`. Do not commit or paste credentials into chat. See https://firebase.google.com/docs/hosting/github-integration.
4. In Actions > HomeCraft Firebase Hosting run the workflow on main (or let the next successful main Android/PWA workflow trigger it). The verified build must match current main's homecraft/ tree, with a non-expired PWA artifact.

The deployment uses the default hosting site in the explicitly configured project. No guessed project ID or public URL. Public URL appears in Firebase Hosting after successful deployment. The service worker and fixed asset paths are revalidated through Cache-Control. Previous Hosting versions can be restored in Firebase Console. The CI build checks remain unchanged.
