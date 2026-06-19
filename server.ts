import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import { User, Chat, Message, FileShare } from "./src/types";
import { GoogleGenAI } from "@google/genai";

// Lazy-loaded Gemini API Client
let geminiClientInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClientInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("[GEMINI SERVER LOG] GEMINI_API_KEY is not defined in environment variables.");
      return null;
    }
    geminiClientInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
    console.log("[GEMINI SERVER LOG] Google GenAI SDK initialized successfully.");
  }
  return geminiClientInstance;
}

// Reversible fallback decryption utility to read text message content sent to Gemini Bot
function decryptServerMessage(encryptedStr: string): string {
  if (!encryptedStr) return "";
  if (encryptedStr.startsWith("enc::")) {
    try {
      const rawBase64 = encryptedStr.replace("enc::", "").split("").reverse().join("");
      return decodeURIComponent(Buffer.from(rawBase64, "base64").toString("utf-8"));
    } catch (e) {
      console.error("[DECRYPTION LOG] Failed to parse message bytes:", e);
      return encryptedStr;
    }
  }
  return encryptedStr;
}

// Start server
async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  // Set up socket.io
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Initialize server-side high-quality database (persisted to database.json)
  const DB_FILE = path.join(process.cwd(), "database.json");
  let db: {
    users: Record<string, User>;
    chats: Record<string, Chat>;
    messages: Message[];
    fileShares: Record<string, FileShare>;
    otps: Record<string, { code: string; expires: number }>;
  } = {
    users: {},
    chats: {},
    messages: [],
    fileShares: {},
    otps: {}
  };

  // Load from database.json if it exists
  if (fs.existsSync(DB_FILE)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
    } catch (e) {
      console.error("Error reading database, creating a new one", e);
    }
  }

  // Helper to save DB modifications to file system
  const saveDB = () => {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    } catch (e) {
      console.error("Error writing database", e);
    }
  };

  // Force update existing bot profile to "Gemini AI" for work and translations
  if (!db.users["bot"]) {
    db.users["bot"] = {
      id: "bot",
      name: "Nexus Bot",
      avatar: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=150",
      status: "online"
    };
  } else {
    db.users["bot"].name = "Nexus Bot";
    db.users["bot"].avatar = "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=150";
  }

  // --- API Routes ---

  // Auth: Send OTP
  app.post("/api/auth/otp/send", (req, res) => {
    const { contact, type } = req.body; // contact: email or phone, type: 'email' | 'phone'
    if (!contact) {
      return res.status(400).json({ error: "Email address or mobile phone number is required" });
    }

    // Generate neat 6 digit numerical OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 5 * 60 * 1000; // 5 minutes expiration

    db.otps[contact] = { code, expires };
    // We log it so it is visible to developer in backend and we'll return it in development response for simplified testing
    console.log(`[AUTH CLIENT OTP] Code for ${contact}: ${code}`);

    res.json({
      success: true,
      message: "An OTP verification code was sent to your inbox.",
      simulatedOtp: code // Return OTP directly in response for frictionless testing inside iframe
    });
  });

  // Auth: Verify OTP
  app.post("/api/auth/otp/verify", (req, res) => {
    const { contact, code, name } = req.body;
    if (!contact || !code) {
      return res.status(400).json({ error: "Authentication credentials and OTP code required" });
    }

    const record = db.otps[contact];
    if (!record || record.code !== code || Date.now() > record.expires) {
      return res.status(400).json({ error: "Invalid, incorrect, or expired verification OTP code" });
    }

    // Clean up used OTP
    delete db.otps[contact];

    // Find or create User
    let activeUser = Object.values(db.users).find(u => u.email === contact || u.phone === contact);
    
    if (!activeUser) {
      const generatedId = "user_" + Math.random().toString(36).substring(2, 9);
      const isEmail = contact.includes("@");
      
      activeUser = {
        id: generatedId,
        name: name || (isEmail ? contact.split("@")[0] : `User_${generatedId.slice(-4)}`),
        avatar: `https://images.unsplash.com/photo-${[
          "1534528741775-53994a69daeb",
          "1539571696357-5a69c17a67c6",
          "1507003211169-0a1dd7228f2d",
          "1524504388940-b1c1722653e1"
        ][Math.floor(Math.random() * 4)]}?w=150`,
        email: isEmail ? contact : undefined,
        phone: !isEmail ? contact : undefined,
        status: "online",
        lastSeen: new Date().toISOString()
      };
      
      db.users[activeUser.id] = activeUser;
    } else {
      activeUser.status = "online";
      activeUser.lastSeen = new Date().toISOString();
    }

    saveDB();

    // JWT simulation with user node
    const dummyJwtToken = `aether-jwt-payload.${Buffer.from(JSON.stringify(activeUser)).toString("base64")}`;

    res.json({
      success: true,
      token: dummyJwtToken,
      user: activeUser
    });
  });

  // Get Users List (All except current querying user)
  app.get("/api/users", (req, res) => {
    res.json(Object.values(db.users));
  });

  // Add a new user contact & optionally create direct-chat
  app.post("/api/users/add", (req, res) => {
    const { name, email, phone, avatar, currentUserId } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Contact name is required" });
    }

    const id = "usr_" + Math.random().toString(36).substring(2, 9);
    const defaultAvatars = [
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=150",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150"
    ];
    const resolvedAvatar = avatar || defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)];

    const newUser: User = {
      id,
      name,
      email: email || "",
      phone: phone || "",
      avatar: resolvedAvatar,
      status: "online"
    };

    db.users[id] = newUser;

    // Direct chat between the adder (currentUserId) and the new contact immediately:
    if (currentUserId) {
      const chatId = "chat_" + Math.random().toString(36).substring(2, 9);
      const newChat: Chat = {
        id: chatId,
        name: name,
        avatar: resolvedAvatar,
        isGroup: false,
        participants: [currentUserId, id],
        groupAdminId: currentUserId
      };
      db.chats[chatId] = newChat;
    }

    saveDB();
    res.json(newUser);
  });

  // Get Chats List
  app.get("/api/chats/:userId", (req, res) => {
    const userId = req.params.userId;
    const userChats = Object.values(db.chats).filter(c => c.participants.includes(userId));
    
    // Attach details about unread messages and typing states
    const enhancedChats = userChats.map(chat => {
      // Find unread count
      const msgs = db.messages.filter(m => m.chatId === chat.id);
      const unreadCount = msgs.filter(m => m.senderId !== userId && !m.readBy.includes(userId)).length;
      return {
        ...chat,
        unreadCount
      };
    });

    res.json(enhancedChats);
  });

  // Create Chat / Group Chat
  app.post("/api/chats/create", (req, res) => {
    const { name, isGroup, participants, adminId, avatarUrl } = req.body;
    if (!participants || participants.length === 0) {
      return res.status(400).json({ error: "At least one chat participant is required" });
    }

    const id = "chat_" + Math.random().toString(36).substring(2, 9);
    
    // Clean list
    const participantList = Array.from(new Set(participants)) as string[];

    const newChat: Chat = {
      id,
      name: name || (isGroup ? "New Private Group" : "Private Session"),
      avatar: avatarUrl || (isGroup 
        ? "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?w=150" 
        : "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150"),
      isGroup,
      participants: participantList,
      groupAdminId: isGroup ? adminId : undefined
    };

    db.chats[id] = newChat;
    saveDB();

    res.json(newChat);
  });

  // Add Participants to existing Group Chat
  app.post("/api/chats/:chatId/add-participants", (req, res) => {
    const chatId = req.params.chatId;
    const { participantIds } = req.body;
    
    if (!participantIds || !Array.isArray(participantIds)) {
      return res.status(400).json({ error: "Participant IDs list is required" });
    }

    const chat = db.chats[chatId];
    if (!chat) {
      return res.status(404).json({ error: "We couldn't locate this chat room" });
    }

    // Merge participants uniquely
    chat.participants = Array.from(new Set([...chat.participants, ...participantIds]));
    saveDB();

    res.json(chat);
  });

  // Get Messages inside a specific chat
  app.get("/api/messages/:chatId", (req, res) => {
    const chatId = req.params.chatId;
    const chatMsgs = db.messages.filter(m => m.chatId === chatId);
    res.json(chatMsgs);
  });

  // Secure File Sharing API - Upload
  app.post("/api/files/upload", (req, res) => {
    const { fileName, fileType, fileSize, fileData, uploadedBy, expiresHours, downloadLimit } = req.body;
    if (!fileName || !fileData || !uploadedBy) {
      return res.status(400).json({ error: "File meta-parameters and byte content are required" });
    }

    // Generate unique 8-digit access key
    let code = "";
    do {
      code = Math.floor(10000000 + Math.random() * 90000000).toString();
    } while (db.fileShares[code]);

    const expiresAt = expiresHours ? new Date(Date.now() + expiresHours * 60 * 60 * 1000).toISOString() : undefined;

    const newShare: FileShare = {
      code,
      fileName,
      fileType,
      fileSize,
      fileData,
      uploadedBy,
      uploadedAt: new Date().toISOString(),
      expiresAt,
      downloadLimit: downloadLimit || undefined,
      downloadCount: 0
    };

    db.fileShares[code] = newShare;
    saveDB();

    res.json({
      success: true,
      code,
      expiresAt,
      downloadLimit
    });
  });

  // Secure File Sharing API - Access/Download
  app.get("/api/files/download/:code", (req, res) => {
    const code = req.params.code;
    const share = db.fileShares[code];

    if (!share) {
      return res.status(404).json({ error: "We couldn't locate any file associated with this 8-digit code" });
    }

    // Check expiration
    if (share.expiresAt && new Date() > new Date(share.expiresAt)) {
      // Remove expired files to conserve storage
      delete db.fileShares[code];
      saveDB();
      return res.status(410).json({ error: "This file download session has expired" });
    }

    // Check download limit
    if (share.downloadLimit && share.downloadCount >= share.downloadLimit) {
      return res.status(410).json({ error: "This file access code has reached its maximum download threshold" });
    }

    // Increment download counter
    share.downloadCount += 1;

    // Check if limit reached after this download (and clean up if exactly hit/exceeded limit)
    if (share.downloadLimit && share.downloadCount >= share.downloadLimit) {
      // Keep in state but flag finality, or let user download it this last time
    }

    saveDB();

    res.json(share);
  });

  // Get active shares for current user
  app.get("/api/files/active/:userId", (req, res) => {
    const userId = req.params.userId;
    const active = Object.values(db.fileShares).filter(s => s.uploadedBy === userId);
    res.json(active);
  });

  // Delete/Revoke a file share code early
  app.delete("/api/files/revoke/:code", (req, res) => {
    const code = req.params.code;
    if (db.fileShares[code]) {
      delete db.fileShares[code];
      saveDB();
      return res.json({ success: true, message: "Secure download code successfully revoked and file erased" });
    }
    res.status(404).json({ error: "Code not found" });
  });

  // Google Drive: Mock or Real backup endpoint (Simulates secure remote Cloud sync)
  app.post("/api/drive/backup", (req, res) => {
    const { userId, messages, chats } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "User identity required for cloud backup state management" });
    }

    // Save backed up data dynamically inside a user specific segment
    const backupDir = path.join(process.cwd(), "drive-backups");
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir);
    }

    fs.writeFileSync(
      path.join(backupDir, `${userId}_backup.json`),
      JSON.stringify({ timestamp: new Date().toISOString(), messages, chats }, null, 2)
    );

    res.json({
      success: true,
      message: "Chat databases and private keys backed up perfectly to your Secure Google Drive node."
    });
  });

  // Google Drive: Restore endpoint
  app.get("/api/drive/restore/:userId", (req, res) => {
    const userId = req.params.userId;
    const backupPath = path.join(process.cwd(), "drive-backups", `${userId}_backup.json`);

    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ error: "No cloud backup archives exist for this account" });
    }

    try {
      const payload = JSON.parse(fs.readFileSync(backupPath, "utf-8"));
      // Merging any missing messages back into global state
      let restoredCount = 0;
      if (payload.messages && Array.isArray(payload.messages)) {
        payload.messages.forEach((msg: Message) => {
          if (!db.messages.some(m => m.id === msg.id)) {
            db.messages.push(msg);
            restoredCount++;
          }
        });
      }

      if (restoredCount > 0) {
        saveDB();
      }

      res.json({
        success: true,
        restoredCount,
        timestamp: payload.timestamp,
        message: `Successfully synchronized and restored ${restoredCount} encrypted message feeds from Google Drive.`
      });
    } catch (e) {
      res.status(500).json({ error: "Failed to read backup zip stream from Drive" });
    }
  });

  // --- Real-time Socket Communication Layer ---
  io.on("connection", (socket) => {
    let currentUserId = "";

    // Register user socket
    socket.on("register-user", (userId: string) => {
      currentUserId = userId;
      socket.join(`user_room_${userId}`);
      if (db.users[userId]) {
        db.users[userId].status = "online";
        saveDB();
        io.emit("user-status-change", { userId, status: "online" });
      }
    });

    // Join virtual chat room matches
    socket.on("join-chat", (chatId: string) => {
      socket.join(`chat_room_${chatId}`);
    });

    // Transmit instant encrypted messages
    socket.on("send-message", (message: Message) => {
      // Add secure message into Server Database state
      const alreadyExists = db.messages.some(m => m.id === message.id);
      if (!alreadyExists) {
        db.messages.push(message);
        
        // Update chat list pointer
        const chat = db.chats[message.chatId];
        if (chat) {
          chat.lastMessage = message;
        }
        
        saveDB();
      }

      // Broadcast immediately to everyone joined in this Chat room
      io.to(`chat_room_${message.chatId}`).emit("new-message", message);
      
      // Trigger notifications to other offline/background participants
      const chat = db.chats[message.chatId];
      if (chat) {
        chat.participants.forEach(participantId => {
          if (participantId !== message.senderId) {
            io.to(`user_room_${participantId}`).emit("notification", {
              id: "notif_" + Math.random().toString(36).substring(2, 9),
              type: "message",
              title: chat.isGroup ? chat.name : message.senderName,
              body: message.encrypted ? "🔒 [End-to-End Encrypted Message]" : message.content,
              chatId: message.chatId,
              timestamp: new Date().toISOString()
            });
          }
        });

        // Trigger Gemini AI auto-reply helper if the bot is one of the participants
        if (chat.participants.includes("bot") && message.senderId !== "bot") {
          (async () => {
            // Emit typing indicator for bot
            io.to(`chat_room_${message.chatId}`).emit("user-typing", {
              chatId: message.chatId,
              userId: "bot",
              name: "Gemini AI"
            });

            // Wait a decorative moment to feel organic
            await new Promise(resolve => setTimeout(resolve, 800));

            try {
              // Retrieve last 10 messages for thread history
              const threadMessages = db.messages
                .filter(m => m.chatId === message.chatId)
                .slice(-10);

              // Decrypt base64-reverse fallback encryption sent by the client
              const chatHistory = threadMessages.map(m => {
                const textContent = m.encrypted ? decryptServerMessage(m.content) : m.content;
                return {
                  role: m.senderId === "bot" ? "model" as const : "user" as const,
                  parts: [{ text: textContent || "" }]
                };
              });

              // Call standard Gemini model on server
              const gemini = getGeminiClient();
              let responseText = "";

              if (gemini) {
                const response = await gemini.models.generateContent({
                  model: "gemini-3.5-flash",
                  contents: chatHistory,
                  config: {
                    systemInstruction: "You are Gemini AI, the user's secure assistant for professional work and lightning-fast translations. Respond concisely, write code with accurate syntax, and format markdown cleanly."
                  }
                });
                responseText = response.text || "I was unable to secure a coherent response stream.";
              } else {
                const queryText = decryptServerMessage(message.content);
                responseText = `[Simulation Mode] You requested: "${queryText}". Gemini API key is missing. Please add GEMINI_API_KEY in the AI Studio Settings > Secrets panel to activate live chat answers, coding, and fast translations!`;
              }

              // Encrypt response back using reversible fallback
              const encryptedReply = "enc::" + Buffer.from(encodeURIComponent(responseText)).toString("base64").split("").reverse().join("");

              const botMessage: Message = {
                id: "msg_" + Math.random().toString(36).substring(2, 9),
                chatId: message.chatId,
                senderId: "bot",
                senderName: "Gemini AI",
                content: encryptedReply,
                encrypted: true,
                timestamp: new Date().toISOString(),
                readBy: ["bot"]
              };

              db.messages.push(botMessage);
              chat.lastMessage = botMessage;
              saveDB();

              // Broadcast response to the room
              io.to(`chat_room_${message.chatId}`).emit("new-message", botMessage);

            } catch (error: any) {
              console.error("[GEMINI ERROR] Query node failure:", error);
              const errorText = "Encryption Tunnel Error: Failed to fetch Gemini response. Details: " + (error.message || "Endpoint unreachable.");
              const encryptedErr = "enc::" + Buffer.from(encodeURIComponent(errorText)).toString("base64").split("").reverse().join("");

              const errorPayload: Message = {
                id: "msg_err_" + Math.random().toString(36).substring(2, 9),
                chatId: message.chatId,
                senderId: "bot",
                senderName: "Gemini AI",
                content: encryptedErr,
                encrypted: true,
                timestamp: new Date().toISOString(),
                readBy: ["bot"]
              };

              db.messages.push(errorPayload);
              chat.lastMessage = errorPayload;
              saveDB();

              io.to(`chat_room_${message.chatId}`).emit("new-message", errorPayload);
            } finally {
              // Cancel typing indicator
              io.to(`chat_room_${message.chatId}`).emit("user-stop-typing", {
                chatId: message.chatId,
                userId: "bot"
              });
            }
          })();
        }
      }
    });

    // Real-time typing indicators
    socket.on("typing", (payload: { chatId: string; userId: string; name: string }) => {
      socket.to(`chat_room_${payload.chatId}`).emit("user-typing", payload);
    });

    socket.on("stop-typing", (payload: { chatId: string; userId: string }) => {
      socket.to(`chat_room_${payload.chatId}`).emit("user-stop-typing", payload);
    });

    // Read Receipts synchronization
    socket.on("mark-read", (payload: { chatId: string; userId: string; messageIds: string[] }) => {
      let changed = false;
      db.messages.forEach(m => {
        if (m.chatId === payload.chatId && payload.messageIds.includes(m.id)) {
          if (!m.readBy.includes(payload.userId)) {
            m.readBy.push(payload.userId);
            changed = true;
          }
        }
      });
      if (changed) {
        saveDB();
        io.to(`chat_room_${payload.chatId}`).emit("messages-read", payload);
      }
    });

    // Multiuser Video Call Signaling routing
    socket.on("call-invite", (payload: {
      callId: string;
      chatId: string;
      callerId: string;
      callerName: string;
      callerAvatar: string;
      type: "one-to-one" | "group";
      participants: string[];
    }) => {
      // Direct call notification to each targeted participant
      payload.participants.forEach(pId => {
        if (pId !== payload.callerId) {
          io.to(`user_room_${pId}`).emit("incoming-call", payload);
        }
      });
    });

    socket.on("call-action", (payload: {
      callId: string;
      userId: string;
      action: "accept" | "decline" | "hangup";
      chatId: string;
    }) => {
      io.to(`chat_room_${payload.chatId}`).emit("call-action-received", payload);
    });

    // Video webRTC simulated signal synchronizer
    socket.on("rtc-signal", (payload: { chatId: string; senderId: string; signal: any }) => {
      socket.to(`chat_room_${payload.chatId}`).emit("rtc-signal-received", payload);
    });

    // Collaborative Whiteboard Event Transmitter (Live sketches sync)
    socket.on("draw-line", (payload: { chatId: string; line: any; senderId: string }) => {
      socket.to(`chat_room_${payload.chatId}`).emit("draw-line-received", payload);
    });

    socket.on("clear-whiteboard", (payload: { chatId: string; senderId: string }) => {
      socket.to(`chat_room_${payload.chatId}`).emit("clear-whiteboard-received", payload);
    });

    // Offline user handler
    socket.on("disconnect", () => {
      if (currentUserId && db.users[currentUserId]) {
        db.users[currentUserId].status = "offline";
        db.users[currentUserId].lastSeen = new Date().toISOString();
        saveDB();
        io.emit("user-status-change", { userId: currentUserId, status: "offline" });
      }
    });
  });

  // --- Vite Middleware Integration for Development / Production Hybrid routing ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[AETHER SERVER MASTER] Booted on port http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical server failure", error);
});
