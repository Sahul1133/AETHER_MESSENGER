# Nexus Collab - Quick Start Guide

## Getting Started in 5 Minutes

### Step 1: Install & Build
```bash
npm install
npm run build
```

### Step 2: Start the Server
```bash
npm start
```

Your app is now running at **http://localhost:3000** 

### Step 3: Login with OTP
1. Go to http://localhost:3000
2. Choose **Email** or **Phone Number**
3. Enter your contact information
4. Click **NEXT**
5. Check your email/phone for the OTP code *(in development, it shows on screen)*
6. Enter the 6-digit OTP
7. Click **VERIFY**
8. Done! You're logged in

### Development Server
For live development with hot reload:
```bash
npm run dev
```

This starts the dev server with automatic reload.

## File Structure
```
nexus-collab/
├── src/
│   ├── App.tsx              # Main app component
│   ├── main.tsx             # React entry point
│   ├── types.ts             # TypeScript types
│   ├── index.css            # Global styles
│   ├── components/          # React components
│   │   ├── Onboarding.tsx   # Login component
│   │   ├── VideoConference.tsx
│   │   ├── Whiteboard.tsx
│   │   ├── FileShareCabinet.tsx
│   │   └── AccessibilityControl.tsx
│   └── utils/
│       └── crypto.ts        # Encryption utilities
├── server.ts                # Backend server
├── index.html               # HTML template
├── package.json             # Dependencies
├── tsconfig.json            # TypeScript config
├── vite.config.ts           # Vite config
├── database.json            # Local database (auto-created)
└── dist/                    # Build output
    ├── index.html
    ├── assets/
    └── server.cjs
```

## Key Features

### 🔐 OTP Authentication
- Email or Phone-based login
- 6-digit OTP codes
- Automatic user creation

### 💬 Messaging
- Real-time chat
- End-to-end encryption
- Read receipts
- Typing indicators

### 📁 File Sharing
- Secure file uploads
- Shareable access codes
- Download tracking

### 🎨 Collaboration
- Whiteboard drawing
- Video conferencing
- Screen sharing
- Real-time updates

### ♿ Accessibility
- Dark mode
- High contrast mode
- Font size adjustment
- Reduced motion option
- Screen reader support

## Configuration

### Environment Variables
Create `.env` file:
```env
PORT=3000
NODE_ENV=production
APP_URL=https://your-domain.com
GEMINI_API_KEY=optional_for_ai_features
```

## Database
- Auto-created as `database.json`
- Stores all user and message data
- Backed up automatically

## Production Deploy

### Build for Production
```bash
npm run build
```

### Start Production Server
```bash
NODE_ENV=production npm start
```

### Using PM2 (Process Manager)
```bash
npm install -g pm2
pm2 start "npm start" --name "nexus-collab"
pm2 save
pm2 startup
```

### Docker Deploy
```bash
docker build -t nexus-collab .
docker run -p 3000:3000 -e NODE_ENV=production nexus-collab
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 3000 in use | Change PORT in `.env` or kill process on port 3000 |
| OTP not showing | Check browser console for errors |
| Messages not sending | Check WebSocket connection in browser Network tab |
| Styling issues | Clear browser cache and reload |

## Common Commands

```bash
# Install dependencies
npm install

# Development with hot reload
npm run dev

# TypeScript type checking
npm run lint

# Build for production
npm run build

# Start production server
npm start

# Clean build artifacts
npm run clean
```

## Next Steps

1. ✅ Customize branding (logo, colors, app name)
2. ✅ Set up email/SMS provider for OTP delivery
3. ✅ Configure HTTPS certificate
4. ✅ Set up proper database (MongoDB, PostgreSQL)
5. ✅ Deploy to your server
6. ✅ Set up monitoring and logging
7. ✅ Configure backup strategy

## Support

For issues or questions:
- Check DEPLOYMENT.md for detailed setup
- Review TypeScript types in `src/types.ts`
- Check server logs for errors
- Verify network connectivity

---

**Ready to go live?** Check out DEPLOYMENT.md for production setup!
