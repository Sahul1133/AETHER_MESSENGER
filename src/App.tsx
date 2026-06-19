import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Users, Phone, Video, Send, FileText, Image, Mic, Share2, 
  Settings, Key, Globe, Cloud, Sparkles, LogOut, ArrowLeft, ShieldCheck, 
  Plus, Search, HelpCircle, Eye, Sliders, Play, Volume2, HardDrive, Download, 
  Palette, Trash2, Menu, X, ChevronRight, Moon, Sun, Paperclip, MoreVertical, Check, CheckCheck, MapPin, Smile, UserPlus
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';

import Onboarding from './components/Onboarding';
import Whiteboard from './components/Whiteboard';
import VideoConference from './components/VideoConference';
import FileShareCabinet from './components/FileShareCabinet';
import AccessibilityControl from './components/AccessibilityControl';

import { User, Chat, Message, FileShare, AccessibilitySettings, CallSession } from './types';
import { encryptMessage, decryptMessage } from './utils/crypto';

export default function App() {
  // Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Active view tabs within Telegram content panels
  const [activeTab, setActiveTab] = useState<'chats' | 'locker' | 'sketch' | 'accessibility'>('chats');
  
  // App lists
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Socket
  const [socket, setSocket] = useState<Socket | null>(null);

  // Dynamic UI variables
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingParticipants, setTypingParticipants] = useState<string[]>([]);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [groupParticipants, setGroupParticipants] = useState<string[]>([]);
  const [showGroupCreation, setShowGroupCreation] = useState(false);
  
  // Custom contact & add-menu states
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showContactCreation, setShowContactCreation] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Group members details modal or pane state
  const [showGroupMembersModal, setShowGroupMembersModal] = useState(false);
  const [addingMembersList, setAddingMembersList] = useState<string[]>([]);
  
  // Backups
  const [drivePermissionGiven, setDrivePermissionGiven] = useState(false);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [driveStatusMsg, setDriveStatusMsg] = useState('');

  // Audio recording
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  // Calls
  const [activeCall, setActiveCall] = useState<CallSession | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    callId: string;
    chatId: string;
    callerId: string;
    callerName: string;
    callerAvatar: string;
    type: 'one-to-one' | 'group';
    participants: string[];
  } | null>(null);

  // Accessibility parameters state
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>({
    darkMode: true,
    highContrast: false,
    fontScale: 'medium',
    reducedMotion: false,
    screenReaderCues: true,
  });

  // Telegram Custom States
  const [isMobile, setIsMobile] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'all' | 'groups' | 'bot'>('all');
  const [telegramTheme, setTelegramTheme] = useState<'light' | 'dark'>('dark');
  const [selectedWallpaper, setSelectedWallpaper] = useState<string>('starry'); // starry, classic, emerald, charcoal
  const [showThemeSelector, setShowThemeSelector] = useState(false);

  // Target ref for scrolling chat detail
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  // Responsive break monitor
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Setup client socket registration on successful entry
  useEffect(() => {
    if (!currentUser) return;

    // Connect socket
    const newSocket = io({
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      newSocket.emit('register-user', currentUser.id);
    });

    setSocket(newSocket);

    // Initial system load calls
    fetchChats(currentUser.id);
    fetchUsersDirectory();

    return () => {
      newSocket.disconnect();
    };
  }, [currentUser]);

  // Load and decrypt messages list dynamically when active chat changes
  useEffect(() => {
    if (!selectedChatId || !currentUser) return;
    
    // Fetch from REST API
    fetch(`/api/messages/${selectedChatId}`)
      .then((res) => res.json())
      .then(async (data: Message[]) => {
        // Sequentially decrypt end-to-end secure messages
        const decryptedList = await Promise.all(
          data.map(async (msg) => {
            if (msg.encrypted) {
              const decryptedContent = await decryptMessage(msg.content, selectedChatId);
              return { ...msg, content: decryptedContent };
            }
            return msg;
          })
        );
        setMessages(decryptedList);
        
        // Mark read
        const unreadIds = decryptedList
          .filter((m) => m.senderId !== currentUser.id && !m.readBy.includes(currentUser.id))
          .map((m) => m.id);

        if (unreadIds.length > 0 && socket) {
          socket.emit('mark-read', {
            chatId: selectedChatId,
            userId: currentUser.id,
            messageIds: unreadIds
          });
        }
      });

    // Join virtual socket room for zero-lag relays
    if (socket) {
      socket.emit('join-chat', selectedChatId);
    }
  }, [selectedChatId, socket, currentUser]);

  // General Sockets event listener mapper
  useEffect(() => {
    if (!socket || !currentUser) return;

    const onNewMsg = async (msg: Message) => {
      if (msg.chatId === selectedChatId) {
        let textToShow = msg.content;
        if (msg.encrypted) {
          textToShow = await decryptMessage(msg.content, msg.chatId);
        }
        setMessages((prev) => [...prev, { ...msg, content: textToShow }]);

        // Emit read receipt back immediately
        if (msg.senderId !== currentUser.id) {
          socket.emit('mark-read', {
            chatId: msg.chatId,
            userId: currentUser.id,
            messageIds: [msg.id]
          });
        }
      }

      // Refresh chat summaries for correct unread badges
      fetchChats(currentUser.id);
    };

    const onUserStatusChange = (payload: { userId: string; status: 'online' | 'offline' }) => {
      setAllUsers((prev) =>
        prev.map((u) => (u.id === payload.userId ? { ...u, status: payload.status } : u))
      );
    };

    const onTyping = (payload: { chatId: string; name: string; userId: string }) => {
      if (payload.chatId === selectedChatId && payload.userId !== currentUser.id) {
        setTypingParticipants((prev) => Array.from(new Set([...prev, payload.name])));
      }
    };

    const onStopTyping = (payload: { chatId: string; userId: string }) => {
      if (payload.chatId === selectedChatId) {
        setTypingParticipants([]);
      }
    };

    const onCallInvite = (payload: any) => {
      // Ring incoming view
      setIncomingCall(payload);
    };

    const onCallAction = (payload: { callId: string; userId: string; action: 'accept' | 'decline' | 'hangup' }) => {
      if (payload.action === 'accept') {
        setActiveCall((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            status: 'active',
            participants: [
              ...prev.participants,
              {
                userId: payload.userId,
                name: 'Peer Node',
                avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
                videoEnabled: true,
                audioEnabled: true,
                screenSharing: false
              }
            ]
          };
        });
      } else if (payload.action === 'decline' || payload.action === 'hangup') {
        setActiveCall(null);
        setIncomingCall(null);
      }
    };

    socket.on('new-message', onNewMsg);
    socket.on('user-status-change', onUserStatusChange);
    socket.on('user-typing', onTyping);
    socket.on('user-stop-typing', onStopTyping);
    socket.on('incoming-call', onCallInvite);
    socket.on('call-action-received', onCallAction);

    return () => {
      socket.off('new-message', onNewMsg);
      socket.off('user-status-change', onUserStatusChange);
      socket.off('user-typing', onTyping);
      socket.off('user-stop-typing', onStopTyping);
      socket.off('incoming-call', onCallInvite);
      socket.off('call-action-received', onCallAction);
    };
  }, [socket, selectedChatId, currentUser]);

  // Keep bottom elements visible inside the active chat history
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: accessibility.reducedMotion ? 'auto' : 'smooth' });
  }, [messages]);

  // REST API: Load list of chats
  const fetchChats = async (userId: string) => {
    try {
      const res = await fetch(`/api/chats/${userId}`);
      if (res.ok) {
        const list = await res.json();
        setChats(list);
      }
    } catch (e) {
      console.warn('Network issue fetching chats list', e);
    }
  };

  const fetchUsersDirectory = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setAllUsers(data);
      }
    } catch (e) {
      console.warn('Network issue fetching directory', e);
    }
  };

  // Chat message submission matching AES end-to-end security directive
  const handleSendMessage = async (customMediaUrl?: string, customMediaType?: Message['mediaType'], metadata?: Partial<Message>) => {
    if (!selectedChatId || !currentUser) return;
    if (!messageInput.trim() && !customMediaUrl) return;

    const chosenText = messageInput.trim();
    setMessageInput('');
    sendTypingStatus(false);

    // Encrypt content inside user space using AES standard
    const isBot = activeChatObject?.participants.includes('bot') || selectedChatId.includes('bot') || selectedChatId === 'welcome-chat' || selectedChatId === 'bot';
    const cipherText = await encryptMessage(chosenText || `Sharing: ${customMediaType || 'File'}`, selectedChatId, isBot);

    const msgPayload: Message = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      chatId: selectedChatId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      content: cipherText,
      encrypted: true,
      timestamp: new Date().toISOString(),
      readBy: [currentUser.id],
      mediaType: customMediaType || undefined,
      mediaUrl: customMediaUrl || undefined,
      ...metadata
    };

    if (socket) {
      socket.emit('send-message', msgPayload);
    }

    // Echo directly into client local screen to prevent timing delays
    setMessages((prev) => [...prev, { ...msgPayload, content: chosenText || msgPayload.content }]);
  };

  // Google Drive: Backup database log execution
  const executeDriveBackup = async () => {
    if (!currentUser) return;
    if (!drivePermissionGiven) {
      setDriveStatusMsg('Authorize the Google Drive storage permissions in the backup menu.');
      return;
    }

    setDriveSyncing(true);
    setDriveStatusMsg('Locking conversation log packets securely...');

    try {
      const res = await fetch('/api/drive/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          messages,
          chats
        })
      });

      if (res.ok) {
        setDriveStatusMsg('Database backups synchronized to Google Drive perfectly at ' + new Date().toLocaleTimeString());
      } else {
        throw new Error('Sync endpoint refused package stream');
      }
    } catch (e) {
      setDriveStatusMsg('Backup failed: Verify drive access connection.');
    } finally {
      setDriveSyncing(false);
    }
  };

  // Google Drive: Restore logs execution
  const executeDriveRestore = async () => {
    if (!currentUser) return;

    setDriveSyncing(true);
    setDriveStatusMsg('Restoring message histories from Google Drive...');

    try {
      const res = await fetch(`/api/drive/restore/${currentUser.id}`);
      const data = await res.json();

      if (res.ok) {
        setDriveStatusMsg(`Restored successfully. Synced ${data.restoredCount} new messages.`);
        // Reload chats
        fetchChats(currentUser.id);
        if (selectedChatId) {
          const resMsgs = await fetch(`/api/messages/${selectedChatId}`);
          const msgsData = await resMsgs.json();
          setMessages(msgsData);
        }
      } else {
        throw new Error(data.error || 'Server rejected archive');
      }
    } catch (e: any) {
      setDriveStatusMsg(e.message || 'No direct storage archives found inside Google Drive.');
    } finally {
      setDriveSyncing(false);
    }
  };

  // Share Code Link directly inside chat
  const handleShareCodeInChat = (code: string, fileName: string) => {
    if (!selectedChatId) {
      alert('Open a chat first to send the locker redeem pin!');
      return;
    }
    setMessageInput(`I hosted a secure transfer. Redeem PIN *${code}* in file share cabinet: ${fileName}`);
    setActiveTab('chats');
  };

  // Share sketch image automatically as conversation payload
  const handleShareWhiteboardInChat = (base64Image: string) => {
    handleSendMessage(base64Image, 'whiteboard', {
      content: '🎨 Custom Whiteboard Sketch shared live.'
    });
    setActiveTab('chats');
  };

  // Initiate call invitations
  const triggerPrivateCall = (type: 'one-to-one' | 'group') => {
    if (!selectedChatId || !currentUser) return;

    const callId = 'call_' + Math.random().toString(36).substring(2, 9);
    const targetChat = chats.find((c) => c.id === selectedChatId);
    if (!targetChat) return;

    const callPayload: CallSession = {
      id: callId,
      chatId: selectedChatId,
      type,
      status: 'ringing',
      callerId: currentUser.id,
      participants: [
        {
          userId: currentUser.id,
          name: currentUser.name,
          avatar: currentUser.avatar,
          videoEnabled: true,
          audioEnabled: true,
          screenSharing: false
        }
      ]
    };

    setActiveCall(callPayload);

    // Propagate call indicator socket to all room buddies
    if (socket) {
      socket.emit('call-invite', {
        callId,
        chatId: selectedChatId,
        callerId: currentUser.id,
        callerName: currentUser.name,
        callerAvatar: currentUser.avatar,
        type,
        participants: targetChat.participants
      });
    }
  };

  // Accept incoming conferencing calls
  const handleAcceptCall = () => {
    if (!incomingCall || !currentUser) return;

    const callObj: CallSession = {
      id: incomingCall.callId,
      chatId: incomingCall.chatId,
      type: incomingCall.type,
      status: 'active',
      callerId: incomingCall.callerId,
      participants: [
        {
          userId: currentUser.id,
          name: currentUser.name,
          avatar: currentUser.avatar,
          videoEnabled: true,
          audioEnabled: true,
          screenSharing: false
        }
      ]
    };

    setActiveCall(callObj);
    setSelectedChatId(incomingCall.chatId);
    setIncomingCall(null);

    if (socket) {
      socket.emit('call-action', {
        callId: incomingCall.callId,
        userId: currentUser.id,
        action: 'accept',
        chatId: incomingCall.chatId
      });
    }
  };

  // Reject incoming conferencing calls
  const handleDeclineCall = () => {
    if (!incomingCall) return;

    if (socket) {
      socket.emit('call-action', {
        callId: incomingCall.callId,
        userId: currentUser.id,
        action: 'decline',
        chatId: incomingCall.chatId
      });
    }
    setIncomingCall(null);
  };

  const handleHangup = () => {
    if (activeCall && socket) {
      socket.emit('call-action', {
        callId: activeCall.id,
        userId: currentUser!.id,
        action: 'hangup',
        chatId: activeCall.chatId
      });
    }
    setActiveCall(null);
  };

  // Typing updates dispatcher with smart debounce
  const sendTypingStatus = (typing: boolean) => {
    if (!socket || !selectedChatId || !currentUser) return;
    if (typing === isTyping) return;

    setIsTyping(typing);
    if (typing) {
      socket.emit('typing', {
        chatId: selectedChatId,
        userId: currentUser.id,
        name: currentUser.name
      });
    } else {
      socket.emit('stop-typing', {
        chatId: selectedChatId,
        userId: currentUser.id
      });
    }
  };

  // Handle custom contact creation
  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !currentUser) return;

    try {
      const res = await fetch('/api/users/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newContactName.trim(),
          email: newContactEmail.trim(),
          phone: newContactPhone.trim(),
          currentUserId: currentUser.id
        })
      });

      if (res.ok) {
        const addedUser = await res.json();
        // Update local state is immediate
        setAllUsers((prev) => [...prev, addedUser]);

        // Refetch chats to capture the auto-created chat node
        const chatsRes = await fetch(`/api/chats/${currentUser.id}`);
        if (chatsRes.ok) {
          const chatsData = await chatsRes.json();
          setChats(chatsData);

          // Find and select the newly created direct chat
          const newlyCreatedChat = chatsData.find(
            (c: Chat) => !c.isGroup && c.participants.includes(addedUser.id)
          );
          if (newlyCreatedChat) {
            setSelectedChatId(newlyCreatedChat.id);
            setActiveTab('chats');
          }
        }

        // Reset the input fields
        setNewContactName('');
        setNewContactEmail('');
        setNewContactPhone('');
        setShowContactCreation(false);
      }
    } catch (e) {
      console.warn('Error attaching standard P2P contact node', e);
    }
  };

  // Handle group creation REST API
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupNameInput.trim() || groupParticipants.length === 0 || !currentUser) return;

    try {
      const res = await fetch('/api/chats/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: groupNameInput.trim(),
          isGroup: true,
          participants: [...groupParticipants, currentUser.id],
          adminId: currentUser.id
        })
      });

      if (res.ok) {
        const newGroup = await res.json();
        setChats((prev) => [newGroup, ...prev]);
        setSelectedChatId(newGroup.id);
        setShowGroupCreation(false);
        setGroupNameInput('');
        setGroupParticipants([]);
      }
    } catch (e) {
      console.warn('Error constructing secure chat room target', e);
    }
  };

  // Submit new members to group chat room
  const handleAddParticipantsToGroup = async (participantIds: string[]) => {
    if (!selectedChatId || participantIds.length === 0) return;

    try {
      const res = await fetch(`/api/chats/${selectedChatId}/add-participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participantIds })
      });

      if (res.ok) {
        const updatedChat = await res.json();
        // Update local chats list
        setChats((prev) =>
          prev.map((c) => (c.id === selectedChatId ? { ...c, participants: updatedChat.participants } : c))
        );
        setAddingMembersList([]);
        
        // Notify with an encrypted system message
        const additionsNames = allUsers
          .filter((u) => participantIds.includes(u.id))
          .map((u) => u.name)
          .join(', ');
        
        const systemMessageText = `System Node: Added ${additionsNames} to the communication group.`;
        const isBot = activeChatObject?.participants.includes('bot') || selectedChatId.includes('bot') || selectedChatId === 'welcome-chat' || selectedChatId === 'bot';
        const cipherText = await encryptMessage(systemMessageText, selectedChatId, isBot);

        if (currentUser) {
          const msgPayload: Message = {
            id: 'msg_' + Math.random().toString(36).substring(2, 9),
            chatId: selectedChatId,
            senderId: currentUser.id,
            senderName: currentUser.name,
            content: cipherText,
            encrypted: true,
            timestamp: new Date().toISOString(),
            readBy: [currentUser.id]
          };

          if (socket) {
            socket.emit('send-message', msgPayload);
          }
          setMessages((prev) => [...prev, { ...msgPayload, content: systemMessageText }]);
        }
      }
    } catch (e) {
      console.error('Failed to append participants to group chat room', e);
    }
  };

  // Triggering simulated instant photo uploader mock-up
  const simulatePhotoAttachment = () => {
    const imagesArray = [
      'https://images.unsplash.com/photo-1518173946687-a4c8a383392e?w=600',
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600',
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600'
    ];
    const randomImage = imagesArray[Math.floor(Math.random() * imagesArray.length)];
    handleSendMessage(randomImage, 'image');
  };

  // Triggering simulated voice message recorder
  const invokeSimulatedVoiceNode = () => {
    if (isRecordingAudio) {
      setIsRecordingAudio(false);
      handleSendMessage('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 'voice');
    } else {
      setIsRecordingAudio(true);
      setTimeout(() => {
        setIsRecordingAudio(false);
        handleSendMessage('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 'voice');
      }, 3500);
    }
  };

  // Helper resolvers
  const resolveTargetUserName = (chat: Chat) => {
    if (chat.isGroup) return chat.name;
    const partnerId = chat.participants.find((p) => p !== currentUser?.id);
    const peerUser = allUsers.find((u) => u.id === partnerId);
    return peerUser ? peerUser.name : 'Secured Node';
  };

  const resolveTargetUserAvatar = (chat: Chat) => {
    if (chat.isGroup) return chat.avatar;
    const partnerId = chat.participants.find((p) => p !== currentUser?.id);
    const peerUser = allUsers.find((u) => u.id === partnerId);
    return peerUser ? peerUser.avatar : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
  };

  const resolveTargetUserOnline = (chat: Chat) => {
    if (chat.isGroup) return false;
    const partnerId = chat.participants.find((p) => p !== currentUser?.id);
    const peerUser = allUsers.find((u) => u.id === partnerId);
    return peerUser?.status === 'online';
  };

  // Quick initiate direct chat connection from directory selection
  const initiatePrivateChatWithColleague = async (colleagueId: string) => {
    if (!currentUser) return;
    
    // Check if one-to-one already exists
    const existing = chats.find((c) => !c.isGroup && c.participants.includes(colleagueId));
    if (existing) {
      setSelectedChatId(existing.id);
      setActiveTab('chats');
      return;
    }

    try {
      const res = await fetch('/api/chats/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isGroup: false,
          participants: [currentUser.id, colleagueId],
        })
      });

      if (res.ok) {
        const data = await res.json();
        setChats((prev) => [data, ...prev]);
        setSelectedChatId(data.id);
        setActiveTab('chats');
      }
    } catch (e) {
      console.error('Failed to create instant private conversation stream', e);
    }
  };

  // Exit current session logic
  const handleTerminateSession = () => {
    if (socket) {
      socket.disconnect();
    }
    setCurrentUser(null);
    setToken(null);
    setSelectedChatId(null);
    setChats([]);
    setMessages([]);
  };

  // If not logged, trigger onboarding landing with about descriptive panel
  if (!currentUser) {
    return (
      <Onboarding 
        onLoginSuccess={(user, tok) => {
          setCurrentUser(user);
          setToken(tok);
        }} 
        idPrefix="aether" 
      />
    );
  }

  // Active chat context properties
  const activeChatObject = chats.find((c) => c.id === selectedChatId);

  // Filters according to sidebar folders mimicking Telegram Folders
  const filteredChats = chats.filter((chat) => {
    const isMatchingSearch = resolveTargetUserName(chat).toLowerCase().includes(searchQuery.toLowerCase());
    if (!isMatchingSearch) return false;

    if (sidebarTab === 'groups') {
      return chat.isGroup;
    }
    if (sidebarTab === 'bot') {
      return !chat.isGroup && chat.participants.includes('bot');
    }
    return true; // 'all'
  });

  // Wallpaper backgrounds mappings
  const WALLPAPERS: Record<string, string> = {
    starry: 'bg-[#0f172a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-900/30 via-slate-950 to-slate-950',
    classic: 'bg-[#d6e5f0] bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-[#eef4f8] to-[#c7daf0]',
    emerald: 'bg-[#000e08] bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-emerald-950/20 via-neutral-950 to-neutral-950',
    charcoal: 'bg-[#18181b]',
  };

  return (
    <div className={`h-screen flex flex-col overflow-hidden font-sans select-none ${
      telegramTheme === 'dark' ? 'bg-[#0e1621] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'
    } ${
      accessibility.fontScale === 'small' ? 'text-xs' : 
      accessibility.fontScale === 'large' ? 'text-lg' : 
      accessibility.fontScale === 'extra-large' ? 'text-xl' : 'text-sm'
    } ${
      accessibility.highContrast ? 'border-4 border-amber-500' : ''
    }`}>
      
      {/* Universal P2P Ringing Overlay */}
      {incomingCall && (
        <div className="fixed inset-0 bg-[#0e1621]/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#17212b] border border-[#2f3e4e] p-6 rounded-2xl text-center space-y-4 shadow-2xl">
            <div className="relative inline-block">
              <img src={incomingCall.callerAvatar} alt="Caller" className="w-20 h-20 rounded-full border-4 border-[#2481cc] mx-auto object-cover" />
              <span className="absolute bottom-0 right-1 bg-emerald-500 rounded-full p-2 border-2 border-[#17212b] animate-bounce">
                <Video className="w-4 h-4 text-white" />
              </span>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#2481cc] font-bold">Incoming Audio/Video Link...</p>
              <h3 className="text-lg font-extrabold text-white mt-1">{incomingCall.callerName}</h3>
              <p className="text-xs text-slate-400 mt-1">Starting a high-security visual peer session</p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={handleDeclineCall}
                className="flex-1 py-2.5 bg-red-950/40 hover:bg-red-900/30 text-red-400 font-bold border border-red-500/20 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Decline
              </button>
              <button
                onClick={handleAcceptCall}
                className="flex-1 py-2.5 bg-[#2481cc] hover:bg-[#2076ba] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Phone className="w-4 h-4 animate-shake" />
                Accept Call
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Members detail and Contact Addition overlay modal */}
      {showGroupMembersModal && activeChatObject && (
        <div id="group-members-modal-overlay" className="fixed inset-0 bg-[#0e1621]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div id="group-members-modal-wrapper" className="w-full max-w-md bg-[#17212b] border border-[#2f3e4e] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            
            {/* Modal Header */}
            <div id="group-members-modal-header" className="p-4 bg-[#2481cc] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-sky-100" />
                <div>
                  <h3 className="text-sm font-black truncate max-w-[200px]">
                    {activeChatObject.isGroup ? activeChatObject.name : 'Participant Node Info'}
                  </h3>
                  <p className="text-[10px] text-sky-100 font-mono">
                    {activeChatObject.isGroup 
                      ? `${activeChatObject.participants.length} Active Members` 
                      : 'End-to-End Handshake'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowGroupMembersModal(false);
                  setAddingMembersList([]);
                }}
                className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 overflow-y-auto space-y-4 flex-1 min-h-0 bg-[#17212b]">
              
              {/* Profile Card detail */}
              <div id="group-members-info-card" className="flex items-center gap-3.5 bg-[#101921] p-3 rounded-xl border border-[#24303f]">
                <img 
                  src={resolveTargetUserAvatar(activeChatObject)} 
                  alt="Avatar" 
                  className="w-14 h-14 rounded-full object-cover border-2 border-white/5"
                />
                <div className="min-w-0">
                  <h4 className="text-white font-bold text-xs">{resolveTargetUserName(activeChatObject)}</h4>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">
                    {activeChatObject.isGroup ? 'Secure Telegram Group' : 'Peer-to-Peer Tunnel'}
                  </p>
                </div>
              </div>

              {/* Members listing */}
              <div className="space-y-2">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider pl-1.5">
                  Current Session Members
                </p>
                <div id="group-members-list-container" className="space-y-1.5">
                  {allUsers
                    .filter((u) => activeChatObject.participants.includes(u.id))
                    .map((user) => {
                      const isMe = user.id === currentUser?.id;
                      const isAdmin = activeChatObject.isGroup && activeChatObject.groupAdminId === user.id;
                      return (
                        <div key={user.id} className="flex items-center justify-between p-2 rounded-xl bg-[#101921]/60 border border-[#24303f]/50">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover border border-white/5" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate leading-tight">
                                {user.name} {isMe && <span className="text-[10px] text-sky-400 font-normal">(You)</span>}
                              </p>
                              <p className={`text-[9.5px] font-semibold mt-0.5 ${user.status === 'online' ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`}>
                                {user.status === 'online' ? '● online' : 'offline'}
                              </p>
                            </div>
                          </div>
                          {isAdmin && (
                            <span className="text-[8px] bg-sky-950 text-sky-350 border border-sky-800 font-black px-2 py-0.5 rounded uppercase tracking-wider">
                              Admin
                            </span>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Add Contacts option (Only if current chat is a Group Chat) */}
              {activeChatObject.isGroup ? (
                <div className="space-y-2 pt-2 border-t border-[#24303f]">
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[10.5px] text-sky-400 font-bold uppercase tracking-wider">
                      Add contacts to Group
                    </p>
                    <span className="text-[9px] text-slate-500 font-mono">
                      {allUsers.filter((u) => u.id !== currentUser?.id && u.id !== 'bot' && !activeChatObject.participants.includes(u.id)).length} available
                    </span>
                  </div>

                  {/* Users directories that are NOT yet in the group */}
                  {allUsers.filter((u) => u.id !== currentUser?.id && u.id !== 'bot' && !activeChatObject.participants.includes(u.id)).length > 0 ? (
                    <div className="space-y-1 max-h-[160px] overflow-y-auto p-1.5 bg-[#101921]/50 border border-[#24303f] rounded-xl">
                      {allUsers
                        .filter((u) => u.id !== currentUser?.id && u.id !== 'bot' && !activeChatObject.participants.includes(u.id))
                        .map((user) => {
                          const isSelected = addingMembersList.includes(user.id);
                          return (
                            <div 
                              key={user.id} 
                              onClick={() => {
                                if (isSelected) {
                                  setAddingMembersList((prev) => prev.filter((id) => id !== user.id));
                                } else {
                                  setAddingMembersList((prev) => [...prev, user.id]);
                                }
                              }}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                                isSelected ? 'bg-[#2481cc]/20 border border-[#2481cc]/30' : 'hover:bg-white/5 border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white truncate leading-tight">{user.name}</p>
                                  <span className={`text-[9px] ${user.status === 'online' ? 'text-emerald-400' : 'text-slate-500'}`}>
                                    {user.status === 'online' ? 'online' : 'offline'}
                                  </span>
                                </div>
                              </div>
                              <div className={`w-4.5 h-4.5 rounded flex items-center justify-center border transition-all ${
                                isSelected ? 'bg-[#2481cc] border-transparent text-white' : 'border-slate-500 bg-transparent'
                              }`}>
                                {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500 text-center py-4 bg-[#101921]/20 rounded-xl border border-dashed border-[#24303f]">
                      All database contacts are already members of this secure node group.
                    </p>
                  )}

                  {/* Submission Action button */}
                  {addingMembersList.length > 0 && (
                    <button
                      id="group-members-submit-button"
                      type="button"
                      onClick={() => handleAddParticipantsToGroup(addingMembersList)}
                      className="w-full mt-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 transition-colors text-white text-xs font-black rounded-xl uppercase flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/20"
                    >
                      <Plus className="w-4 h-4" />
                      Add Selected {addingMembersList.length} Contact{addingMembersList.length > 1 ? 's' : ''}
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-[#101921]/40 border border-[#24303f]/50 rounded-xl space-y-1.5 text-center">
                  <Key className="w-4 h-4 text-emerald-400 mx-auto" />
                  <p className="text-[10.5px] font-bold text-white">Single-target Handshake</p>
                  <p className="text-[9px] text-slate-400 leading-normal">
                    This is a secure private chat. To group with multiple buddies, use the folder action button (+) in the left sidebar to erect a communications bridge group.
                  </p>
                </div>
              )}

            </div>

            {/* Modal Bottom Close */}
            <div className="p-3 border-t border-[#24303f] bg-[#101921] flex justify-end shrink-0">
              <button
                id="group-members-close-button"
                onClick={() => {
                  setShowGroupMembersModal(false);
                  setAddingMembersList([]);
                }}
                className="px-4 py-2 bg-[#202b36] hover:bg-[#2f3e4e] text-xs font-bold text-slate-300 border border-[#2f3e4e] rounded-xl transition-colors cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Telegram layout body */}
      <div className="flex-1 flex relative overflow-hidden h-full">

        {/* Dynamic sliding side menu drawer */}
        {leftDrawerOpen && (
          <>
            <div 
              className="absolute inset-0 bg-black/60 z-30 transition-opacity" 
              onClick={() => setLeftDrawerOpen(false)}
            />
            <div className="absolute top-0 left-0 bottom-0 w-[290px] md:w-[320px] bg-[#17212b] text-white z-40 shadow-2xl flex flex-col justify-between border-r border-[#24303f]">
              <div>
                {/* Drawer Profile Header Section */}
                <div className="p-5 bg-[#2481cc] relative overflow-hidden flex flex-col justify-end h-[155px]">
                  {/* Subtle profile details */}
                  <div className="flex items-start justify-between">
                    <img 
                      src={currentUser.avatar} 
                      alt="My Profile" 
                      className="w-14 h-14 rounded-full border-2 border-white object-cover shadow-md"
                    />
                    <button 
                      onClick={() => setLeftDrawerOpen(false)}
                      className="p-1 hover:bg-white/15 rounded-full transition-colors"
                    >
                      <X className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  <div className="mt-3">
                    <h4 className="font-extrabold text-sm leading-tight">{currentUser.name}</h4>
                    <p className="text-[10px] text-sky-100 font-mono mt-0.5">{currentUser.email || currentUser.phone || 'Online'}</p>
                  </div>
                </div>

                {/* Drawer navigation rows mimicking Telegram Menu Options */}
                <div className="p-2.5 space-y-1">
                  
                  <button
                    onClick={() => {
                      setActiveTab('chats');
                      setLeftDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'chats' ? 'bg-[#2481cc] text-white' : 'hover:bg-[#202b36] text-slate-300'
                    }`}
                  >
                    <MessageSquare className="w-4.5 h-4.5" />
                    Messages & Roster
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('sketch');
                      setLeftDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'sketch' ? 'bg-[#2481cc] text-white' : 'hover:bg-[#202b36] text-slate-300'
                    }`}
                  >
                    <Palette className="w-4.5 h-4.5" />
                    Whiteboard Sketchpad
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('locker');
                      setLeftDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'locker' ? 'bg-[#2481cc] text-white' : 'hover:bg-[#202b36] text-slate-300'
                    }`}
                  >
                    <FileText className="w-4.5 h-4.5" />
                    Secure Locker cabinet
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('accessibility');
                      setLeftDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'accessibility' ? 'bg-[#2481cc] text-white' : 'hover:bg-[#202b36] text-slate-300'
                    }`}
                  >
                    <Sliders className="w-4.5 h-4.5" />
                    System Accessibility
                  </button>

                  <div className="h-px bg-[#24303f] my-2" />

                  {/* Quick toggle Dark mode inside drawer */}
                  <button
                    onClick={() => {
                      setTelegramTheme(telegramTheme === 'light' ? 'dark' : 'light');
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#202b36] transition-all"
                  >
                    <div className="flex items-center gap-3.5">
                      {telegramTheme === 'dark' ? <Sun className="w-4.5 h-4.5 text-amber-400" /> : <Moon className="w-4.5 h-4.5 text-indigo-400" />}
                      <span>Dark Theme Modes</span>
                    </div>
                    <span className="text-[10px] bg-[#24303f] text-slate-400 py-0.5 px-2 rounded-full uppercase font-mono">
                      {telegramTheme}
                    </span>
                  </button>

                  {/* Setup custom wallpaper directly */}
                  <button
                    onClick={() => {
                      setShowThemeSelector(!showThemeSelector);
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#202b36] transition-all"
                  >
                    <div className="flex items-center gap-3.5">
                      <Image className="w-4.5 h-4.5 text-cyan-400" />
                      <span>Chat Custom Wallpaper</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono capitalize">
                      {selectedWallpaper}
                    </span>
                  </button>

                  {showThemeSelector && (
                    <div className="px-4 py-2 grid grid-cols-4 gap-1.5 bg-[#0e1621] rounded-xl my-1 border border-white/5">
                      {Object.keys(WALLPAPERS).map((wpName) => (
                        <button
                          key={wpName}
                          onClick={() => setSelectedWallpaper(wpName)}
                          className={`py-1 text-[9px] uppercase font-bold rounded ${
                            selectedWallpaper === wpName ? 'bg-[#2481cc] text-white' : 'bg-[#182533] text-slate-405'
                          }`}
                        >
                          {wpName}
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              </div>

              {/* Drawer bottom logout trigger */}
              <div className="p-4 border-t border-[#24303f] bg-[#0e1621]">
                <button
                  type="button"
                  onClick={handleTerminateSession}
                  className="w-full py-2 px-3 bg-red-950/40 hover:bg-red-900/30 text-red-400 font-extrabold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 border border-red-500/20 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Terminate Session
                </button>
              </div>
            </div>
          </>
        )}

        {/* ----------------- LEFT SIDEBAR PANEL (Always active on desktop, responsive on mobile) ----------------- */}
        <aside className={`${
          isMobile && selectedChatId ? 'hidden' : 'w-full md:w-[350px] lg:w-[380px]'
        } border-r shrink-0 flex flex-col justify-between h-full bg-[#17212b] border-[#24303f] z-10 transition-colors`}>
          
          <div className="flex flex-col min-h-0 flex-grow">
            {/* Sidebar header containing hamburger and search */}
            <div className="p-3 bg-[#17212b] space-y-2.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLeftDrawerOpen(true)}
                  className="p-2 hover:bg-[#202b36] rounded-xl transition-colors text-slate-300 hover:text-white"
                  title="Telegram action drawers"
                >
                  <Menu className="w-5 h-5" />
                </button>
                
                {/* Compact elegant search */}
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 pointer-events-none">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    className="w-full bg-[#202b36] border border-[#2f3e4e] focus:border-[#2481cc] pl-9 pr-3 py-2 text-xs rounded-xl text-white placeholder-slate-500 focus:outline-none transition-colors"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {/* Plus button with customizable contact and group dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAddMenu((prev) => !prev)}
                    className="p-2 bg-[#202b36] hover:bg-[#2481cc] rounded-xl text-sky-400 hover:text-white border border-[#2f3e4e] transition-all flex items-center justify-center relative cursor-pointer"
                    title="Add Contact or Created Group"
                  >
                    <Plus className={`w-4 h-4 transform transition-transform ${showAddMenu ? 'rotate-45' : ''}`} />
                  </button>

                  {showAddMenu && (
                    <>
                      {/* Overlay to close menu on click outside */}
                      <div className="fixed inset-0 z-40" onClick={() => setShowAddMenu(false)} />
                      
                      {/* Floating dropdown */}
                      <div className="absolute right-0 mt-2 w-48 bg-[#182533] border border-[#2f3e4e] rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                        <button
                          type="button"
                          onClick={() => {
                            setShowContactCreation(true);
                            setShowGroupCreation(false);
                            setShowAddMenu(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-[#202b36] text-slate-200 hover:text-white flex items-center gap-2 transition-all cursor-pointer border-b border-[#24303f]"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="font-semibold">New Contact</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowGroupCreation(true);
                            setShowContactCreation(false);
                            setShowAddMenu(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-[#202b36] text-slate-200 hover:text-white flex items-center gap-2 transition-all cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-sky-400" />
                          <span className="font-semibold">New Group</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Classic folder selectors mimicking Telegram folders menu */}
              <div className="flex border-b border-[#24303f] text-xs font-bold">
                <button
                  onClick={() => setSidebarTab('all')}
                  className={`flex-1 pb-2 text-center border-b-2 transition-all ${
                    sidebarTab === 'all' 
                      ? 'border-[#2481cc] text-[#2481cc]' 
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  All Chats
                </button>

                <button
                  onClick={() => setSidebarTab('groups')}
                  className={`flex-1 pb-2 text-center border-b-2 transition-all ${
                    sidebarTab === 'groups' 
                      ? 'border-[#2481cc] text-[#2481cc]' 
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Groups
                </button>

                <button
                  onClick={() => setSidebarTab('bot')}
                  className={`flex-1 pb-2 text-center border-b-2 transition-all ${
                    sidebarTab === 'bot' 
                      ? 'border-[#2481cc] text-[#2481cc]' 
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  AI Assistant
                </button>
              </div>
            </div>

            {/* Dynamic content rendering group setup or listing of contacts */}
            <div className="flex-1 overflow-y-auto px-2 py-1 min-h-0">
              
              {showContactCreation && (
                <form onSubmit={handleCreateContact} className="bg-[#101921] p-3.5 rounded-2xl border border-emerald-500/20 mb-3 space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5 text-emerald-400">
                      <UserPlus className="w-4 h-4" />
                      <p className="text-[10px] uppercase font-extrabold tracking-wider">New Contact</p>
                    </div>
                    <button type="button" onClick={() => setShowContactCreation(false)}>
                      <X className="w-4 h-4 text-slate-400 hover:text-white transition-colors" />
                    </button>
                  </div>
                  
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Enter Full Name..."
                      className="w-full bg-[#1c2a38] border border-[#2f3e4e] text-xs px-2.5 py-2 rounded-xl text-white font-semibold focus:outline-none focus:border-emerald-500 transition-colors"
                      value={newContactName}
                      onChange={(e) => setNewContactName(e.target.value)}
                      required
                    />
                    <input
                      type="email"
                      placeholder="Email Address (Optional)..."
                      className="w-full bg-[#1c2a38] border border-[#2f3e4e] text-xs px-2.5 py-2 rounded-xl text-white font-semibold focus:outline-none focus:border-emerald-500 transition-colors"
                      value={newContactEmail}
                      onChange={(e) => setNewContactEmail(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Phone Number (Optional)..."
                      className="w-full bg-[#1c2a38] border border-[#2f3e4e] text-xs px-2.5 py-2 rounded-xl text-white font-semibold focus:outline-none focus:border-emerald-500 transition-colors"
                      value={newContactPhone}
                      onChange={(e) => setNewContactPhone(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-1.5 text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-lg uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Add to Chats
                  </button>
                </form>
              )}

              {showGroupCreation && (
                <form onSubmit={handleCreateGroup} className="bg-[#101921] p-3 rounded-2xl border border-[#24303f] mb-3 space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="text-[10px] uppercase font-extrabold text-[#2481cc] tracking-wider">New Encrypted Group</p>
                    <button type="button" onClick={() => setShowGroupCreation(false)}>
                      <X className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                  
                  <input
                    type="text"
                    placeholder="Enter Group Title..."
                    className="w-full bg-[#1c2a38] border border-[#2f3e4e] text-xs px-2.5 py-2 rounded-xl text-white font-semibold focus:outline-none focus:border-[#2481cc]"
                    value={groupNameInput}
                    onChange={(e) => setGroupNameInput(e.target.value)}
                    required
                  />

                  <div className="space-y-1.5">
                    <p className="text-[9px] text-slate-500 uppercase font-black">Choose Core Contacts:</p>
                    <div className="max-h-24 overflow-y-auto space-y-1 bg-[#15202b] p-2 rounded-xl">
                      {allUsers
                        .filter((u) => u.id !== currentUser.id)
                        .map((u) => (
                          <label key={u.id} className="flex items-center gap-2 text-[10px] text-slate-200 cursor-pointer p-1 hover:bg-white/5 rounded">
                            <input
                              type="checkbox"
                              checked={groupParticipants.includes(u.id)}
                              onChange={(e) => {
                                if (e.target.checked) setGroupParticipants((prev) => [...prev, u.id]);
                                else setGroupParticipants((prev) => prev.filter((id) => id !== u.id));
                              }}
                            />
                            <span>{u.name}</span>
                          </label>
                        ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-1.5 text-[10px] bg-[#2481cc] hover:bg-[#2076ba] text-white font-black rounded-lg uppercase"
                  >
                    Build Group Session
                  </button>
                </form>
              )}

              {/* Gemini AI Supercharged Workstation Card */}
              {sidebarTab === 'bot' && (
                <div id="gemini-search-workstation" className="mb-4 bg-gradient-to-br from-[#121c26] to-[#182736] p-3.5 rounded-2xl border border-sky-500/25 shadow-lg relative overflow-hidden group">
                  <div className="absolute -right-4 -top-4 w-12 h-12 bg-sky-500/10 rounded-full blur-xl group-hover:bg-sky-500/20 transition-all duration-300" />
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="p-1 rounded-lg bg-sky-500/15 text-sky-400">
                        <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                      </span>
                      <span className="text-[10.5px] font-black text-sky-200 uppercase tracking-wider font-mono">Gemini AI Workstation</span>
                    </div>
                    <span className="text-[7.5px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-md font-mono uppercase tracking-widest font-extrabold animate-pulse">Running</span>
                  </div>
                  
                  <p className="text-[10px] text-slate-300 leading-normal mb-3">
                    Ask Gemini anything. Translate sentences or accelerate code development using the secure Gemini API.
                  </p>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => {
                        initiatePrivateChatWithColleague('bot');
                        setMessageInput('Translate this to multiple languages: ');
                      }}
                      className="py-2 px-1 bg-[#1a2533] hover:bg-[#2481cc]/30 border border-sky-500/15 hover:border-sky-500/35 text-slate-200 rounded-xl text-[9px] font-extrabold flex flex-col items-center gap-1 transition-all cursor-pointer active:scale-95"
                      title="Translate sentences fast"
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Translation</span>
                    </button>

                    <button
                      onClick={() => {
                        initiatePrivateChatWithColleague('bot');
                        setMessageInput('Write accurate security-hardened code for: ');
                      }}
                      className="py-2 px-1 bg-[#1a2533] hover:bg-[#2481cc]/30 border border-sky-500/15 hover:border-sky-500/35 text-slate-200 rounded-xl text-[9px] font-extrabold flex flex-col items-center gap-1 transition-all cursor-pointer active:scale-95"
                      title="Write robust workspace code"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-400" />
                      <span>Develop</span>
                    </button>

                    <button
                      onClick={() => {
                        initiatePrivateChatWithColleague('bot');
                      }}
                      className="py-2 px-1 bg-sky-600/25 hover:bg-sky-600/40 border border-sky-400/35 hover:border-sky-400/55 text-white rounded-xl text-[9px] font-black flex flex-col items-center gap-1 transition-all shadow-sm cursor-pointer active:scale-95 animate-pulse hover:animate-none"
                      title="Search and chat live with Gemini AI"
                    >
                      <Search className="w-3.5 h-3.5 text-sky-300" />
                      <span>Fast Search</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Chat group lists */}
              {sidebarTab !== 'bot' && (
                <div className="space-y-1.5 mb-4">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-2 block">Conversations</span>
                  
                  {filteredChats.length > 0 ? (
                    filteredChats.map((chat) => {
                      const isActive = chat.id === selectedChatId;
                      return (
                        <button
                          key={chat.id}
                          onClick={() => {
                            setSelectedChatId(chat.id);
                            setActiveTab('chats');
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all border text-left cursor-pointer ${
                            isActive 
                              ? 'bg-[#2481cc] border-transparent text-white' 
                              : 'bg-transparent border-transparent hover:bg-[#202b36]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative">
                              <img
                                src={resolveTargetUserAvatar(chat)}
                                alt="Profile"
                                className="w-10 h-10 object-cover rounded-full border border-white/5"
                              />
                              {resolveTargetUserOnline(chat) && (
                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#17212b] rounded-full" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-xs text-white truncate leading-snug">{resolveTargetUserName(chat)}</p>
                              <p className={`text-[10px] truncate leading-none mt-1 ${isActive ? 'text-blue-100' : 'text-slate-450'}`}>
                                {chat.lastMessage ? chat.lastMessage.content : (chat.isGroup ? 'Group Chat Room' : 'Secured communication')}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end shrink-0 gap-1 text-[9px] font-mono text-slate-500">
                            <span className={isActive ? 'text-white' : ''}>
                              {chat.lastMessage ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                            {chat.unreadCount && chat.unreadCount > 0 ? (
                              <span className="bg-teal-500 text-slate-950 px-2 py-0.5 rounded-full font-black text-[9px]">
                                {chat.unreadCount} Unread
                              </span>
                            ) : (
                              isActive && <CheckCheck className="w-3.5 h-3.5 text-white" />
                            )}
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-[10px] text-slate-500 text-center py-4">No active rosters match current filter.</p>
                  )}
                </div>
              )}

              {/* Multi-user Sandboxed Directory list mimicking Telegram Contacts index */}
              {sidebarTab === 'all' && (
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-2 block">Direct Contacts</span>
                  
                  <div className="space-y-1 max-h-[175px] overflow-y-auto">
                    {allUsers
                      .filter((u) => u.id !== currentUser.id && u.id !== 'bot')
                      .map((user) => (
                        <div
                          key={user.id}
                          className="flex items-center justify-between p-2 rounded-xl hover:bg-[#202b36] transition-colors cursor-pointer"
                          onClick={() => initiatePrivateChatWithColleague(user.id)}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img src={user.avatar} alt="User Avatar" className="w-7 h-7 rounded-full border border-white/5 object-cover" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate leading-tight">{user.name}</p>
                              <span className={`text-[9px] font-semibold ${user.status === 'online' ? 'text-emerald-400' : 'text-slate-500'}`}>
                                {user.status === 'online' ? 'online' : 'offline'}
                              </span>
                            </div>
                          </div>
                          <span className="text-[8px] bg-[#202b36] text-slate-405 px-2 py-0.5 rounded border border-white/5 font-mono">CHANNELS</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Core Telegram Backup status component details */}
          <div className="p-3 border-t border-[#24303f] bg-[#111921] space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500">Google Drive Integration</span>
              <span className={`w-2 h-2 rounded-full ${drivePermissionGiven ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            </div>

            <label className="flex items-start gap-2 text-[10px] text-slate-400 leading-snug select-none cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 rounded accent-[#2481cc]"
                checked={drivePermissionGiven}
                onChange={(e) => {
                  setDrivePermissionGiven(e.target.checked);
                  if (e.target.checked) {
                    setDriveStatusMsg('Authorized to execute Google Drive transfers.');
                  }
                }}
              />
              <span>Synchronize secure chats loop back-ups inside my Google Drive account</span>
            </label>

            <div className="flex gap-1.5">
              <button
                onClick={executeDriveBackup}
                disabled={driveSyncing}
                className="flex-1 py-1.5 bg-[#202b36] hover:bg-[#2481cc] disabled:opacity-40 text-[9px] text-white border border-[#2f3e4e] font-black rounded-lg flex items-center justify-center gap-1 cursor-pointer"
              >
                <Cloud className="w-3 h-3" />
                BACKUP
              </button>
              <button
                onClick={executeDriveRestore}
                disabled={driveSyncing}
                className="flex-1 py-1.5 bg-[#202b36] hover:bg-[#2481cc] disabled:opacity-40 text-[9px] text-white border border-[#2f3e4e] font-black rounded-lg flex items-center justify-center gap-1 cursor-pointer"
              >
                <HardDrive className="w-3 h-3" />
                RESTORE
              </button>
            </div>

            {driveStatusMsg && (
              <p className="text-[8px] font-mono text-cyan-400 leading-tight bg-[#2481cc]/15 p-1 rounded border border-[#2481cc]/15 select-all">
                {driveStatusMsg}
              </p>
            )}
          </div>

        </aside>

        {/* ----------------- RIGHT VIEW CONTAINER ----------------- */}
        <main className={`${
          isMobile && !selectedChatId ? 'hidden' : 'flex-1'
        } flex flex-col h-full bg-[#182533] overflow-hidden`}>
          
          {/* Active View Selector Tabs content rendering block */}
          {activeTab === 'chats' ? (
            selectedChatId ? (
              <div className="flex-1 flex flex-col h-full relative">
                
                {/* 1. Header Information Panel of active thread */}
                <div className="p-3 bg-[#17212b] border-b border-[#24303f] flex items-center justify-between text-white shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button 
                      onClick={() => setSelectedChatId(null)}
                      className="md:hidden p-1 hover:bg-[#202b36] rounded-full mr-1 text-slate-350"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    
                    <img
                      src={resolveTargetUserAvatar(activeChatObject!)}
                      alt="Avatar"
                      className="w-10 h-10 rounded-full border border-white/5 object-cover cursor-pointer hover:brightness-110 active:scale-95 transition-all"
                      onClick={() => setShowGroupMembersModal(true)}
                    />
                    
                    <div className="min-w-0 cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setShowGroupMembersModal(true)}>
                      <h3 className="text-xs font-black truncate">{resolveTargetUserName(activeChatObject!)}</h3>
                      <p className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 uppercase select-none mt-0.5 leading-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        End-to-End Cryptography Active
                      </p>
                    </div>
                  </div>

                  {/* Multimedia peer calling shortcuts */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => triggerPrivateCall('one-to-one')}
                      className="p-2 hover:bg-[#202b36] text-emerald-400 hover:text-emerald-300 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-[#2f3e4e]"
                      title="Initiate high-security standard calling stream"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => triggerPrivateCall('group')}
                      className="p-2 hover:bg-[#202b36] text-sky-400 hover:text-sky-300 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-[#2f3e4e]"
                      title="Convene peer to peer group visual link"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* WebRTC Visual Conferencing Overlay */}
                {activeCall && activeCall.chatId === selectedChatId ? (
                  <div className="flex-grow min-h-0 bg-slate-950">
                    <VideoConference
                      session={activeCall}
                      currentUser={currentUser}
                      onHangup={handleHangup}
                      idPrefix="aether"
                    />
                  </div>
                ) : (
                  <>
                    {/* 2. Scrollable chat message canvas window */}
                    <div 
                      className={`flex-grow overflow-y-auto p-4 md:p-6 space-y-4 ${WALLPAPERS[selectedWallpaper]} transition-all`}
                    >
                      {/* Safety Info Box */}
                      <div className="bg-[#17212b]/80 border border-[#2f3e4e] p-3 text-center rounded-xl max-w-sm mx-auto space-y-1">
                        <ShieldCheck className="w-5 h-5 text-emerald-400 mx-auto" />
                        <p className="text-[10.5px] font-bold text-white uppercase tracking-wider">Aether Cryptography</p>
                        <p className="text-[9.5px] text-slate-400 leading-normal">
                          Protected with local AES key sets. Content package transmits cleanly as raw cipher, unreadable on any host gateway.
                        </p>
                      </div>

                      {/* Decrypted Messages Map */}
                      {messages.map((msg, index) => {
                        const isSelf = msg.senderId === currentUser.id;
                        return (
                          <div 
                            key={msg.id} 
                            className={`flex gap-2 w-full max-w-lg ${
                              isSelf ? 'ml-auto justify-end' : 'mr-auto justify-start'
                            }`}
                          >
                            {!isSelf && (
                              <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center font-bold text-[10px] text-white uppercase shrink-0">
                                {msg.senderName.charAt(0)}
                              </div>
                            )}

                            <div className="space-y-0.5 max-w-[85%]">
                              {/* Display sender meta details for group */}
                              {!isSelf && activeChatObject?.isGroup && (
                                <span className="text-[10px] font-bold text-sky-400 pl-1 leading-none">{msg.senderName}</span>
                              )}

                              <div 
                                className={`p-2.5 rounded-[16px] text-xs leading-relaxed space-y-2 relative shadow-md ${
                                  isSelf 
                                    ? 'bg-[#2b5278] text-white rounded-tr-none' 
                                    : 'bg-[#182533] text-slate-100 rounded-tl-none border border-[#24303f]'
                                }`}
                              >
                                {/* Photo files sharing */}
                                {msg.mediaType === 'image' && msg.mediaUrl && (
                                  <div className="rounded-lg overflow-hidden border border-white/5 cursor-zoom-in">
                                    <img src={msg.mediaUrl} alt="Secure Upload" className="max-h-52 w-auto object-cover" />
                                  </div>
                                )}

                                {/* Interactive Whiteboard Drawings */}
                                {msg.mediaType === 'whiteboard' && msg.mediaUrl && (
                                  <div className="rounded-lg overflow-hidden bg-[#0e1621] p-1.5 border border-purple-500/10 space-y-1 text-center">
                                    <div className="flex items-center justify-between text-[9px] text-purple-400">
                                      <span>🎨 Custom Whiteboard Design</span>
                                      <button 
                                        onClick={() => {
                                          setActiveTab('sketch');
                                        }}
                                        className="hover:underline flex items-center gap-0.5"
                                      >
                                        Edit <ChevronRight className="w-3 h-3" />
                                      </button>
                                    </div>
                                    <img src={msg.mediaUrl} alt="Whiteboard Drawing" className="max-h-52 w-auto object-scale-down rounded bg-slate-900" />
                                  </div>
                                )}

                                {/* Voice note memos */}
                                {msg.mediaType === 'voice' && msg.mediaUrl && (
                                  <div className="p-2 rounded-xl bg-slate-950/40 border border-white/5 flex items-center gap-2">
                                    <Mic className="w-4 h-4 text-emerald-400 animate-pulse shrink-0" />
                                    <audio src={msg.mediaUrl} controls className="w-52 h-8 accent-emerald-500 filter invert" />
                                  </div>
                                )}

                                {/* Standard text details */}
                                <p className="whitespace-pre-line text-xs font-semibold leading-relaxed break-words">{msg.content}</p>

                                {/* Bottom checkmarks receipt indicator */}
                                <div className="flex justify-between items-center text-[7.5px] text-slate-500 pt-0.5 border-t border-white/5 mt-1 font-mono">
                                  <span>{msg.encrypted ? '🔒 SECURE' : 'PLAIN'}</span>
                                  <div className="flex items-center gap-1">
                                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    {isSelf && (
                                      msg.readBy.length > 1 ? <CheckCheck className="w-3.5 h-3.5 text-teal-400" /> : <Check className="w-3.5 h-3.5 text-slate-400" />
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* Sockets typing indicators */}
                      {typingParticipants.length > 0 && (
                        <div className="text-[10px] text-[#2481cc] font-mono italic pl-1 flex items-center gap-1.5 py-1 select-none">
                          <div className="flex gap-0.5">
                            <span className="w-1.5 h-1.5 bg-[#4da6ff] rounded-full animate-bounce [animation-delay:-0.3s]" />
                            <span className="w-1.5 h-1.5 bg-[#4da6ff] rounded-full animate-bounce [animation-delay:-0.15s]" />
                            <span className="w-1.5 h-1.5 bg-[#4da6ff] rounded-full animate-bounce" />
                          </div>
                          <span>{typingParticipants.join(', ')} is typing...</span>
                        </div>
                      )}

                      <div ref={messageEndRef} />
                    </div>

                    {/* 3. Bottom rounded input draft container */}
                    <div className="p-3 bg-[#111921] border-t border-[#24303f] shrink-0">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendMessage();
                        }}
                        className="flex items-center gap-2 max-w-4xl mx-auto"
                      >
                        {/* Attachments dropdown trigger */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              // Send randomized photo instantly
                              simulatePhotoAttachment();
                            }}
                            className="p-2.5 bg-[#17212b] border border-[#2f3e4e] hover:border-[#2481cc] text-slate-400 hover:text-white rounded-xl transition-all"
                            title="Quick Attach Photograph"
                          >
                            <Paperclip className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Emoji picker button */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setShowEmojiPicker((prev) => !prev)}
                            className="p-2.5 bg-[#17212b] border border-[#2f3e4e] hover:border-[#2481cc] text-[#ecc94b] hover:text-yellow-400 rounded-xl transition-all cursor-pointer"
                            title="Insert Emoji Smiley"
                          >
                            <Smile className="w-4 h-4" />
                          </button>

                          {showEmojiPicker && (
                            <>
                              {/* Backdrop */}
                              <div className="fixed inset-0 z-40" onClick={() => setShowEmojiPicker(false)} />
                              
                              {/* Grid container */}
                              <div className="absolute bottom-[52px] left-0 bg-[#182533] border border-[#2f3e4e] p-2 rounded-xl shadow-2xl z-50 w-56 grid grid-cols-5 gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
                                {['😊', '😂', '🔥', '❤️', '👍', '🙏', '🎉', '🚀', '✨', '😢', '😍', '👏', '🤔', '😎', '💡', '💯', '💩', '👀', '🤯', '🥳'].map((emoji) => (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => {
                                      setMessageInput((prev) => prev + emoji);
                                      setShowEmojiPicker(false);
                                    }}
                                    className="p-1 hover:bg-[#202b36] rounded text-lg transition-transform hover:scale-125 cursor-pointer flex items-center justify-center"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>

                        {/* Text Draft field */}
                        <input
                          type="text"
                          placeholder="Message..."
                          className="flex-grow bg-[#17212b] border border-[#2f3e4e] focus:border-[#2481cc] text-xs px-4 py-3 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-0 transition-all font-semibold"
                          value={messageInput}
                          onChange={(e) => {
                            setMessageInput(e.target.value);
                            sendTypingStatus(true);
                            setTimeout(() => sendTypingStatus(false), 3000);
                          }}
                        />

                        {/* Sketchpad shortcut */}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('sketch');
                          }}
                          className="p-2.5 bg-[#17212b] hover:bg-[#2481cc] text-pink-400 hover:text-white border border-[#2f3e4e] rounded-xl transition-all block"
                          title="Open Sketchpad whiteboard canvas"
                        >
                          <Palette className="w-4 h-4" />
                        </button>

                        {/* Recording mic trigger */}
                        <button
                          type="button"
                          onClick={invokeSimulatedVoiceNode}
                          className={`p-2.5 border transition-all cursor-pointer rounded-xl ${
                            isRecordingAudio 
                              ? 'bg-red-600 border-transparent text-white animate-pulse' 
                              : 'bg-[#17212b] border-[#2f3e4e] text-emerald-400 hover:text-white'
                          }`}
                          title="Press to broadcast encrypted simulated voice recording"
                        >
                          <Mic className="w-4 h-4" />
                        </button>

                        {/* Dispatch airplane buttons */}
                        <button
                          type="submit"
                          disabled={!messageInput.trim()}
                          className="p-2.5 bg-[#2481cc] hover:bg-[#2076ba] disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition-all shadow-md shadow-blue-900/10 shrink-0"
                        >
                          <Send className="w-4 h-4 transform rotate-45" />
                        </button>
                      </form>
                    </div>
                  </>
                )}

              </div>
            ) : (
              /* No thread selected: Elegant default Telegram Starry Splash card placeholder */
              <div className="h-full flex flex-col items-center justify-center p-8 bg-[#0e1621] text-slate-400 select-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#0e1621] to-[#0e1621]">
                <div className="w-20 h-20 rounded-[32px] bg-[#2481cc]/15 border border-[#2481cc]/25 flex items-center justify-center text-[#2481cc] mb-5 shadow-2xl animate-pulse">
                  <svg className="w-10 h-10 transform -translate-x-0.5 translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </div>
                <div className="text-center max-w-sm space-y-2">
                  <h3 className="text-sm font-bold text-white tracking-widest uppercase">Nexus Collab - WEB</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Select a conversation on the left directory index, or open action drawer to trigger whiteboard sketchpacks + secure lockers.
                  </p>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-3 max-w-sm w-full">
                  <div className="p-3 bg-[#17212b] border border-[#24303f] rounded-xl text-center space-y-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 mx-auto" />
                    <p className="text-[10px] text-white font-extrabold uppercase leading-none">End-to-End Keys</p>
                    <p className="text-[8.5px] text-slate-450 leading-none">Standard Client Crypt</p>
                  </div>
                  <div className="p-3 bg-[#17212b] border border-[#24303f] rounded-xl text-center space-y-1">
                    <Cloud className="w-4 h-4 text-cyan-400 mx-auto" />
                    <p className="text-[10px] text-white font-extrabold uppercase leading-none">Drive backups</p>
                    <p className="text-[8.5px] text-slate-455 leading-none">Direct Google backups</p>
                  </div>
                </div>
              </div>
            )
          ) : null}

          {/* TAB 2: Whiteboard Sketchpad (Rendered inline to match seamless design) */}
          {activeTab === 'sketch' && (
            <div className="flex-1 flex flex-col h-full bg-[#182533] min-h-0">
              <div className="p-3 bg-[#17212b] border-b border-[#24303f] flex items-center justify-between text-white shrink-0">
                <div className="flex items-center gap-3">
                  <Palette className="w-5 h-5 text-pink-400" />
                  <div>
                    <h4 className="text-xs font-bold">Interactive Collaborative Whiteboard</h4>
                    <p className="text-[9px] text-slate-400 font-mono">Syncs coordinate drawings live inside socket nodes</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('chats')}
                  className="px-3 py-1 bg-[#202b36] hover:bg-[#2f3e4e] text-[10px] font-bold text-slate-350 border border-[#2f3e4e] rounded-xl"
                >
                  Close sketchpad
                </button>
              </div>
              <div className="flex-1 min-h-0 container mx-auto p-4 flex flex-col">
                <Whiteboard
                  chatId={selectedChatId || 'global-board-chat'}
                  userId={currentUser.id}
                  socket={socket}
                  onShareInChat={handleShareWhiteboardInChat}
                  idPrefix="aether"
                />
              </div>
            </div>
          )}

          {/* TAB 3: Secure Locker Cabinet */}
          {activeTab === 'locker' && (
            <div className="flex-1 flex flex-col h-full bg-[#182533] min-h-0">
              <div className="p-3 bg-[#17212b] border-b border-[#24303f] flex items-center justify-between text-white shrink-0">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-cyan-400" />
                  <div>
                    <h4 className="text-xs font-bold">Secure Locker & Cabinet Share</h4>
                    <p className="text-[9px] text-slate-400 font-mono">Input 8-digit pincodes to redeem sandboxed files</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('chats')}
                  className="px-3 py-1 bg-[#202b36] hover:bg-[#2f3e4e] text-[10px] font-bold text-slate-350 border border-[#2f3e4e] rounded-xl"
                >
                  Back to Messenger
                </button>
              </div>
              <div className="flex-1 min-h-0 container mx-auto p-4 overflow-y-auto">
                <FileShareCabinet
                  currentUser={currentUser}
                  onShareInConversation={handleShareCodeInChat}
                  idPrefix="aether"
                />
              </div>
            </div>
          )}

          {/* TAB 4: Accessibility controls & preferences */}
          {activeTab === 'accessibility' && (
            <div className="flex-1 flex flex-col h-full bg-[#182533] min-h-0 justify-center items-center p-4">
              <div className="w-full max-w-lg bg-[#17212b] border border-[#24303f] rounded-2xl overflow-hidden shadow-2xl">
                <div className="p-4 bg-[#2481cc] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5" />
                    <span className="font-extrabold text-xs uppercase tracking-wider">Universal UI Controls</span>
                  </div>
                  <button 
                    onClick={() => setActiveTab('chats')}
                    className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-white"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>
                <div className="p-5">
                  <AccessibilityControl
                    settings={accessibility}
                    onChange={(updates) => setAccessibility((prev) => ({ ...prev, ...updates }))}
                    idPrefix="aether"
                  />
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

    </div>
  );
}
