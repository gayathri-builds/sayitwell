# SayItWell — Setup & Deployment Guide
## From zero to live public website in ~15 minutes

---

## STEP 1 — Create a Supabase account (free)

1. Go to https://supabase.com
2. Click "Start your project" → sign in with GitHub
3. Click "New Project"
   - Name: `sayitwell`
   - Password: choose a strong DB password (save it)
   - Region: pick closest to your users
4. Wait ~2 minutes for your project to launch

---

## STEP 2 — Set up the database

1. In your Supabase dashboard → click "SQL Editor" (left sidebar)
2. Click "New Query"
3. Open the file `supabase-schema.sql` (in this folder)
4. Copy ALL the contents and paste into the SQL Editor
5. Click "Run" (green button)
6. You should see: "Success. No rows returned"

Your database is now ready with:
- `profiles` table (stores usernames, avatars, streaks, progress)
- Row Level Security (users can only edit their own data)
- Auto-create profile trigger (fires when someone signs up)

---

## STEP 3 — Get your API keys

1. In Supabase dashboard → Settings (gear icon) → API
2. Copy these two values:

   - **Project URL** → looks like: `https://abcdefg.supabase.co`
   - **anon / public key** → long string starting with `eyJ...`

3. Open `src/supabaseClient.js` in this project
4. Replace the placeholder values:

```js
const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";  // ← your URL
const SUPABASE_ANON_KEY = "YOUR_ANON_PUBLIC_KEY";             // ← your key
```

---

## STEP 4 — Enable Google Login (optional)

1. Supabase dashboard → Authentication → Providers
2. Find "Google" → toggle ON
3. You'll need a Google OAuth Client ID and Secret:
   - Go to https://console.cloud.google.com
   - New Project → APIs & Services → Credentials
   - Create OAuth 2.0 Client ID (Web application)
   - Authorized redirect URI: `https://YOUR_PROJECT_ID.supabase.co/auth/v1/callback`
4. Paste the Client ID and Secret into Supabase

---

## STEP 5 — Run locally to test

```bash
# Install dependencies
npm install

# Start development server
npm start

# Opens at http://localhost:3000
```

Create a test account, check that:
- ✅ Sign up works
- ✅ Sign in works
- ✅ Profile saves to Supabase
- ✅ Streak/practiced syncs across sessions

---

## STEP 6 — Deploy publicly (free on Vercel)

### Option A: Vercel (recommended — easiest)

1. Go to https://vercel.com → sign in with GitHub
2. Push this project to a GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "Initial SayItWell"
   git remote add origin https://github.com/YOUR_USERNAME/sayitwell.git
   git push -u origin main
   ```
3. In Vercel → "Add New Project" → import your GitHub repo
4. Build settings (auto-detected):
   - Framework: Create React App
   - Build command: `npm run build`
   - Output dir: `build`
5. Click "Deploy" → your app is live in ~2 minutes!
6. You get a free URL like: `https://sayitwell.vercel.app`

### Option B: Netlify (also free)

1. Go to https://netlify.com
2. Drag and drop the `build` folder after running `npm run build`
3. Done — live instantly

### Option C: GitHub Pages (free, slightly more setup)

```bash
npm install gh-pages --save-dev
# Add to package.json scripts: "deploy": "gh-pages -d build"
npm run build
npm run deploy
```

---

## STEP 7 — Custom domain (optional, ~$10/year)

1. Buy a domain at Namecheap or Google Domains
   - e.g. `sayitwell.app` or `sayitwell.io`
2. In Vercel → your project → Settings → Domains
3. Add your domain → follow DNS instructions
4. Takes ~10 minutes to go live

---

## How data is stored (for your reference)

```
Supabase PostgreSQL Database
└── profiles table
    ├── id          (UUID, links to auth.users)
    ├── username    (unique text)
    ├── avatar      (emoji string)
    ├── streak      (integer)
    ├── practiced   (array of lesson IDs)
    ├── quiz_scores (array of scores)
    ├── created_at
    └── updated_at

Supabase Auth (separate, built-in)
└── auth.users
    ├── id       (UUID)
    ├── email    (bcrypt-protected)
    └── password (hashed automatically — you never see it)
```

Passwords are **hashed by Supabase** using bcrypt — 
they are never stored as plain text. This is industry standard.

---

## Tech Stack Summary

| Layer | Technology | Cost |
|-------|-----------|------|
| Frontend | React | Free |
| Auth | Supabase Auth | Free (50,000 users) |
| Database | Supabase PostgreSQL | Free (500MB) |
| Hosting | Vercel | Free (100GB bandwidth) |
| AI Chat | Anthropic Claude API | Pay per use |
| Domain | Namecheap / Google | ~$10/year |

**Total cost to launch: $0** (until you scale up)

---

## Questions?

- Supabase docs: https://supabase.com/docs
- Vercel docs: https://vercel.com/docs
- React docs: https://react.dev
