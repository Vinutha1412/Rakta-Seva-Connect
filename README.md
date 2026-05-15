<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Rakta Seva Connect - Android App

This project has been transformed from a Web app into a native Android app using Jetpack Compose and Gemini AI.

## How to Run the Android App

**Prerequisites:** Android Studio (Hedgehog or newer recommended)

1. **Open the Project:**
   - Launch Android Studio and open the root folder `rakta-seva-connect (7)`.

2. **Sync Gradle:**
   - Android Studio should automatically prompt you to sync Gradle. If not, go to `File -> Sync Project with Gradle Files`.
   - Wait for the build to complete. This will download the necessary Firebase and Gemini AI dependencies.

3. **Configure API Key:**
   - Open `kotlin/app/src/main/java/com/raktaseva/connect/MainActivity.kt`.
   - Locate the line `private val aiService = SevaAIService("YOUR_GEMINI_API_KEY")`.
   - Replace `"YOUR_GEMINI_API_KEY"` with your actual API key from [Google AI Studio](https://aistudio.google.com/).

4. **Run the App:**
   - Connect a physical Android device (with USB Debugging enabled) or start an Emulator.
   - Select the `kotlin.app` configuration in the top toolbar.
   - Click the **Run** button (green triangle).

## Original Web Version (Run Locally)

**Prerequisites:**  Node.js

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in `.env.local` to your Gemini API key
3. Run the app:
   `npm run dev`
