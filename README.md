# 🎱 BingoConnect

Kahoot-style multiplayer cultural bingo for classrooms. Supports 100–300 students in real time using Firebase Realtime Database.

---

## Folder Structure

```
bingoconnect/
├── components/
│   └── Confetti.js         # Confetti animation on win
├── lib/
│   ├── firebase.js         # Firebase connection
│   └── game.js             # Board logic, helpers
├── pages/
│   ├── _app.js             # Global app wrapper
│   ├── index.js            # Landing page
│   ├── host.js             # Host: setup, lobby, game control
│   ├── join.js             # Student join page
│   ├── game.js             # Student game board (real-time)
│   └── results.js          # Winner / scoreboard page
├── styles/
│   └── globals.css         # All styles
├── .env.local              # Firebase credentials (never commit this!)
├── package.json
└── README.md
```

---

## Step-by-Step Deployment

### 1. Install Node.js
Download from https://nodejs.org (choose LTS version)

### 2. Install dependencies
Open Terminal (Mac) or Command Prompt (Windows) in the bingoconnect folder:
```bash
npm install
```

### 3. Test locally
```bash
npm run dev
```
Open http://localhost:3000 — you should see the app!

### 4. Deploy to Vercel (free)

a) Go to https://github.com and create a free account
b) Create a new repository called `bingoconnect`
c) Upload all files EXCEPT `.env.local` (keep that secret!)
d) Go to https://vercel.com and sign in with GitHub
e) Click "Add New Project" → import your `bingoconnect` repo
f) Before deploying, click "Environment Variables" and add each variable from .env.local:

   NEXT_PUBLIC_FIREBASE_API_KEY
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
   NEXT_PUBLIC_FIREBASE_PROJECT_ID
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
   NEXT_PUBLIC_FIREBASE_APP_ID
   NEXT_PUBLIC_FIREBASE_DATABASE_URL

g) Click Deploy — Vercel gives you a free URL like bingoconnect.vercel.app

---

## How It Works

1. Teacher goes to /host → creates room → gets 6-digit PIN
2. Students go to /join → enter PIN + nickname → get random bingo board
3. Teacher reveals prompts one by one from the dashboard
4. Students tap cells that match → first to complete 2 lines wins
5. Winner screen with confetti + full scoreboard

---

## Firebase Security (important before going public)

In Firebase Console → Realtime Database → Rules, change to:
```json
{
  "rules": {
    "rooms": {
      "$pin": {
        ".read": true,
        ".write": true
      }
    }
  }
}
```
This is fine for classroom use. For production, add authentication.

---

## Scaling

Firebase Realtime Database free tier (Spark plan):
- 100 simultaneous connections ✓
- 1GB storage ✓
- 10GB/month transfer ✓

For 300+ students simultaneously, upgrade to Blaze plan (~$5–25/month depending on usage).
