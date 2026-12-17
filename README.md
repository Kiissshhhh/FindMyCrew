# FindMyCrew 📍

**A real-time, invite-only location-sharing Android application built with React Native, Firebase, Socket.IO, and MongoDB.**

FindMyCrew helps friends stay connected by sharing their live locations within private crews. Members can create a crew, invite friends using a unique code, and view each other's locations on an interactive map.

## ✨ Features

- **Phone Authentication:** Secure sign-in using Firebase Phone Authentication.
- **Private Crews:** Create crews and invite friends using unique invite codes.
- **Real-Time Location Sharing:** Share and receive live location updates using Socket.IO.
- **Background Location Tracking:** Continue sharing location while the app is minimized or the screen is locked, using an Android foreground service.
- **Interactive Maps:** View crew members on a map with OpenStreetMap.
- **Location Controls:** Start, pause, resume, and stop location sharing.
- **Dark UI:** A clean interface with a dark forest-green theme.

## 🛠️ Tech Stack

| Area | Technologies |
|---|---|
| Mobile Application | React Native, TypeScript |
| Authentication | Firebase Phone Authentication |
| Backend | Node.js, Express.js, TypeScript |
| Database | MongoDB Atlas, Mongoose |
| Real-Time Communication | Socket.IO |
| Location Services | Geolocation Service, Android Foreground Service |
| Maps | OpenStreetMap, WebView |
| Android | Java/Kotlin native configuration, Gradle |

## 📁 Project Structure

```text
FindMyCrew/
├── android/
├── ios/
├── server/
│   ├── secrets/              # Local Firebase credentials (not committed)
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── utils/
│       └── server.ts
├── src/
│   ├── screens/
│   └── services/
├── App.tsx
├── package.json
├── tsconfig.json
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

- Node.js 22.11 or newer
- npm
- Android Studio
- Android SDK and an Android emulator or physical device
- Java Development Kit
- Firebase project with Phone Authentication enabled
- MongoDB Atlas account or a MongoDB instance

### 1. Clone the Repository

```bash
git clone https://github.com/Kiissshhhh/FindMyCrew.git
cd FindMyCrew
```

### 2. Install Mobile Dependencies

```bash
npm install
```

### 3. Configure Firebase for Android

1. Create a Firebase project.
2. Register your Android application using its package name: `com.findmycrew`.
3. Enable Phone Authentication in Firebase Authentication.
4. Download your `google-services.json` file.
5. Place it inside:

```text
android/app/google-services.json
```

### 4. Configure the Backend

Navigate to the backend directory:

```bash
cd server
npm install
```

Create a `.env` file inside `server/`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Create a Firebase service account:

1. Open Firebase Console.
2. Navigate to Project Settings → Service Accounts.
3. Generate a private key.
4. Save the downloaded JSON file as:

```text
server/secrets/firebase-service-account.json
```

**Important:** Never commit your `.env` file or Firebase service-account credentials.

### 5. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend defaults to port `5000`.

### 6. Configure the Mobile Backend Connection

Update the API and Socket.IO server addresses in the mobile application to point to your backend.

For an Android emulator, the host machine's localhost is accessible through:

```text
http://10.0.2.2:5000
```

For a physical Android device, use your computer's reachable local network IP address or a deployed backend URL.

### 7. Run the Android Application

Open a separate terminal in the project root.

Start Metro:

```bash
npx react-native start --port 8082
```

Open another terminal and run:

```bash
npx react-native run-android --port 8082
```

Make sure the backend is running before testing authentication and crew features.

## 🔐 Security Notes

- Firebase service-account credentials are excluded from version control.
- Environment files and local credentials must never be committed.
- Configure appropriate Firebase security settings and MongoDB access controls.
- Use a properly secured backend deployment for production.

## 🚀 Future Improvements

- Production backend deployment.
- Improved battery optimization and location accuracy.
- Push notifications for crew activity.
- More detailed location-sharing controls.
- Additional map and navigation improvements.

## 👨‍💻 Author

**Kishu Jain**

- GitHub: [Kiissshhhh](https://github.com/Kiissshhhh)
- LinkedIn: [kishu-jain](https://www.linkedin.com/in/kishu-jain/)

---

*FindMyCrew — Stay connected, wherever you are.*