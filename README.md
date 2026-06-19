<div align="center">
<h1>🚀 Nexus Collab</h1>
<p><strong>Secure Real-time Collaboration Platform</strong></p>
<p>End-to-End Encrypted Messaging • WebSocket-Powered • Multi-Feature Collaboration</p>
</div>

# Nexus Collab - Production Ready

A secure, real-time collaboration platform with OTP authentication, end-to-end encryption, and rich collaboration features.

## ✨ Features

- **🔐 OTP Authentication** - Email/Phone based login with 6-digit verification codes
- **💬 Encrypted Messaging** - End-to-end encrypted real-time chat with read receipts
- **🎨 Whiteboard** - Real-time collaborative drawing and sketching
- **📹 Video Conferencing** - Built-in video calls and conferencing
- **📁 Secure File Sharing** - Share files with encrypted access codes
- **♿ Accessibility** - Dark mode, high contrast, font scaling, motion reduction
- **⚡ Real-time Sync** - WebSocket-powered instant updates
- **🔒 Security First** - Client-side encryption, no plaintext storage

## 🚀 Quick Start

**Prerequisites:** Node.js 18+

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Open http://localhost:3000
```

For production deployment, see [DEPLOYMENT.md](./DEPLOYMENT.md)

## 📖 Documentation

- **[QUICKSTART.md](./QUICKSTART.md)** - Get started in 5 minutes
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Production deployment guide
- **[API Documentation](#api)** - REST & WebSocket endpoints

## 🔧 Development

```bash
npm run dev       # Start dev server with hot reload
npm run build     # Build for production
npm run lint      # Type-check with TypeScript
npm run preview   # Preview production build
npm start         # Start production server
npm run clean     # Clean build artifacts
```

## 📦 Project Structure

```
src/
├── App.tsx                    # Main application
├── components/               
│   ├── Onboarding.tsx        # OTP login
│   ├── VideoConference.tsx   # Video calls
│   ├── Whiteboard.tsx        # Drawing canvas
│   ├── FileShareCabinet.tsx  # File sharing
│   └── AccessibilityControl.tsx
├── utils/
│   └── crypto.ts             # End-to-end encryption
└── types.ts                  # TypeScript definitions

server.ts                      # Backend server (Express + Socket.io)
database.json                  # Local database (auto-created)
```

## 🔑 Authentication Flow

1. User enters email or phone number
2. System generates & sends 6-digit OTP
3. User enters OTP code
4. System authenticates & creates session
5. Real-time connection established via WebSocket

**Development**: OTP codes are returned in API responses for testing
**Production**: Integrate with email/SMS providers (SendGrid, Twilio)

## 🔐 Security

- **End-to-End Encryption** - Messages encrypted before sending
- **Client-Side Processing** - Sensitive data never leaves client unencrypted
- **Session Tokens** - JWT-like authentication tokens
- **CORS Protection** - Cross-origin request validation
- **Rate Limiting** - Recommended for production

## 📡 API Endpoints

### Authentication
- `POST /api/auth/otp/send` - Request OTP
- `POST /api/auth/otp/verify` - Verify OTP & login

### Users
- `GET /api/users` - Get all users
- `POST /api/users/add` - Add contact

### Chats & Messages
- `GET /api/chats/:userId` - Get user chats
- `GET /api/messages/:chatId` - Get messages
- `POST /api/messages` - Send message

## 🌐 WebSocket Events

### Emit (Client → Server)
- `register-user` - Register connection
- `join-chat` - Join chat room
- `send-message` - Send message
- `user-typing` - Typing indicator

### Listen (Server → Client)
- `new-message` - Incoming message
- `user-typing` - User typing
- `incoming-call` - Call notification

## 🚀 Deployment

### Local
```bash
npm install && npm run build && npm start
```

### Docker
```bash
docker build -t nexus-collab .
docker run -p 3000:3000 nexus-collab
```

### Cloud Platforms
- **Heroku**: `git push heroku main`
- **Vercel**: Frontend only (separate backend)
- **AWS**: EC2, Lambda, or ECS
- **Google Cloud**: Cloud Run or App Engine
- **Azure**: App Service or Container Instances

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions.

## 📝 Environment Variables

```env
PORT=3000
NODE_ENV=production
APP_URL=https://your-domain.com
GEMINI_API_KEY=optional_for_ai_features
```

## 🗄️ Database

- **Default**: `database.json` (file-based)
- **Supported**: MongoDB, PostgreSQL, Firebase, DynamoDB

For production at scale, migrate to a proper database system.

## 📊 Performance

- **Vite** - Lightning-fast frontend builds
- **esbuild** - Optimized server bundling
- **Socket.io** - Real-time communication
- **WebCrypto** - Native browser encryption

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| OTP not received | Check email spam, verify provider config |
| WebSocket errors | Verify CORS, firewall rules, URL matching |
| Build fails | Clear `node_modules`, run `npm install` |
| Port in use | Change PORT in .env or kill process |

## 📄 License

[Add your license here]

## 👥 Support

- 📖 [Documentation](./DEPLOYMENT.md)
- 🚀 [Quick Start](./QUICKSTART.md)
- 🐛 [Issues](../../issues)

## 🙏 Acknowledgments

- Built with React, TypeScript, Vite
- Real-time powered by Socket.io
- Security through WebCrypto
- UI with Lucide icons and Tailwind CSS

---

<div align="center">
  <p><strong>Nexus Collab v1.0.0</strong></p>
  <p>🔒 Secure • ⚡ Fast • 🚀 Production Ready</p>
</div>
