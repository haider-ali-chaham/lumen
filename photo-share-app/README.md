# Lumen — Scalable Cloud-Native Photo Sharing App

A production-style, serverless photo-sharing platform built on **Azure** (Static Web Apps + Functions + Cosmos DB + Blob Storage). Creators publish curated entries; consumers discover, rate, and comment.

> Built for Ulster University CW2 — Scalable Advanced Software (75%).

---

## Architecture

```
┌─────────────────────┐      ┌──────────────────────┐
│   Browser (Static   │◀────▶│  Azure Static Web    │
│   Web App frontend) │ HTTPS│  Apps (global CDN)   │
└─────────┬───────────┘      └──────────┬───────────┘
          │ REST                         │ Bundled Functions
          ▼                              ▼
┌─────────────────────────────────────────────────────┐
│            Azure Functions (Node 18)                │
│  /getPhotos /getUploadUrl /savePhoto                │
│  /addComment /ratePhoto                             │
└─────┬──────────────────────────┬────────────────────┘
      │                          │
      ▼                          ▼
┌──────────────┐        ┌────────────────────┐
│  Cosmos DB   │        │  Blob Storage      │
│  (photos +   │        │  (image files,     │
│  comments +  │        │   direct SAS       │
│  ratings)    │        │   upload)          │
└──────────────┘        └────────────────────┘

Auth: Static Web Apps built-in (GitHub + Microsoft/AAD)
Role: "creator" assigned via Azure Portal invite
```

**Key scalability features:**
- **Serverless compute** — Functions auto-scale to zero and up on demand
- **Global CDN** — Static Web Apps serve the frontend from edge locations
- **Direct-to-blob upload via SAS** — no image bytes transit through Functions, so compute costs stay flat even at high upload volume
- **Cosmos DB autoscale** — set a max RU/s, pay for what you use
- **Managed authentication** — no auth server to run or secure

---

## Local Development

```bash
# Install Functions dependencies
cd api
npm install

# Create a local settings file from the template
cp local.settings.json.example local.settings.json
# Fill in the Cosmos + Blob values from Azure Portal

# Install the SWA CLI (simulates the whole stack locally)
npm install -g @azure/static-web-apps-cli azure-functions-core-tools@4

# From the project root:
cd ..
swa start ./frontend --api-location ./api
# Open http://localhost:4280
```

---

## 🚀 Deployment — Step by Step (aaj raat ke liye)

### Step 1 — GitHub par push karo (2 min)

```bash
cd photo-share-app
git init
git add .
git commit -m "Initial commit: Lumen photo sharing app"
git branch -M main
# Make a new empty repo on github.com, then:
git remote add origin https://github.com/<your-username>/lumen.git
git push -u origin main
```

### Step 2 — Cosmos DB banao (5 min)

1. [portal.azure.com](https://portal.azure.com) par jao
2. **Create a resource** → **Azure Cosmos DB**
3. **Azure Cosmos DB for NoSQL** choose karo → **Create**
4. Settings:
   - **Subscription:** Azure for Students (ya jo bhi active hai)
   - **Resource group:** `lumen-rg` (naya banao)
   - **Account name:** `lumen-cosmos-<your-initials>` (globally unique hona chahiye)
   - **Location:** UK South (ya koi bhi nazdeeki)
   - **Capacity mode:** **Serverless** ← ye zaroori hai free-tier jaisa kaam karne ke liye
5. **Review + Create** → **Create** (5 min lagengay provisioning ko)
6. Deployment complete hone par → resource mein jao → **Keys** tab
7. Copy karo: **URI** aur **Primary Key** (baad mein use honge)

### Step 3 — Storage Account + Blob Container banao (3 min)

1. **Create a resource** → **Storage account**
2. Settings:
   - **Resource group:** `lumen-rg` (same)
   - **Name:** `lumenstore<initials>` (lowercase, unique, koi special characters nahi)
   - **Region:** Same as Cosmos
   - **Performance:** Standard
   - **Redundancy:** LRS (locally-redundant, sasta hai)
3. **Review + Create** → **Create**
4. Resource mein jao → **Containers** → **+ Container**
   - Name: `photos`
   - Public access level: **Blob (anonymous read access for blobs only)** ← taake images browser se directly load ho sakein
5. Left menu → **Configuration** → **Allow Blob anonymous access** = **Enabled** → Save
6. Left menu → **Resource sharing (CORS)** → **Blob service** tab:
   - Allowed origins: `*` (baad mein apne SWA domain se replace kar dena)
   - Allowed methods: `GET, PUT, POST, OPTIONS`
   - Allowed headers: `*`
   - Exposed headers: `*`
   - Max age: `3600`
   - **Save**
7. Left menu → **Access keys** → copy karo:
   - **Storage account name**
   - **key1 → Key**
   - **key1 → Connection string**

### Step 4 — Static Web App deploy karo (5 min)

1. **Create a resource** → **Static Web App**
2. Settings:
   - **Resource group:** `lumen-rg`
   - **Name:** `lumen-app`
   - **Plan type:** **Free**
   - **Region for API:** East US 2 (ya closest available — Free tier sab regions mein nahi hai)
   - **Source:** GitHub → sign in aur apni repo select karo
   - **Branch:** `main`
   - **Build presets:** **Custom**
   - **App location:** `/frontend`
   - **Api location:** `/api`
   - **Output location:** (khali chhor do)
3. **Review + Create** → **Create**
4. Azure automatically tumhari GitHub repo mein ek workflow file add karega (`.github/workflows/...`) aur deploy shuru ho jayega
5. GitHub → Actions tab mein build progress dekho (~3 min)

### Step 5 — Environment variables add karo (3 min)

Static Web App → left menu → **Environment variables** → **+ Add**. In sab ko add karo:

| Name | Value |
|------|-------|
| `COSMOS_ENDPOINT` | Step 2 wali URI |
| `COSMOS_KEY` | Step 2 wali Primary Key |
| `COSMOS_DATABASE` | `lumen` |
| `COSMOS_CONTAINER` | `photos` |
| `BLOB_CONNECTION_STRING` | Step 3 wali connection string |
| `BLOB_ACCOUNT_NAME` | Step 3 wala storage account name |
| `BLOB_ACCOUNT_KEY` | Step 3 wali key1 |
| `BLOB_CONTAINER` | `photos` |

**Save** → Functions automatically restart ho jayengi.

### Step 6 — Creator role assign karo (2 min)

1. Pehle site par jao (SWA ka URL: Overview page par milega, kuch is tarah: `https://lumen-app-xxxx.azurestaticapps.net`)
2. "Sign In" karo GitHub ya Microsoft se — ye tumhe system mein register kar dega
3. Azure Portal → Static Web App → **Role management** → **Invite**
   - **Authorization provider:** GitHub (ya jo use kiya)
   - **Invitee details:** tumhari GitHub username / email
   - **Role:** `creator`
   - Invitation link generate karo → us link par click karke accept karo
4. Ab `/creator.html` par ja sakte ho aur upload kar sakte ho

### Step 7 — Test karo ✅

- Sign out / sign in (token refresh ke liye)
- Upload nav link ab dikhega
- Ek test image upload karo title/caption ke saath
- Homepage par woh appear hoga → click karke rate + comment karo

---

## 🎬 Demo Video Tips (5 minute video ke liye)

Screen recording ke waqt ye sab dikhao:
1. **Architecture slide** first (context)
2. **Browse/search feature** (consumer view)
3. **Login flow** (auth working)
4. **Upload flow** as creator — ye sabse important hai
5. **Azure Portal mein switch karo** live:
   - Cosmos DB → Data Explorer → nayi entry dikhao
   - Storage → `photos` container → naya blob dikhao
   - Functions → Monitor tab → function invocations dikhao
6. **Comment + rate** feature
7. **Role enforcement** dikhao: sign out ya non-creator account se `/creator.html` access ki koshish → 401 redirect

---

## 💰 Cost & Free Tier Notes

Sab kuch **free tier** mein fit ho sakta hai aam student usage ke liye:
- **Static Web Apps Free:** 100 GB bandwidth/month, 0.5 GB storage, 2 custom domains — hamesha free
- **Azure Functions:** 1M executions/month free (Consumption plan — SWA managed Functions ke andar included)
- **Cosmos DB Serverless:** first 1000 RU/s lifetime free + 25 GB hamesha free (free-tier discount)
- **Blob Storage:** first 5 GB LRS + 20k read/10k write operations/month free for first 12 months
- **Auth:** zero cost (built into SWA)

Demo ke baad resource group delete kar dena charges se bachne ke liye.

---

## 📁 Project Structure

```
photo-share-app/
├── frontend/                    # Static Web App content
│   ├── index.html              # Consumer homepage (photo feed)
│   ├── login.html              # Sign-in page
│   ├── creator.html            # Upload page (role-protected)
│   ├── css/styles.css          # Editorial design system
│   └── js/
│       ├── app.js              # Shared API client + auth UI
│       ├── feed.js             # Feed grid + modal + rating/comments
│       └── creator.js          # Upload form with drag-drop + SAS flow
├── api/                         # Azure Functions (Node.js 18)
│   ├── host.json
│   ├── package.json
│   ├── local.settings.json.example
│   ├── shared/db.js            # Cosmos + Blob SDK wrappers
│   ├── getPhotos/              # GET — list + search
│   ├── getUploadUrl/           # POST — issue SAS URL (creator only)
│   ├── savePhoto/              # POST — persist metadata (creator only)
│   ├── addComment/             # POST — append comment (auth required)
│   └── ratePhoto/              # POST — 1-5 star rating (auth required)
├── staticwebapp.config.json    # Routes + role-based access + fallback
├── .gitignore
└── README.md                    # Ye file
```

---

## 🐛 Troubleshooting

**Deploy fail ho gaya:**
- GitHub Actions logs dekho — usually `package.json` ka issue hota hai
- `api/package.json` mein dependencies sahi hain?

**"Forbidden" when uploading:**
- Role assign hua hai? Role management mein check karo
- Sign out → sign in karo (token refresh)

**Images show nahi ho rahin:**
- Storage account → Configuration → "Allow Blob anonymous access" enabled?
- Container `photos` ka access level "Blob" set hai?
- CORS settings configured hain?

**Functions 500 de rahi hain:**
- Environment variables sab set hain (Step 5)?
- Static Web App → Functions → Monitor tab logs dekho

**"Creator role" ka link nahi dikh raha:**
- `/.auth/me` endpoint par jao browser mein — `userRoles` array mein `creator` hona chahiye
- Nahi hai? Role management se invite link accept dobara karo

---

## 📚 References

- Azure Static Web Apps: https://learn.microsoft.com/en-us/azure/static-web-apps/
- Azure Functions (Node.js): https://learn.microsoft.com/en-us/azure/azure-functions/functions-reference-node
- Cosmos DB SDK: https://learn.microsoft.com/en-us/azure/cosmos-db/nosql/
- Blob SAS tokens: https://learn.microsoft.com/en-us/azure/storage/common/storage-sas-overview
- SWA Authentication: https://learn.microsoft.com/en-us/azure/static-web-apps/authentication-authorization
