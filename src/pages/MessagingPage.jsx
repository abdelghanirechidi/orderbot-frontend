import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  MessageCircle,
  RefreshCw,
  Headphones,
  X,
  Loader2,
  ArrowLeft,
  Paperclip,
  CheckCheck,
  ImageIcon,
  Sparkles,
  CheckCircle2,
  Archive,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  PhoneOff,
  Clock,
  Calendar,
  Moon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as messagingApi from '../api/messaging';
import * as voiceCallsApi from '../api/voiceCalls';
import useAuthStore from '../stores/authStore';
import useMessagingStore from '../stores/messagingStore';
import useSubscriptionStore from '../stores/subscriptionStore';
import { cn } from '../utils/cn';
import { io } from 'socket.io-client';
import ArchivedConversations from '../components/messaging/ArchivedConversations';
import VoiceCallModal from '../components/voice/VoiceCallModal';
import IncomingCallNotification from '../components/voice/IncomingCallNotification';
import { useVoiceCall } from '../hooks/useVoiceCall';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = API_URL.replace('/api', '');

// Typing indicator with smooth animation
const TypingIndicator = () => (
  <div className="flex items-center gap-1 px-2">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="w-1.5 h-1.5 bg-primary/60 rounded-full"
        style={{
          animation: 'typing-bounce 1.4s ease-in-out infinite',
          animationDelay: `${i * 0.2}s`,
        }}
      />
    ))}
    <style>{`
      @keyframes typing-bounce {
        0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
        30% { transform: translateY(-4px); opacity: 1; }
      }
    `}</style>
  </div>
);

// Message bubble component - Mobile optimized
const MessageBubble = ({ message, isFromAdmin, formatTime, getImageSrc, onImageClick, t }) => {
  const imageSrc = getImageSrc(message);

  return (
    <div
      className={cn(
        'flex w-full mb-2 sm:mb-3 animate-in',
        isFromAdmin ? 'justify-start' : 'justify-end'
      )}
      style={{ '--tw-enter-translate-y': '8px', '--tw-enter-opacity': '0' }}
    >
      <div
        className={cn(
          'relative max-w-[85%] sm:max-w-[70%] lg:max-w-[60%]',
          'rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5',
          'shadow-sm',
          isFromAdmin
            ? 'bg-card border border-border/50 rounded-tl-sm'
            : 'bg-gradient-to-br from-primary to-primary/90 text-primary-foreground rounded-tr-sm'
        )}
      >
        {isFromAdmin && (
          <div className="flex items-center gap-1 sm:gap-1.5 mb-1 sm:mb-1.5">
            <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
              <Headphones className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold text-primary">{t('messaging.support')}</span>
          </div>
        )}

        {imageSrc && (
          <div className="mb-2 -mx-1">
            <img
              src={imageSrc}
              alt="Image"
              className="max-w-[180px] sm:max-w-[220px] max-h-[140px] sm:max-h-[180px] object-cover rounded-lg sm:rounded-xl cursor-pointer hover:opacity-90 transition-all hover:scale-[1.02]"
              onClick={() => onImageClick && onImageClick(imageSrc)}
            />
          </div>
        )}

        {message.content && (
          <p className="text-[13px] sm:text-[14px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}

        <div className={cn(
          'flex items-center gap-1 sm:gap-1.5 mt-1 sm:mt-1.5',
          isFromAdmin ? 'justify-start' : 'justify-end'
        )}>
          <span className={cn(
            'text-[9px] sm:text-[10px] font-medium',
            isFromAdmin ? 'text-muted-foreground' : 'text-primary-foreground/70'
          )}>
            {formatTime(message.createdAt)}
          </span>
          {!isFromAdmin && (
            <CheckCheck className={cn(
              'w-3 h-3 sm:w-3.5 sm:h-3.5',
              message.isRead ? 'text-emerald-300' : 'text-primary-foreground/50'
            )} />
          )}
        </div>
      </div>
    </div>
  );
};

// Voice call item from DB
const VoiceCallItem = ({ call, formatTime }) => {
  const isIncoming = call.initiatorType === 'admin';
  const isConnected = call.status === 'ENDED';
  const isMissed = call.status === 'MISSED';
  const isRejected = call.status === 'REJECTED';

  // Format duration
  const minutes = Math.floor(call.duration / 60);
  const seconds = call.duration % 60;
  const duration = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  // Status configuration
  const getStatusConfig = () => {
    if (isMissed) return {
      label: 'Manqué',
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-950/30',
      border: 'border-amber-200 dark:border-amber-800',
      icon: PhoneMissed,
      iconColor: 'text-amber-500'
    };
    if (isRejected) return {
      label: 'Refusé',
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-950/30',
      border: 'border-rose-200 dark:border-rose-800',
      icon: PhoneOff,
      iconColor: 'text-rose-500'
    };
    return {
      label: 'Connecté',
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-950/30',
      border: 'border-emerald-200 dark:border-emerald-800',
      icon: Phone,
      iconColor: 'text-emerald-500'
    };
  };

  const status = getStatusConfig();
  const CallIcon = isIncoming ? PhoneIncoming : PhoneOutgoing;
  const StatusIcon = status.icon;

  return (
    <div className="group relative mb-3 sm:mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-purple-500/20 to-primary/20 rounded-2xl opacity-0 group-hover:opacity-100 blur transition-all duration-500 group-hover:duration-200" />

      <div className="relative bg-background border-3 border-border rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)] group-hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,0.15)] dark:group-hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,0.08)] group-hover:translate-x-[-2px] group-hover:translate-y-[-2px]] transition-all duration-200">
        <div className="flex items-start gap-4">
          <div className="relative flex-shrink-0">
            <div className={cn(
              "w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-3 flex items-center justify-center",
              "bg-gradient-to-br transition-all duration-300",
              isIncoming
                ? "from-blue-500 to-cyan-500 border-blue-600 dark:border-blue-400 group-hover:from-blue-600 group-hover:to-cyan-600"
                : "from-violet-500 to-fuchsia-500 border-violet-600 dark:border-violet-400 group-hover:from-violet-600 group-hover:to-fuchsia-600",
              "shadow-lg group-hover:shadow-xl group-hover:scale-110"
            )}>
              <CallIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-md" />
            </div>
            <div className={cn(
              "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-background flex items-center justify-center",
              status.bg
            )}>
              <StatusIcon className={cn("w-3 h-3", status.iconColor)} />
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <h3 className="font-bold text-base sm:text-lg text-foreground tracking-tight leading-tight">
                  {isIncoming ? 'Appel entrant' : 'Appel sortant'}
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5 font-medium">
                  Support Admin
                </p>
              </div>

              <div className={cn(
                "px-3 py-1 rounded-lg border-2 text-xs font-black uppercase tracking-wider",
                status.bg,
                status.border,
                status.color,
                "shadow-sm"
              )}>
                {status.label}
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm">
              {isConnected && call.duration > 0 && (
                <div className="flex items-center gap-1.5 text-foreground/80">
                  <Clock className="w-4 h-4" />
                  <span className="font-mono font-semibold tabular-nums">{duration}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span className="font-medium">{formatTime(call.startedAt)}</span>
              </div>
            </div>

            {call.notes && (
              <div className="mt-2 p-2 bg-muted/30 rounded-lg border border-border/50">
                <p className="text-xs text-muted-foreground">{call.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Call history item component
const CallHistoryItem = ({ message, formatTime, t }) => {
  // Parse call metadata from message content
  const content = message.content || '';

  // Extract duration (format: "Appel terminé (durée: 1m 23s)")
  const durationMatch = content.match(/durée:\s*(\d+)m?\s*(\d+)s?/);
  const minutes = durationMatch ? parseInt(durationMatch[1]) : 0;
  const seconds = durationMatch ? parseInt(durationMatch[2]) : 0;
  const duration = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  // Determine call type and status from content
  const isIncoming = content.includes('entrant') || message.isFromAdmin;
  const isOutgoing = content.includes('sortant') || !message.isFromAdmin;
  const isMissed = content.includes('manqué') || content.includes('raté');
  const isRejected = content.includes('refusé');
  const isConnected = content.includes('terminé') && !isMissed && !isRejected;

  // Status configuration
  const getStatusConfig = () => {
    if (isMissed) return {
      label: 'Manqué',
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-950/30',
      border: 'border-amber-200 dark:border-amber-800',
      icon: PhoneMissed,
      iconColor: 'text-amber-500'
    };
    if (isRejected) return {
      label: 'Refusé',
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-950/30',
      border: 'border-rose-200 dark:border-rose-800',
      icon: PhoneOff,
      iconColor: 'text-rose-500'
    };
    return {
      label: 'Connecté',
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-950/30',
      border: 'border-emerald-200 dark:border-emerald-800',
      icon: Phone,
      iconColor: 'text-emerald-500'
    };
  };

  const status = getStatusConfig();
  const CallIcon = isIncoming ? PhoneIncoming : PhoneOutgoing;
  const StatusIcon = status.icon;

  return (
    <div
      className="group relative mb-3 sm:mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300"
      style={{ '--index': Math.random() * 0.1 }}
    >
      {/* Animated gradient background on hover */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 via-purple-500/20 to-primary/20 rounded-2xl opacity-0 group-hover:opacity-100 blur transition-all duration-500 group-hover:duration-200" />

      {/* Main card with bold border */}
      <div className="relative bg-background border-3 border-border rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)] group-hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,0.15)] dark:group-hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,0.08)] group-hover:translate-x-[-2px] group-hover:translate-y-[-2px] transition-all duration-200">

        <div className="flex items-start gap-4">
          {/* Call type icon with geometric shape */}
          <div className="relative flex-shrink-0">
            <div className={cn(
              "w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-3 flex items-center justify-center",
              "bg-gradient-to-br transition-all duration-300",
              isIncoming
                ? "from-blue-500 to-cyan-500 border-blue-600 dark:border-blue-400 group-hover:from-blue-600 group-hover:to-cyan-600"
                : "from-violet-500 to-fuchsia-500 border-violet-600 dark:border-violet-400 group-hover:from-violet-600 group-hover:to-fuchsia-600",
              "shadow-lg group-hover:shadow-xl group-hover:scale-110"
            )}>
              <CallIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-md" />
            </div>
            {/* Small status indicator */}
            <div className={cn(
              "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-background flex items-center justify-center",
              status.bg
            )}>
              <StatusIcon className={cn("w-3 h-3", status.iconColor)} />
            </div>
          </div>

          {/* Call info */}
          <div className="flex-1 min-w-0 space-y-2">
            {/* Header with name and status */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <h3 className="font-bold text-base sm:text-lg text-foreground tracking-tight leading-tight">
                  {isIncoming ? 'Appel entrant' : 'Appel sortant'}
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5 font-medium">
                  {message.isFromAdmin ? 'Support' : 'Restaurant'}
                </p>
              </div>

              {/* Status badge with bold styling */}
              <div className={cn(
                "px-3 py-1 rounded-lg border-2 text-xs font-black uppercase tracking-wider",
                status.bg,
                status.border,
                status.color,
                "shadow-sm"
              )}>
                {status.label}
              </div>
            </div>

            {/* Duration and time */}
            <div className="flex items-center gap-4 text-sm">
              {isConnected && (
                <div className="flex items-center gap-1.5 text-foreground/80">
                  <Clock className="w-4 h-4" />
                  <span className="font-mono font-semibold tabular-nums">{duration}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span className="font-medium">{formatTime(message.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Image lightbox component
const ImageLightbox = ({ src, onClose, t }) => {
  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
      >
        <X className="w-6 h-6 text-white" />
      </button>
      <img
        src={src}
        alt={t('messaging.maximize')}
        className="max-w-full max-h-full object-contain rounded-lg"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
};

const MessagingPage = () => {
  const { t } = useTranslation();
  const { restaurant, token } = useAuthStore();
  const { resetUnread } = useMessagingStore();
  const { plan } = useSubscriptionStore();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState(null);
  const [isAdminTyping, setIsAdminTyping] = useState(false);
  const [isAdminOnline, setIsAdminOnline] = useState(false);
  const [isAdminAFK, setIsAdminAFK] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [closedNotification, setClosedNotification] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [showArchives, setShowArchives] = useState(false);
  const [archivedCount, setArchivedCount] = useState(0);
  const [currentTab, setCurrentTab] = useState('messages'); // 'messages' or 'calls'
  const [socket, setSocket] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [voiceCalls, setVoiceCalls] = useState([]);
  const [loadingCalls, setLoadingCalls] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const userTypingTimeoutRef = useRef(null);
  const textareaRef = useRef(null);
  const conversationIdRef = useRef(null);

  // Voice call hook
  const voiceCall = useVoiceCall(socket, restaurant);

  // Keep conversationIdRef in sync
  useEffect(() => {
    conversationIdRef.current = conversation?.id;
  }, [conversation?.id]);

  // Socket connection - separate from data fetching
  useEffect(() => {
    // SECURITY: Token is now in httpOnly cookie, socket.io receives it automatically
    const newSocket = io(WS_URL, {
      auth: { token: 'cookie' }, // Placeholder - real token sent via cookie
      withCredentials: true, // Include httpOnly cookie
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
      setIsConnected(true);
      newSocket.emit('user_online', { restaurantId: restaurant?.id });
    });

    // Make socket available to voice call hook
    setSocket(newSocket);
    socketRef.current = newSocket;

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    // Use functional update to avoid stale closure
    newSocket.on('new_admin_message', (data) => {
      console.log('Received admin message:', data);
      // Accept message if it's for our conversation or if we don't have one yet
      const currentConvId = conversationIdRef.current;
      if (data.conversationId === currentConvId || !currentConvId) {
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
        setIsAdminTyping(false);
      }
    });

    newSocket.on('admin_typing', (data) => {
      const currentConvId = conversationIdRef.current;
      if (data.conversationId === currentConvId || !currentConvId) {
        setIsAdminTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsAdminTyping(false), 3000);
      }
    });

    newSocket.on('admin_online_status', (data) => setIsAdminOnline(data.isOnline));
    newSocket.on('admin_afk_status', (data) => setIsAdminAFK(data.isAFK));
    newSocket.on('connect_error', (err) => {
      console.log('Socket connection error:', err.message);
      setIsConnected(false);
    });

    // Listen for conversation closed by admin
    newSocket.on('conversation_closed', (data) => {
      console.log('Conversation closed:', data);
      const currentConvId = conversationIdRef.current;
      if (data.conversationId === currentConvId || !currentConvId) {
        setClosedNotification(data.message);
        setConversation(prev => prev ? { ...prev, status: data.status } : prev);

        // Reload to get a fresh conversation after a delay
        if (data.shouldReset) {
          setTimeout(async () => {
            try {
              const freshData = await messagingApi.getConversation();
              setConversation(freshData);
              setMessages(freshData.messages || []);
              setClosedNotification(null);
              // Refresh archived count since old conversation is now archived
              const archived = await messagingApi.getArchivedConversations();
              setArchivedCount(archived?.length || 0);
            } catch (err) {
              console.error('Failed to fetch fresh conversation:', err);
            }
          }, 3000);
        }
      }
    });

    // Voice call: Incoming call from admin
    newSocket.on('voice_call_incoming', (data) => {
      console.log('[Restaurant] Incoming call from admin:', data);
      setIncomingCall({
        callerId: data.callerId,
        caller: data.caller || { name: 'Support Admin', isAdmin: true },
      });
    });

    // socketRef already set;

    const statusInterval = setInterval(() => {
      if (newSocket.connected) {
        newSocket.emit('check_admin_status');
      }
    }, 30000);

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (userTypingTimeoutRef.current) clearTimeout(userTypingTimeoutRef.current);
      clearInterval(statusInterval);
      newSocket.disconnect();
    };
  }, [token, restaurant?.id]);

  // Fetch conversation on mount
  useEffect(() => {
    fetchConversation();
    fetchArchivedCount();
  }, []);

  // Load voice calls when "Appels" tab is active
  useEffect(() => {
    if (currentTab === 'calls') {
      fetchVoiceCalls();
    }
  }, [currentTab]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isAdminTyping]);

  const fetchConversation = async () => {
    try {
      const data = await messagingApi.getConversation();
      setConversation(data);
      setMessages(data.messages || []);
      setError(null);
      resetUnread();
    } catch (err) {
      console.error('Error fetching conversation:', err);
      console.error('Error response:', err.response?.data);
      console.error('Error status:', err.response?.status);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchVoiceCalls = async () => {
    try {
      setLoadingCalls(true);
      const data = await voiceCallsApi.getCallHistory({ limit: 50 });
      setVoiceCalls(data.calls || []);
    } catch (err) {
      console.error('Error fetching voice calls:', err);
    } finally {
      setLoadingCalls(false);
    }
  };

  const fetchArchivedCount = async () => {
    try {
      const conversations = await messagingApi.getArchivedConversations();
      setArchivedCount(conversations?.length || 0);
    } catch (err) {
      console.error('Failed to fetch archived count:', err);
    }
  };

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError(t('common.error'));
        return;
      }
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedImage) || sending) return;

    setSending(true);
    try {
      const result = await messagingApi.sendMessage(newMessage.trim(), selectedImage);
      setMessages(prev => [...prev, result]);
      setNewMessage('');
      removeImage();
      setError(null);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch (err) {
      setError(t('common.error'));
    } finally {
      setSending(false);
    }
  };

  // Voice call handlers
  const handleAcceptCall = () => {
    if (incomingCall) {
      voiceCall.acceptCall(incomingCall.callerId, incomingCall.caller);
      setIncomingCall(null);
    }
  };

  const handleRejectCall = () => {
    if (incomingCall) {
      voiceCall.rejectCall(incomingCall.callerId);
      setIncomingCall(null);
    }
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateSeparator = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return t('statistics.today');
    if (diffDays === 1) return t('common.date');
    if (diffDays < 7) return date.toLocaleDateString('fr-FR', { weekday: 'long' });
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  };

  const groupMessagesByDate = (messages) => {
    const groups = [];
    let currentDate = null;

    messages.forEach((message) => {
      const messageDate = new Date(message.createdAt).toDateString();
      if (messageDate !== currentDate) {
        currentDate = messageDate;
        groups.push({ type: 'date', date: message.createdAt });
      }
      groups.push({ type: 'message', ...message });
    });

    return groups;
  };

  const getImageSrc = (message) => {
    if (message.imageUrl) {
      if (message.imageUrl.startsWith('data:')) {
        return message.imageUrl;
      }
      if (message.imageUrl.startsWith('http')) {
        return message.imageUrl;
      }
      return `${WS_URL}${message.imageUrl}`;
    }
    if (message.imageData) return message.imageData;
    return null;
  };

  // Filter messages based on current tab
  const filteredMessages = messages.filter(msg => {
    const isCallMessage = msg.senderType === 'SYSTEM' && msg.content?.includes('📞 Appel vocal');
    return currentTab === 'calls' ? isCallMessage : !isCallMessage;
  });

  const groupedMessages = groupMessagesByDate(filteredMessages);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-orange-400/20 flex items-center justify-center">
            <MessageCircle className="w-10 h-10 text-primary animate-pulse" />
          </div>
          <div className="absolute inset-0 rounded-2xl border-2 border-primary/30 border-t-primary animate-spin" />
        </div>
        <p className="mt-6 text-muted-foreground font-medium">{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-120px)] sm:h-[calc(100dvh-130px)] lg:h-[calc(100vh-140px)] -mx-3 sm:-mx-4 lg:mx-0 lg:rounded-2xl lg:border lg:border-border overflow-hidden bg-background">
      {/* Header - Compact on mobile */}
      <div className="relative flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 bg-card/80 backdrop-blur-xl border-b border-border/50 z-10">
        <button
          onClick={() => window.history.back()}
          className="lg:hidden p-1.5 sm:p-2 -ml-1 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Avatar - Smaller on mobile */}
        <div className="relative">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-gradient-to-br from-primary via-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-primary/20">
            <Headphones className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span className={cn(
            'absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border-2 sm:border-[2.5px] border-card transition-all duration-300',
            isAdminAFK
              ? 'w-4 h-4 sm:w-5 sm:h-5 bg-amber-500 shadow-lg shadow-amber-500/50'
              : isAdminOnline
                ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 bg-emerald-500 shadow-lg shadow-emerald-500/50'
                : 'w-3 h-3 sm:w-3.5 sm:h-3.5 bg-zinc-400'
          )}>
            {isAdminAFK && <Moon className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-sm sm:text-[15px] truncate">{t('messaging.support')} OrderBot</h2>
          <div className="flex items-center gap-2">
            {isAdminTyping ? (
              <div className="flex items-center gap-1 text-primary">
                <span className="text-[11px] sm:text-xs font-medium">{t('messaging.typing')}</span>
                <TypingIndicator />
              </div>
            ) : (
              <span className={cn(
                'text-[11px] sm:text-xs font-medium',
                isAdminAFK ? 'text-amber-500' : isAdminOnline ? 'text-emerald-500' : 'text-muted-foreground'
              )}>
                {isAdminAFK ? t('messaging.afk') : isAdminOnline ? t('messaging.online') : t('messaging.offline')}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        {['ULTRA', 'PRO'].includes(plan?.code) && (
          <button
            onClick={() => voiceCall.initiateCall()}
            disabled={voiceCall.callState !== 'idle'}
            className={cn(
              "p-2 sm:p-2.5 rounded-lg sm:rounded-xl transition-all",
              voiceCall.callState === 'idle'
                ? "hover:bg-emerald-500/10 text-emerald-600 hover:text-emerald-700"
                : "bg-emerald-500/20 text-emerald-500 cursor-not-allowed"
            )}
            title={t('messaging.call')}
          >
            <Phone className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>
        )}
        <button
          onClick={() => setShowArchives(true)}
          className="relative p-2 sm:p-2.5 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors"
        >
          <Archive className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted-foreground" />
          {archivedCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-primary text-primary-foreground text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center">
              {archivedCount}
            </span>
          )}
        </button>
        <button
          onClick={fetchConversation}
          className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors"
        >
          <RefreshCw className={cn("w-4 h-4 sm:w-4.5 sm:h-4.5 text-muted-foreground", loading && "animate-spin")} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-3 sm:px-4 py-2 bg-card/50 border-b border-border/50">
        <button
          onClick={() => setCurrentTab('messages')}
          className={cn(
            'flex-1 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all',
            currentTab === 'messages'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
          )}
        >
          <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 inline mr-1.5" />
          {t('messaging.messages')}
        </button>
        <button
          onClick={() => setCurrentTab('calls')}
          className={cn(
            'flex-1 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all',
            currentTab === 'calls'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
          )}
        >
          <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 inline mr-1.5" />
          {t('messaging.calls')}
        </button>
      </div>

      {/* Connection banner */}
      {!isConnected && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20">
          <p className="text-xs text-amber-600 dark:text-amber-400 text-center flex items-center justify-center gap-2">
            <Loader2 className="w-3 h-3 animate-spin" />
            {t('messaging.connecting')}
          </p>
        </div>
      )}

      {/* Messages - More compact padding on mobile */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 scrollbar-thin"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)`,
          backgroundSize: '24px 24px',
        }}
      >
        {currentTab === 'calls' ? (
          // Display voice calls from DB
          loadingCalls ? (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
              <p className="text-muted-foreground text-sm">Chargement des appels...</p>
            </div>
          ) : voiceCalls.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              // Neo-brutalist empty state for calls
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="relative mb-8">
                  {/* Main icon container */}
                  <div className="relative w-32 h-32 mx-auto">
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-3xl border-4 border-foreground/20 shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,0.05)] flex items-center justify-center">
                      <Phone className="w-14 h-14 text-white drop-shadow-lg" />
                    </div>
                    {/* Decorative rings */}
                    <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-emerald-500 border-3 border-background flex items-center justify-center animate-pulse">
                      <PhoneIncoming className="w-5 h-5 text-white" />
                    </div>
                    <div className="absolute -bottom-2 -left-2 w-10 h-10 rounded-full bg-amber-500 border-3 border-background flex items-center justify-center animate-pulse" style={{ animationDelay: '0.5s' }}>
                      <PhoneOutgoing className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </div>

                <h3 className="font-black text-2xl sm:text-3xl mb-3 tracking-tight bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
                  {t('messaging.noCalls')}
                </h3>
                <p className="text-muted-foreground text-sm sm:text-base max-w-[320px] leading-relaxed font-medium">
                  {t('messaging.callHistoryMessage')}
                </p>

                {/* Decorative elements */}
                <div className="mt-8 flex items-center justify-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-fuchsia-500 animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </div>
          ) : (
            // Display voice calls
            <>
              {voiceCalls.map((call) => (
                <VoiceCallItem
                  key={call.id}
                  call={call}
                  formatTime={formatTime}
                />
              ))}
            </>
          )
        ) : filteredMessages.length === 0 ? (
          // Original empty state for messages
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div>
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/20 via-orange-400/20 to-amber-400/20 flex items-center justify-center">
                    <Sparkles className="w-10 h-10 text-primary" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-muted-foreground" />
                  </div>
                </div>
                <h3 className="font-display font-semibold text-xl mb-2">
                  {t('dashboard.welcome')}
                </h3>
                <p className="text-muted-foreground text-sm max-w-[280px] leading-relaxed">
                  {t('messaging.welcomeMessage')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            {groupedMessages.map((item, index) => {
              if (item.type === 'date') {
                return (
                  <div key={`date-${index}`} className="flex justify-center my-5">
                    <span className="px-4 py-1.5 bg-card/80 backdrop-blur-sm border border-border/50 rounded-full text-[11px] font-medium text-muted-foreground shadow-sm">
                      {formatDateSeparator(item.date)}
                    </span>
                  </div>
                );
              }

              // Display messages
              return (
                <MessageBubble
                  key={item.id}
                  message={item}
                  isFromAdmin={item.isFromAdmin}
                  formatTime={formatTime}
                  getImageSrc={getImageSrc}
                  onImageClick={setLightboxImage}
                  t={t}
                />
              );
            })}

            {/* Closed notification */}
            {closedNotification && (
              <div className="flex justify-center my-4">
                <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                    {closedNotification}
                  </span>
                  <button
                    onClick={() => setClosedNotification(null)}
                    className="ml-2 p-1 hover:bg-emerald-500/20 rounded-full transition-colors"
                  >
                    <X className="w-3.5 h-3.5 text-emerald-500" />
                  </button>
                </div>
              </div>
            )}

            {/* Typing indicator */}
            {isAdminTyping && (
              <div className="flex justify-start mb-3">
                <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-4 h-4 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
                      <Headphones className="w-2.5 h-2.5 text-white" />
                    </div>
                    <span className="text-[11px] font-semibold text-primary">{t('messaging.support')}</span>
                  </div>
                  <TypingIndicator />
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mb-2 p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="p-1 hover:bg-destructive/20 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Image preview */}
      {imagePreview && (
        <div className="mx-4 mb-2">
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="max-h-28 rounded-xl border border-border shadow-lg"
            />
            <button
              onClick={removeImage}
              className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-white rounded-full flex items-center justify-center hover:bg-destructive/90 transition-colors shadow-lg"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Input - More compact on mobile */}
      <div className="px-3 sm:px-4 py-2.5 sm:py-3 bg-card/80 backdrop-blur-xl border-t border-border/50">
        {(conversation?.status === 'CLOSED' || conversation?.status === 'ARCHIVED') && (
          <div className="mb-2 sm:mb-3 px-2 sm:px-3 py-1.5 sm:py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg sm:rounded-xl">
            <p className="text-[11px] sm:text-xs text-center text-emerald-600 dark:text-emerald-400">
              {t('common.loading')}
            </p>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-end gap-1.5 sm:gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageSelect}
            accept="image/*"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending}
            className="shrink-0 p-2 sm:p-2.5 rounded-lg sm:rounded-xl hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';

                // Emit typing event
                if (socketRef.current?.connected && conversationIdRef.current) {
                  socketRef.current.emit('typing', {
                    conversationId: conversationIdRef.current,
                    restaurantId: restaurant?.id,
                  });
                }
              }}
              placeholder={t('messaging.typeMessage')}
              disabled={sending}
              rows={1}
              className={cn(
                "w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-muted/50 border border-border/50 rounded-xl sm:rounded-2xl text-sm resize-none",
                "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50",
                "disabled:opacity-50 max-h-[120px] overflow-y-auto",
                "placeholder:text-muted-foreground/60 transition-all"
              )}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
            />
          </div>

          <button
            type="submit"
            disabled={(!newMessage.trim() && !selectedImage) || sending}
            className={cn(
              "shrink-0 p-2.5 sm:p-3 rounded-lg sm:rounded-xl transition-all duration-200",
              "bg-gradient-to-br from-primary to-primary/90 text-primary-foreground",
              "hover:shadow-lg hover:shadow-primary/30 hover:scale-105",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none"
            )}
          >
            {sending ? (
              <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
            ) : (
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </button>
        </form>
      </div>

      {/* Image lightbox */}
      <ImageLightbox src={lightboxImage} onClose={() => setLightboxImage(null)} t={t} />

      {/* Archives modal */}
      {showArchives && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full h-full sm:h-[90vh] sm:max-w-3xl sm:rounded-2xl bg-background shadow-2xl overflow-hidden animate-in slide-in-from-bottom sm:slide-in-from-bottom-4">
            {/* Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-card/80 backdrop-blur-xl border-b border-border/50">
              <div className="flex items-center gap-2">
                <Archive className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">{t('messaging.archives')}</h2>
              </div>
              <button
                onClick={() => {
                  setShowArchives(false);
                  fetchArchivedCount(); // Refresh count when closing
                }}
                className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="h-[calc(100%-60px)] overflow-y-auto">
              <ArchivedConversations onClose={() => setShowArchives(false)} />
            </div>
          </div>
        </div>
      )}

      {/* Incoming Call Notification */}
      {incomingCall && (
        <IncomingCallNotification
          caller={incomingCall.caller}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
        />
      )}

      {/* Voice Call Modal */}
      <VoiceCallModal
        callState={voiceCall.callState}
        isMuted={voiceCall.isMuted}
        error={voiceCall.error}
        remoteUser={voiceCall.remoteUser}
        onEndCall={voiceCall.endCall}
        onToggleMute={voiceCall.toggleMute}
        getRemoteStream={voiceCall.getRemoteStream}
      />
    </div>
  );
};

export default MessagingPage;
