# HaslaLab app (Android, later iOS)

The phone and tablet app is the site (https://haslalab.org) in a native shell made with Capacitor.
A change to the site reaches the app at once; only a change to this folder needs a new release.

What the app adds to the site (`../app-bridge.js`, loaded by `index.html`, does nothing in a browser):

- **Sign-in**: Kakao, Naver, GitHub and Discord open in a screen of the app (`SignInActivity.java`). Google refuses to
  sign in inside an app's web view, so its page opens in a browser sheet over the app. Both come back on
  `org.haslalab.app://oauth/callback`. The code is traded through the desktop handoff
  (`community/src/oauth-desktop.js`, proof-bound with PKCE).
- **Downloads**: a paper or any other file is downloaded by the app into Downloads/HaslaLab (`HlWebPlugin.java`), with a
  bar that opens it. `InAppTest.java` checks this and the sign-in on an emulator (run the workflow with `device_test`).
- **Practice reminders**: a notification at 7 pm for the next seven days, saying how long the streak is. Today's
  reminder is skipped once the daily goal is met. They are set again whenever the app opens.
- **Back button**: Android's back button goes back in the page and leaves the app from the home page.
- **Other sites**: links to other sites open in the system browser.
- **Runs the site's code itself**: the pages, scripts, styles, icons and small data files are copied into the app
  (`tools/bundle.mjs`, into `www/`, which is not committed). The app keeps the address https://haslalab.org, so sign-in,
  the community API and saved progress work as on the web. Data files are fetched fresh when online, falling back to the
  copy inside the app; anything not inside the app (archive texts, PDFs, simulators) comes from haslalab.org
  (`MainActivity.java`). A change to the site's code reaches app users with the next app update.
- **Sign-in first**: the app opens on the sign-in page until an account is signed in, then goes to home, where the first-visit guide shows what is where.
- **Language**: the first language is the phone's (when the site has it); after sign-in it is the account's language,
  and it is changed only in Settings → Learning (the header language menu is hidden in the app).
- **Offline**: without a connection, pages that need the network show `offline.html` with a retry button.

## Building

GitHub Actions builds the app: `.github/workflows/android-app.yml`, on every push to `main` that changes `app/` or the site's code, or by
hand (Actions → Android app → Run workflow). The run's artifact holds:

- `app-release.aab`: the App Bundle for Google Play (signed once the upload key is set, below)
- `app-debug.apk`: install it on a phone to try the app (allow installs from unknown sources)

To build locally you need Node 24, JDK 21 and the Android SDK:

```
cd app && npm ci && node tools/bundle.mjs && npx cap sync android && cd android && ./gradlew bundleRelease
```

Icons, splash screens and store images come from `../logo/brand/haslalab-light.png`: run `npm run icons` after
changing the logo.

## First release on Google Play

1. **Make the upload key** (once; keep the file and the passwords safe, as every later update must be signed with it):
   ```
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. **Give the key to the build**: in the GitHub repository, Settings → Secrets and variables → Actions, add:
   - `ANDROID_KEYSTORE_BASE64`: the output of `base64 -w0 upload.jks`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (`upload`)
   - `ANDROID_KEY_PASSWORD`
3. **Build**: run the "Android app" workflow and download `app-release.aab`.
4. **Create the app in Play Console**: name HaslaLab, package `org.haslalab.app`, free. Turn on Play App Signing,
   which is the default.
5. **Store listing**:
   - icon: `store/icon-512.png`
   - feature graphic: `store/feature-graphic.png`
   - at least two phone screenshots and, for tablets, 7-inch and 10-inch ones
   - privacy policy: https://haslalab.org/privacy.html
6. **App content**:
   - **Data safety**: account (email, name), practice records and the photos of handed-in working, sent to the
     server over HTTPS. Account deletion is in Settings.
   - **Content rating**: the questionnaire.
   - **Target audience**: if under-13s are included, the Families policy applies. The ads (Kakao AdFit) must then be
     certified for families or switched off in the app.
   - **Ads**: yes, while the site shows ads.
7. **Testing**: upload the bundle to Internal testing first, then Closed testing. A new personal developer account
   needs 12 testers for 14 days of closed testing before it can go to Production.

Each run numbers its build from the workflow run number, so every upload has a higher version code. Raise `version` in
`package.json` for a new version name.

## iOS (later)

Building for iOS needs a Mac with Xcode, or a cloud Mac build (for example Codemagic), and an Apple Developer account
($99 a year).

1. Run `npx cap add ios` on the Mac.
2. Add the `org.haslalab.app` URL scheme in Xcode (Info → URL Types).

Apple turns down apps that only show a website (guideline 4.2). The reminders, the system-browser sign-in and the
offline screen are what the app adds. Before submitting, make the case stronger with more native features, such as
widgets and haptics.
