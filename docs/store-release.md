# Releasing to Google Play and the App Store

`npm run build:store` builds the web app with `--mode store` and copies it into `android/` and `ios/` (Capacitor 8).
App ID: `app.osempire.finance`. It can't change after the first upload to either store.

Pull requests build both apps without a key (`.github/workflows/mobile-apps.yml`).
**Actions > Mobile apps > Run workflow** makes the signed files. It needs these repository secrets.
Never commit a key: this repository is public.

| Secret | What it is |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | The upload key file, base64 encoded |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Chosen when the upload key was made |
| `APPLE_TEAM_ID` | Apple Developer account > Membership |
| `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID`, `APPLE_API_KEY_BASE64` | App Store Connect > Users and Access > Integrations. The `.p8` file is base64 encoded |

Make the Android upload key once, on your own computer, and keep a backup:

    keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000

Before the first release, apply `supabase/migrations/20270101000000_delete_my_account.sql`. Account deletion fails without it.
For each release, raise `versionName` in `android/app/build.gradle` and `MARKETING_VERSION` in the Xcode project. Build numbers come from the workflow run.
