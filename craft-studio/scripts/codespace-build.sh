#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
npm ci --no-audit --no-fund
npm test
npm run build
if [[ ! -d android ]]; then npx cap add android; fi
npx cap sync android
node scripts/android-brand.mjs
(cd android && chmod +x gradlew && ./gradlew assembleDebug --no-daemon)
cp android/app/build/outputs/apk/debug/app-debug.apk Craft-Studio-3D-debug.apk
sha256sum Craft-Studio-3D-debug.apk > Craft-Studio-3D-debug.apk.sha256
printf '\nAPK: %s/Craft-Studio-3D-debug.apk\n' "$PWD"
