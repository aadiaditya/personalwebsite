# How to Run Locally

## Quick Start (Easiest Method)

### Option 1: Using Python (if you have Python installed)

1. **Open Terminal/PowerShell** in your project folder:
   ```bash
   cd C:\Users\adity\OneDrive\Desktop\My_Website\intropage
   ```

2. **Start a local server**:
   
   **For Python 3:**
   ```bash
   python -m http.server 8000
   ```
   
   **For Python 2:**
   ```bash
   python -m SimpleHTTPServer 8000
   ```

3. **Open your browser** and go to:
   ```
   http://localhost:8000
   ```

4. **To stop the server**: Press `Ctrl + C` in the terminal

---

### Option 2: Using Node.js (if you have Node.js installed)

1. **Install a simple HTTP server** (one-time setup):
   ```bash
   npm install -g http-server
   ```

2. **Start the server**:
   ```bash
   http-server -p 8000
   ```

3. **Open your browser** and go to:
   ```
   http://localhost:8000
   ```

---

### Option 3: Using VS Code Live Server Extension

1. **Install the extension**:
   - Open VS Code
   - Go to Extensions (Ctrl+Shift+X)
   - Search for "Live Server"
   - Install it

2. **Run the server**:
   - Right-click on `index.html`
   - Select "Open with Live Server"
   - Your browser will open automatically

---

### Option 4: Direct File Opening (Limited - May have CORS issues)

Simply double-click `index.html` to open it in your browser.

**Note**: This method may have issues with the Supabase integration due to CORS policies. Use one of the server methods above for best results.

---

## Testing the Upload Feature

1. Make sure you've:
   - ✅ Set up your Supabase credentials in `docs.js`
   - ✅ Created the `personal-docs` bucket in Supabase
   - ✅ Made the bucket **Private**

2. Navigate to the docs page:
   - Click "Personal Documents" from the home page
   - Enter your password

3. Upload a test file:
   - Click "Choose File" and select a document
   - Click "Upload"
   - The file should appear in your documents list

---

## Troubleshooting

### "CORS error" or "Network error"
- Make sure you're using a local server (Option 1, 2, or 3 above)
- Don't just double-click the HTML file

### "Error loading documents"
- Check your Supabase URL and Anon Key in `docs.js`
- Make sure the bucket name is `personal-docs`
- Verify the bucket exists in your Supabase dashboard

### Upload fails
- Check browser console (F12) for error messages
- Make sure the bucket is set to **Private** (not Public)
- Verify your Supabase credentials are correct

---

## Next Steps

Once everything works locally, you can deploy to Vercel:
1. Push your code to GitHub
2. Import the repository in Vercel
3. Deploy!


