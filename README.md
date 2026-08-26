# Personal Gemini Journal

A production-grade, privacy-first AI journaling web application built with **React 19**, **Express**, **Firebase Authentication**, **Cloud Firestore**, and **Google Gemini API**.

---

## Architecture & Security Highlights

1. **Cryptographic Authentication**: Secure identity verification via Firebase Federated Google Sign-In with RSA-SHA256 ID Token validation on the backend.
2. **Strict User Isolation**: Journal documents and subcollections are stored under `/users/{userId}/entries/{entryId}` and guarded by hardened Firestore Security Rules.
3. **Zero Client-Side API Keys**: The Gemini API key is kept exclusively on the Express backend and injected in production via Google Cloud Secret Manager.
4. **Resilient AI Fallback Ladder**: Automated fallback chain (`gemini-3.7-flash` -> `gemini-2.5-flash` -> `gemini-3.1-flash-lite` -> `gemini-flash-latest`) guaranteeing continuous availability.
5. **Multi-Turn Companion Dialogue**: Deep Socratic dialogue and auto-summarization that captures emergent psychological insights.

---

## 1. Firestore Security Rules

Deploy the owner-bound security rules located in `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Zero insecure defaults - deny all by default
    match /{document=**} {
      allow read, write: if false;
    }

    // Owner-bound isolation strictly by authenticated UID
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;

        match /conversation/{messageId} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
      }
    }
  }
}
```

---

## 2. Google Cloud Prerequisites & Secret Manager Setup

### Enable Required Google Cloud APIs

```bash
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com \
  identitytoolkit.googleapis.com
```

### Store Gemini API Key in Secret Manager

```bash
# 1. Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 2. Grant the default Cloud Run service account access to read the secret
export PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 3. Cloud Run Deployment Flow

Deploy the container to Cloud Run with automatic secret mounting and campaign verification labeling:

```bash
# Build and deploy service to Cloud Run
gcloud run deploy personal-gemini-journal \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest" \
  --update-labels=dev-tutorial=cloud-run-ai-challenge
```

---

## 4. Local Development

```bash
# Install dependencies
npm install

# Start development server on port 3000
npm run dev

# Run type check / linting
npm run lint

# Build production bundle
npm run build
```

---

## 5. Comprehensive Functional Walkthrough & Manual Test Plan

| Test ID | Module / Feature | Step-by-Step User Actions | Expected Output / Verification Result |
| :--- | :--- | :--- | :--- |
| **TC-01** | **Google Authentication** | Click "Continue with Google" on the unauthenticated landing screen. | Firebase Auth popup opens, completes OAuth exchange, user profile is saved/updated in `/users/{uid}`, and user is redirected to the Journal Writing Canvas. |
| **TC-02** | **Journal Reflection with Gemini** | Write a thought (e.g., *"I felt overwhelmed with meetings today but found joy in an evening walk"*), select Mood (e.g. *Reflective*), click **"Reflect with Gemini"**. | Progress spinner displays, backend `/api/journal/analyze` verifies ID token, executes fallback ladder, and persists entry with Title, Mood, empathetic AI Summary, Deep Reflection, and actionable micro-habits to `/users/{uid}/entries/{id}`. |
| **TC-03** | **Offline / Raw Draft Preservation** | Start typing an entry without submitting, then reload browser page. | Unsaved text is instantly restored from local draft cache with zero data loss. |
| **TC-04** | **Direct Raw Entry Save** | Type a thought and click **"Save Raw Draft"**. | Entry is saved immediately to Firestore without calling Gemini API, appearing on the timeline. |
| **TC-05** | **Multi-Turn Companion Dialogue** | Open any journal entry, scroll to "Explore Deeper with Gemini", select an inquiry starter or type *"Why do I react this way to meeting overload?"*, click **Send**. | User message is saved to subcollection `/users/{uid}/entries/{id}/conversation`, turnCount increments, and Gemini responds with an empathetic, non-judgmental perspective. |
| **TC-06** | **Auto-Summarize Dialogue** | After 2+ conversation turns, click **"Auto-Summarize Dialogue"**. | Backend `/api/journal/summarize` synthesizes multi-turn dialogue into an updated holistic summary and new breakthrough key insights. |
| **TC-07** | **Timeline Filtering & Search** | Go to "Journal Timeline", search for keywords in the search bar, filter by Mood (e.g. *Reflective*), and toggle sorting. | Entries filter dynamically in real time. |
| **TC-08** | **Mindful Analytics & Insights** | Click "Insights" tab. | Displays total reflections count, dialogue turns, emotional distribution bar graph, and top thematic tags. |
| **TC-09** | **Export Data & Sovereignty** | Open an entry and click **"Export .md"**. | Downloads a structured Markdown file containing original content, Gemini reflection, action checklist, and the full multi-turn transcript. |
| **TC-10** | **Owner Isolation & Delete** | Delete an entry via the "Delete" button and confirm dialog. | Entry and conversation subcollection are removed; other users cannot read or delete this data. |
| **TC-11** | **Sign Out** | Click "Sign Out" in the navbar. | Session is revoked, local state clears, and user returns to the secure authentication screen. |
