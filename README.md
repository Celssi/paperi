# Paperi - Collaborative Notes App

A collaborative notes application inspired by Dropbox Paper, built with Next.js, Firebase, and TipTap editor.

## Features

- 📝 Rich text editing with TipTap (bullet points, numbered lists, checkboxes)
- 🖼️ Images in notes (toolbar button, paste or drag and drop)
- 🔐 Firebase Authentication (Google sign-in only)
- 📱 Mobile-first PWA design
- 🔄 Real-time collaboration for shared notes
- 📂 Private and shared note categories
- ⚡ Built with Next.js 15 and Chakra UI v2

## Getting Started

### Prerequisites

- Node.js 18 or later
- Firebase project with Authentication and Firestore enabled
- Firebase CLI: `npm install -g firebase-tools`
- Google Cloud account (for deployment)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd paperi
```

2. Install dependencies:

```bash
npm install
```

3. Configure Firebase:
   - Copy `.env.example` to `.env.local`
   - Add your Firebase config values (from Firebase Console > Project Settings > General)
   - Set `NEXT_PUBLIC_ALLOWED_EMAILS` to a comma-separated list of allowed emails
   - Enable Google Authentication in Firebase Console
   - Set up Firestore database
   - Deploy Firestore security rules: `firebase deploy --only firestore:rules`
   - **Important:** When adding users, set `NEXT_PUBLIC_ALLOWED_EMAILS` and run `npm run sync-firestore-rules` before deploying rules

4. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Setting up Firestore Security Rules

To fix the "permission-denied" error, you need to deploy the Firestore security rules:

1. Login to Firebase CLI:

```bash
firebase login
```

2. Initialize Firebase in your project (if not already done):

```bash
firebase init firestore
```

3. Deploy the security rules:

```bash
firebase deploy --only firestore:rules
```

The security rules are configured to:

- Only allow access to users with the specified email addresses
- Users can create and edit their own notes
- Users can read and edit shared notes from both users
- Private notes are only accessible to their creator

### Images in notes

Images are uploaded to Firebase Storage under `users/{uid}/notes/{noteId}/` (set `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`); the note HTML only keeps the returned download URLs. Deleting a note removes its images too. Without a storage bucket a new image is rejected and old notes' inline base64 images keep working. Because images live outside Firestore, the 1 MiB document limit mostly applies to text:

- images are downscaled in the browser to at most 1600 px on the longest side and re-encoded as WebP (JPEG fallback), quality 0.8
- only PNG, JPEG, WebP and GIF are accepted (no SVG)
- the image is uploaded only after every upload in a save succeeds, so a failed upload never writes half-replaced HTML
- the base64 data-URL size limits (~900 kB content, ~1 MB save) remain only as a fallback for the no-bucket case

## Deployment

### Google Cloud Run

Firebase config must be passed at build time (no secrets in source code).

**Option A: Local build with .env**

```bash
chmod +x scripts/docker-build.sh
./scripts/docker-build.sh -t paperi
docker tag paperi gcr.io/YOUR_PROJECT_ID/paperi
docker push gcr.io/YOUR_PROJECT_ID/paperi
gcloud run deploy paperi \
  --image gcr.io/YOUR_PROJECT_ID/paperi \
  --platform managed \
  --region YOUR_REGION \
  --allow-unauthenticated
```

**Option B: Cloud Build with Secret Manager (recommended for CI/CD)**

1. Create secrets in Secret Manager:

```bash
echo -n "your-api-key" | gcloud secrets create FIREBASE_API_KEY --data-file=-
echo -n "paperi-xxx.firebaseapp.com" | gcloud secrets create FIREBASE_AUTH_DOMAIN --data-file=-
echo -n "paperi-xxx" | gcloud secrets create FIREBASE_PROJECT_ID --data-file=-
echo -n "paperi-xxx.firebasestorage.app" | gcloud secrets create FIREBASE_STORAGE_BUCKET --data-file=-
echo -n "123456789" | gcloud secrets create FIREBASE_MESSAGING_SENDER_ID --data-file=-
echo -n "1:123:web:xxx" | gcloud secrets create FIREBASE_APP_ID --data-file=-
echo -n "user1@example.com,user2@example.com" | gcloud secrets create ALLOWED_EMAILS --data-file=-
```

2. Grant Cloud Build access to secrets:

```bash
gcloud secrets add-iam-policy-binding FIREBASE_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER@cloudbuild.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
# Repeat for each secret
```

3. Build and deploy:

```bash
gcloud builds submit --config=cloudbuild.yaml
gcloud run deploy paperi \
  --image gcr.io/YOUR_PROJECT_ID/paperi \
  --platform managed \
  --region YOUR_REGION \
  --allow-unauthenticated
```

## Architecture

### Frontend

- **Next.js 15**: React framework with App Router
- **Chakra UI v2**: Component library for UI
- **TipTap**: Rich text editor
- **PWA**: Progressive Web App capabilities

### Backend

- **Firebase Auth**: Authentication with Google sign-in
- **Firestore**: Real-time database for notes storage
- **Real-time listeners**: Instant synchronization for shared notes

### Deployment

- **Docker**: Containerized application
- **Google Cloud Run**: Serverless deployment platform

## Project Structure

```
src/
├── app/                    # Next.js app router
├── components/             # React components
│   ├── AppHeader.tsx      # Navigation header
│   ├── LoginPage.tsx      # Authentication page
│   ├── NoteEditor.tsx     # Note editing modal
│   ├── NotesList.tsx      # Notes listing
│   └── TipTapEditor.tsx   # Rich text editor
├── context/               # React contexts
│   └── AuthContext.tsx    # Authentication context
├── hooks/                 # Custom hooks
│   └── usePWA.ts         # PWA registration
├── lib/                   # Utility libraries
│   ├── firebase.ts       # Firebase configuration
│   └── firestore.ts      # Firestore operations
├── styles/                # CSS styles
│   └── editor.css        # TipTap editor styles
└── types/                 # TypeScript types
    └── index.ts          # App-wide type definitions
```

## License

This project is private and intended for personal use only.
