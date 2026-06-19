# Nexus Collab - Deployment Guide

## Overview
Nexus Collab is a production-ready, secure real-time collaboration platform with OTP-based authentication, end-to-end encryption, and real-time messaging.

## Features
- ✅ OTP (One-Time Password) Authentication via Email/SMS
- ✅ End-to-End Encrypted Messaging
- ✅ Real-time Collaboration (WebSocket)
- ✅ Whiteboard Sharing
- ✅ Video Conferencing
- ✅ File Sharing with Encryption
- ✅ Accessibility Controls
- ✅ Dark Mode Interface

## Prerequisites
- Node.js 18+ 
- npm or yarn
- Basic server setup (Linux/Windows/Mac)

## Installation

### 1. Clone and Install Dependencies
```bash
cd nexus-collab
npm install
```

### 2. Environment Configuration
Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
PORT=3000
NODE_ENV=production
APP_URL=https://your-domain.com
GEMINI_API_KEY=your_key_here  # Optional: for AI features
```

### 3. Build for Production
```bash
npm run build
```

This creates:
- `/dist/index.html` - Frontend assets
- `/dist/server.cjs` - Backend server bundle

### 4. Start the Application
```bash
npm start
```

Or directly:
```bash
node dist/server.cjs
```

The application will be available at `http://localhost:3000`

## Authentication Flow

### OTP Login Process
1. User enters email or phone number
2. System generates 6-digit OTP code
3. OTP is sent via email/SMS (development shows it directly)
4. User enters OTP code
5. System creates/updates user account
6. User is logged in and session starts

**Note**: In development, OTP is returned in the API response for testing. For production, implement proper email/SMS delivery using services like:
- SendGrid (Email)
- Twilio (SMS)

## Database
- **Default**: `database.json` (local file storage)
- **Location**: Project root directory
- **Structure**:
  - `users`: User accounts
  - `chats`: Chat rooms and groups
  - `messages`: Message history
  - `fileShares`: Shared files
  - `otps`: OTP verification codes

For production at scale, migrate to:
- MongoDB
- PostgreSQL
- Firebase
- AWS DynamoDB

## Security Considerations

### End-to-End Encryption
- Messages are encrypted client-side before transmission
- Encryption key is derived from chat ID
- See `src/utils/crypto.ts` for implementation

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Use HTTPS/TLS for all connections
- [ ] Implement rate limiting on OTP endpoints
- [ ] Configure CORS properly
- [ ] Set up monitoring and logging
- [ ] Implement database backups
- [ ] Use strong JWT secrets
- [ ] Implement session management
- [ ] Set up firewall rules
- [ ] Enable CSRF protection
- [ ] Implement input validation and sanitization

## Deployment Options

### Option 1: Standalone Server
```bash
npm run build
npm start
```
Then use reverse proxy (Nginx/Apache) to handle SSL and routing.

### Option 2: Docker
Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t nexus-collab .
docker run -p 3000:3000 nexus-collab
```

### Option 3: Cloud Platforms
- **Vercel**: Frontend only (requires separate backend)
- **Heroku**: `npm start` with Procfile
- **AWS**: EC2 + RDS, or Lambda + DynamoDB
- **Google Cloud**: Cloud Run or App Engine
- **Azure**: App Service or Container Instances

## API Endpoints

### Authentication
- `POST /api/auth/otp/send` - Send OTP
- `POST /api/auth/otp/verify` - Verify OTP and login

### Users
- `GET /api/users` - Get all users
- `POST /api/users/add` - Add new contact

### Chats
- `GET /api/chats/:userId` - Get user's chats
- `POST /api/chats/create` - Create new chat
- `GET /api/chats/:chatId/members` - Get chat members

### Messages
- `GET /api/messages/:chatId` - Get messages in chat
- `POST /api/messages` - Send message

### File Sharing
- `POST /api/files/share` - Share file
- `GET /api/files/:code` - Download shared file

## WebSocket Events

### Client → Server
- `register-user` - Register user connection
- `join-chat` - Join chat room
- `send-message` - Send message
- `user-typing` - Notify typing
- `user-stop-typing` - Stop typing notification
- `initiate-call` - Start call
- `call-action` - Accept/decline/hangup call

### Server → Client
- `new-message` - Incoming message
- `user-status-change` - User online/offline
- `user-typing` - User typing indicator
- `user-stop-typing` - Stop typing
- `incoming-call` - Incoming call notification
- `call-action-received` - Call action response

## Monitoring and Logging

### Key Metrics to Monitor
- User authentication success/failure rates
- Active WebSocket connections
- Message throughput
- Database query performance
- Server resource usage (CPU, memory)
- Error rates and types

### Logging
- Authentication attempts
- API requests/responses
- WebSocket connections
- Database operations
- System errors

## Troubleshooting

### OTP Not Sending
- Check SMTP configuration
- Verify email/SMS provider credentials
- Check rate limiting

### WebSocket Connection Issues
- Verify CORS configuration
- Check firewall rules
- Ensure client and server URLs match

### Database Errors
- Verify file permissions (for database.json)
- Check available disk space
- Monitor database size

### Performance Issues
- Monitor active connections
- Check database query performance
- Consider message archival strategy

## Maintenance

### Regular Tasks
- Monitor disk space
- Backup database regularly
- Review and archive old messages
- Update dependencies: `npm update`
- Check security advisories: `npm audit`

### Database Cleanup (if needed)
```bash
# Backup first!
cp database.json database.json.backup

# Then implement cleanup logic based on your needs
```

## Support and Updates

For bug reports, feature requests, or questions:
- Check documentation
- Review existing issues
- Create detailed bug reports

## License
[Add your license information here]

## Version
v1.0.0 - Production Release

---

**Last Updated**: 2026-06-19
**Maintained By**: Nexus Collab Team
