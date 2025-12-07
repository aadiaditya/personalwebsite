# Professional Intro Page

A simple, clean professional introduction website with secure document storage.

## Features

- **Main Intro Page**: Clean, professional landing page with your background and experience
- **Documents Page**: Secure password-protected page to store and download personal documents
- **Upload Documents**: Upload files directly from the UI (no need to use Supabase dashboard)
- **Delete Documents**: Remove documents directly from the UI
- **Supabase Integration**: Documents stored securely in Supabase Storage

## Setup Instructions

### 1. Supabase Configuration

You'll need the following from your Supabase project:

1. **Supabase URL**: Found in Project Settings → API → Project URL
2. **Supabase Anon Key**: Found in Project Settings → API → Project API keys → `anon` `public`

### 2. Create Storage Bucket

1. Go to your Supabase Dashboard
2. Navigate to **Storage** in the left sidebar
3. Click **New bucket**
4. Name it: `personal-docs`
5. **Important**: Make it **Private** (uncheck "Public bucket")
6. Click **Create bucket**

### 3. Set Up Bucket Policies (Optional but Recommended)

For extra security, you can set up Row Level Security policies. However, since we're using password protection in the app, the bucket being private is sufficient.

### 4. Configure the App

1. Open `docs.js`
2. Replace the following values:

```javascript
const SUPABASE_URL = 'YOUR_SUPABASE_URL';  // Your Supabase project URL
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';  // Your Supabase anon key
const DOCS_PASSWORD = 'your-secure-password-here';  // Set your own password
```

### 5. Upload Documents

You can upload documents in two ways:

**Option A: From the UI (Recommended)**
1. Run the site locally (see `LOCAL_SETUP.md`)
2. Navigate to the documents page
3. Enter your password
4. Click "Choose File" and select your document
5. Click "Upload"

**Option B: From Supabase Dashboard**
1. Go to Supabase Dashboard → Storage → `personal-docs` bucket
2. Click **Upload file**
3. Upload your documents (H1B copy, DL copy, Resume, EAD card, etc.)

**Note**: File names will appear as-is on the documents page, so name them clearly (e.g., `Resume_2025.pdf`, `H1B_Copy.pdf`)

## Deployment to Vercel

1. Push your code to a GitHub repository
2. Go to [Vercel](https://vercel.com)
3. Click **New Project**
4. Import your GitHub repository
5. Vercel will auto-detect it's a static site
6. Click **Deploy**

That's it! Your site will be live.

## File Structure

```
intropage/
├── index.html         # Main intro page
├── docs.html          # Documents page
├── styles.css         # All styles
├── docs.js            # Supabase integration, upload, & password logic
├── README.md          # This file
└── LOCAL_SETUP.md     # Instructions for running locally
```

## Running Locally

See `LOCAL_SETUP.md` for detailed instructions on how to run the site on your local machine.

## Security Notes

- The documents page is password-protected
- Documents are stored in a private Supabase bucket
- Download URLs are signed and expire after 1 hour
- For production, consider using environment variables for sensitive values

## Customization

- **Password**: Change `DOCS_PASSWORD` in `docs.js`
- **Styling**: Edit `styles.css` to match your preferences
- **Content**: Update `index.html` with your latest information

## Environment Variables (Optional for Vercel)

If you want to use environment variables in Vercel (more secure):

1. In Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `DOCS_PASSWORD`

Then update `docs.js` to read from environment variables (requires a small build step or using a static site generator).

For now, the simple approach works perfectly fine!

