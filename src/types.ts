/**
 * Types for the Aether Chat & Collaboration Platform
 */

export interface User {
  id: string;
  name: string;
  avatar: string;
  email?: string;
  phone?: string;
  status: 'online' | 'offline';
  lastSeen?: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  content: string; // Encrypted or plain text
  encrypted: boolean;
  timestamp: string;
  mediaType?: 'image' | 'video' | 'file' | 'voice' | 'whiteboard' | 'file_code';
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: string;
  whiteboardData?: string; // Draw actions or final base64 image
  fileCode?: string; // 8-digit share code link
  readBy: string[]; // User IDs who read this message
}

export interface Chat {
  id: string;
  name: string;
  avatar: string;
  isGroup: boolean;
  participants: string[]; // User IDs
  lastMessage?: Message;
  unreadCount?: number;
  typingUsers?: string[]; // User IDs of people currently typing
  groupAdminId?: string;
}

export interface FileShare {
  code: string; // Unique 8-digit access code (e.g., 42385190)
  fileName: string;
  fileType: string;
  fileSize: string;
  fileData: string; // Base64 encoding of file content
  uploadedBy: string;
  uploadedAt: string;
  expiresAt?: string; // ISO string
  downloadLimit?: number;
  downloadCount: number;
}

export interface WhiteboardSession {
  id: string;
  name: string;
  lines: WhiteboardLine[];
  width: number;
  height: number;
}

export interface WhiteboardLine {
  points: number[]; // Flat array of [x, y, x, y, ...]
  color: string;
  size: number;
  tool: 'pen' | 'eraser';
}

export interface CallSession {
  id: string;
  chatId: string;
  type: 'one-to-one' | 'group';
  status: 'ringing' | 'active' | 'ended';
  callerId: string;
  participants: {
    userId: string;
    name: string;
    avatar: string;
    videoEnabled: boolean;
    audioEnabled: boolean;
    screenSharing: boolean;
  }[];
}

export interface AccessibilitySettings {
  darkMode: boolean;
  highContrast: boolean;
  fontScale: 'small' | 'medium' | 'large' | 'extra-large';
  reducedMotion: boolean;
  screenReaderCues: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  driveBackupEnabled: boolean;
  driveConnected: boolean;
}
