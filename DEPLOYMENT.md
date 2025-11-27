# HBI Calendar & Promise - Deployment Configuration

## Build Output
The application has been successfully built and is ready for deployment.

### Build Location
- **Output Directory**: `dist/`
- **Entry Point**: `dist/index.html`
- **Build Command**: `npm run build`

### Build Details
- **Bundle Size**: ~516 KB (126 KB gzipped)
- **Format**: SPA (Single Page Application)
- **Framework**: React 19 + Vite 6

## Deployment Options

### 1. Netlify (Recommended)
- **Configuration**: `netlify.toml` is included
- **Steps**:
  1. Push to GitHub repository
  2. Connect repository to Netlify
  3. Netlify will auto-detect and use `netlify.toml`
  4. Deploy URL will be provided

### 2. Vercel
- **Steps**:
  1. Install Vercel CLI: `npm i -g vercel`
  2. Run: `vercel`
  3. Follow interactive setup
  4. Deploy

### 3. GitHub Pages
- **Steps**:
  1. Build the app: `npm run build`
  2. Push `dist` folder to `gh-pages` branch
  3. Enable GitHub Pages in repository settings
  4. URL: `https://thuthignr.github.io/-hbi-calendar-promise`

### 4. Docker (Self-Hosted)
Use the included `Dockerfile` for containerized deployment.

### 5. Traditional Node.js Server
Use the included `server.js` for production deployment.

## Environment Variables
Required for production:
- `GEMINI_API_KEY`: Google Gemini API key for verse of the day feature

## Pre-Deployment Checklist
- ✅ Build completed successfully
- ✅ All dependencies installed
- ✅ No critical errors
- ✅ netlify.toml configured
- ⚠️ GEMINI_API_KEY needs to be set in deployment platform

## Production Notes
- The application uses localStorage for event storage (client-side only)
- Verse of the day requires valid GEMINI_API_KEY
- SPA routing is configured to redirect all routes to index.html
- All assets are optimized and minified

## Next Steps
1. Set up GEMINI_API_KEY in your deployment platform
2. Choose a deployment option from above
3. Monitor application performance
4. Configure custom domain if needed
