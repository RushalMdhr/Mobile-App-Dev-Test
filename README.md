# Little Reminder

A small alarm-style app made to learn how a mobile app is built and run on a phone. Scroll the hour, minute, and second wheels, write a message, and start the timer. The app schedules a notification when the timer ends.

## What it uses

- **React Native** to build the app screen for phones.
- **Expo** to set up, run, and test the app.
- **TypeScript** as the programming language.
- **Expo Notifications** for local reminders on the phone.

## How it was initialized

The project was created with Expo's blank TypeScript template:

```bash
npx create-expo-app@latest . --template blank-typescript --yes
```

Local notifications were added with Expo's version-matched installer:

```bash
npx expo install expo-notifications
```

## Run it on a phone

1. Install **Expo Go** from the Play Store or App Store.
2. On your computer, open a terminal in this project folder and run:

   ```bash
   npm install
   npm start
   ```

3. Keep your phone and computer on the same Wi-Fi network. Scan the QR code shown in the terminal:
   - **Android:** scan it from inside Expo Go.
   - **iPhone:** scan it with the Camera app, then open the link in Expo Go.
4. Allow notifications when prompted. Scroll to a time and enter a message, then tap **Start timer**. To quickly test a notification, set the seconds wheel to 5 and put the app in the background.

If the phone cannot connect over Wi-Fi, stop the server with `Ctrl+C` and try:

```bash
npx expo start --tunnel
```

You can also use an Android emulator with `npm run android`. Running an iOS simulator requires macOS; on Windows, use Expo Go on a physical iPhone.

## Install a private build (no app store)

Expo can build an installable copy for your own phone. This uses Expo's cloud build service, so you can start the build from Windows. You need an Expo account; you do not need a Google Play account just to install a private Android APK.

### One-time setup

1. Create an Expo account at [expo.dev](https://expo.dev/signup), then log in:

   ```bash
   npx eas-cli@latest login
   ```

2. Configure cloud builds for this project:

   ```bash
   npx eas-cli@latest build:configure
   ```

3. Add a `preview` profile to `eas.json` (keep any profiles that the configure command already created):

   ```json
   {
     "build": {
       "preview": {
         "distribution": "internal",
         "android": {
           "buildType": "apk"
         }
       }
     }
   }
   ```

### Android phone

1. Start a private APK build:

   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

2. If asked about Android signing, choose **Generate new keystore**.
3. When the build is finished, open its install link on your Android phone and install the APK. Android may ask you to allow your browser to install unknown apps.

This installs Little Reminder directly on your phone; it does not publish the app to Google Play.

### iPhone

An iPhone install uses Apple's ad hoc distribution. You need membership in the **Apple Developer Program**, and each iPhone must be registered for the build.

1. In `app.json`, set a unique iOS bundle identifier in the existing `ios` section. Replace the example with an identifier you control:

   ```json
   "ios": {
     "supportsTablet": true,
     "bundleIdentifier": "com.yourname.littlereminder"
   }
   ```

2. Register your iPhone:

   ```bash
   npx eas-cli@latest device:create
   ```

   Follow the prompts on the iPhone to register it.

3. Build the private iOS app:

   ```bash
   npx eas-cli@latest build --platform ios --profile preview
   ```

4. Follow the prompts to sign in to your Apple Developer account and configure signing. When the build is ready, open its install link on the registered iPhone.

This installs the app without listing it publicly in the App Store. A public App Store or Google Play release is a separate process and is not required for testing on your own phone.

For details, see Expo's [internal distribution guide](https://docs.expo.dev/build/internal-distribution/) and Apple's [Developer Program](https://developer.apple.com/programs/).

## Notes

- The timer must be at least 1 second and can be up to 24 hours.
- On a phone, the reminder uses a local notification and can arrive while the app is in the background. Notification permission must be allowed, and the phone's notification or battery settings can affect delivery.
- Running the app in a web browser only demonstrates the on-screen timer; phone notifications are for Android and iOS.
