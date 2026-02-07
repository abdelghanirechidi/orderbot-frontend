import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  ArrowLeft,
  RefreshCw,
  CheckCircle,
  XCircle,
  Archive,
  LogOut,
  Search,
  X,
  Loader2,
  CheckCheck,
  Users,
  Circle,
  ImageIcon,
  Store,
  Inbox,
  ChevronRight,
  Plus,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  PhoneOff,
  Clock,
  Calendar,
} from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import * as adminApi from '../../api/admin';
import * as voiceCallsApi from '../../api/voiceCalls';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { getImageUrl } from '../../utils/imageUrl';
import { io } from 'socket.io-client';
import { useAdminVoiceCallContext } from '../../components/providers/AdminVoiceCallProvider';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = API_URL.replace('/api', '');

// Format badge count - max "9+"
const formatBadgeCount = (count) => {
  if (!count || count <= 0) return null;
  if (count > 9) return '9+';
  return count.toString();
};

// Image lightbox component
const ImageLightbox = ({ src, onClose }) => {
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
        alt="Image agrandie"
        className="max-w-full max-h-full object-contain rounded-lg"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
};

// Voice call item from DB (neo-brutalist design matching restaurant side)
const VoiceCallItem = ({ call, formatTime }) => {
  const isIncoming = call.initiatorType === 'restaurant';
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

      <div className="relative bg-background border-3 border-border rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)] group-hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,0.15)] dark:group-hover:shadow-[6px_6px_0px_0px_rgba(255,255,255,0.08)] group-hover:translate-x-[-2px] group-hover:translate-y-[-2px] transition-all duration-200">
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
                  {call.restaurantName || 'Restaurant'}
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

// Typing indicator
const TypingIndicator = () => (
  <div className="flex items-center gap-1">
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

// Conversation item component
const ConversationItem = ({ conversation, isSelected, onClick, isOnline, activeCall, onJoinCall }) => {
  const hasUnread = conversation.unreadCount > 0;
  const badgeText = formatBadgeCount(conversation.unreadCount);
  const logoUrl = conversation.restaurant?.logoUrl;

  return (
    <div className="border-b border-border/30">
      <div
        onClick={onClick}
        className={cn(
          'group flex items-center gap-3 p-3 cursor-pointer transition-all duration-200',
          'hover:bg-muted/50',
          isSelected && 'bg-primary/10 border-l-2 border-l-primary',
          hasUnread && !isSelected && 'bg-primary/5'
        )}
      >
        {/* Avatar */}
        <div className="relative shrink-0">
          {logoUrl ? (
            <img
              src={getImageUrl(logoUrl)}
              alt={conversation.restaurant?.name}
              className={cn(
                'w-12 h-12 rounded-xl object-cover',
                'shadow-lg shadow-primary/20 transition-transform group-hover:scale-105'
              )}
            />
          ) : (
            <div className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base',
              'bg-gradient-to-br from-primary via-orange-500 to-amber-400',
              'shadow-lg shadow-primary/20 transition-transform group-hover:scale-105'
            )}>
              {conversation.restaurant?.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
          )}
          <span className={cn(
            'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-[2.5px] border-background transition-all',
            isOnline ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-zinc-400'
          )} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <p className={cn(
              'font-semibold truncate text-[14px]',
              hasUnread && 'text-foreground'
            )}>
              {conversation.restaurant?.name || 'Restaurant'}
            </p>
            <span className="text-[10px] text-muted-foreground shrink-0 font-medium">
              {formatRelativeTime(conversation.lastMessageAt)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className={cn(
              'text-[13px] truncate',
              hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'
            )}>
              {conversation.lastMessage?.isFromAdmin && (
                <span className="text-primary">Vous: </span>
              )}
              {(conversation.lastMessage?.imageData || conversation.lastMessage?.imageUrl)
                ? '📷 Image'
                : conversation.lastMessage?.content || 'Nouvelle conversation'}
            </p>

            <div className="flex items-center gap-2 shrink-0">
              {/* Status badge */}
              <span className={cn(
                'text-[9px] px-1.5 py-0.5 rounded-full font-semibold uppercase tracking-wide',
                conversation.status === 'OPEN'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : conversation.status === 'CLOSED'
                    ? 'bg-zinc-500/15 text-zinc-400'
                    : 'bg-amber-500/15 text-amber-500'
              )}>
                {conversation.status === 'OPEN' ? 'Ouvert' :
                 conversation.status === 'CLOSED' ? 'Fermé' : 'Archivé'}
              </span>

              {/* Unread badge */}
              {badgeText && (
                <span className="bg-primary text-primary-foreground text-[10px] font-bold min-w-[20px] h-[20px] px-1.5 rounded-full flex items-center justify-center">
                  {badgeText}
                </span>
              )}
            </div>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-muted-foreground/50 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* Discord-style active call indicator */}
      {activeCall && (
        <div className="mx-3 mb-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
          <span className="text-[11px] text-emerald-400 font-medium truncate flex-1">
            {activeCall.claimedBy?.name || 'Admin'} en appel
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); onJoinCall?.(conversation.restaurantId); }}
            className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 transition-colors shrink-0"
          >
            Rejoindre
          </button>
        </div>
      )}
    </div>
  );
};

// Message bubble component
const MessageBubble = ({ message, isFromAdmin, restaurantName, restaurantLogo, formatTime, getImageSrc, onImageClick, senderName }) => {
  const imageSrc = getImageSrc(message);

  return (
    <div
      className={cn(
        'flex w-full mb-3',
        isFromAdmin ? 'justify-end' : 'justify-start'
      )}
    >
      <div
        className={cn(
          'relative max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm',
          isFromAdmin
            ? 'bg-gradient-to-br from-primary to-primary/90 text-primary-foreground rounded-tr-sm'
            : 'bg-card border border-border/50 rounded-tl-sm'
        )}
      >
        {!isFromAdmin && (
          <div className="flex items-center gap-1.5 mb-1.5">
            {restaurantLogo ? (
              <img
                src={getImageUrl(restaurantLogo)}
                alt={restaurantName}
                className="w-4 h-4 rounded-full object-cover"
              />
            ) : (
              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
                <Store className="w-2.5 h-2.5 text-white" />
              </div>
            )}
            <span className="text-[11px] font-semibold text-primary">{restaurantName}</span>
          </div>
        )}
        {isFromAdmin && senderName && (
          <div className="mb-1">
            <span className="text-[11px] font-semibold text-primary-foreground/80">
              Support — {senderName}
            </span>
          </div>
        )}

        {imageSrc && (
          <div className="mb-2 -mx-1">
            <img
              src={imageSrc}
              alt="Image"
              className="max-w-[220px] max-h-[180px] object-cover rounded-xl cursor-pointer hover:opacity-90 transition-all hover:scale-[1.02]"
              onClick={() => onImageClick && onImageClick(imageSrc)}
            />
          </div>
        )}

        {message.content && (
          <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}

        <div className={cn(
          'flex items-center gap-1.5 mt-1.5',
          isFromAdmin ? 'justify-end' : 'justify-start'
        )}>
          <span className={cn(
            'text-[10px] font-medium',
            isFromAdmin ? 'text-primary-foreground/70' : 'text-muted-foreground'
          )}>
            {formatTime(message.createdAt)}
          </span>
          {isFromAdmin && (
            <CheckCheck className={cn(
              'w-3.5 h-3.5',
              message.read ? 'text-emerald-300' : 'text-primary-foreground/50'
            )} />
          )}
        </div>
      </div>
    </div>
  );
};

const AdminMessagingPage = ({ embedded = false }) => {
  const navigate = useNavigate();
  const { admin, logout } = useAdminStore();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineRestaurants, setOnlineRestaurants] = useState(new Set());
  const [isConnected, setIsConnected] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [archivedConversations, setArchivedConversations] = useState([]);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [showRestaurantSearch, setShowRestaurantSearch] = useState(false);
  const [restaurantSearchTerm, setRestaurantSearchTerm] = useState('');
  const [restaurants, setRestaurants] = useState([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(false);
  const [currentTab, setCurrentTab] = useState('messages'); // 'messages' or 'calls' (inside conversation detail)
  const [sidebarMode, setSidebarMode] = useState('restaurants'); // 'restaurants' or 'admins' (left sidebar)
  const [adminVoiceCalls, setAdminVoiceCalls] = useState([]);
  const [loadingCalls, setLoadingCalls] = useState(false);
  // Admin DM state
  const [adminDMs, setAdminDMs] = useState({}); // { adminId: [messages] }
  const [selectedAdminDM, setSelectedAdminDM] = useState(null); // { id, name, socketId }
  const [adminDMTyping, setAdminDMTyping] = useState(null);
  const adminDMTypingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const textareaRef = useRef(null);
  const selectedConversationRef = useRef(null);

  // Voice call from global provider
  const voiceCallCtx = useAdminVoiceCallContext();
  const voiceCall = voiceCallCtx?.voiceCall;
  const activeCallInfo = voiceCallCtx?.activeCallInfo;
  const activeCalls = voiceCallCtx?.activeCalls || {};
  const handleJoinOngoingCall = voiceCallCtx?.handleJoinOngoingCall;
  const connectedAdminsList = voiceCallCtx?.connectedAdmins || [];
  const selectedAdminDMRef = useRef(null);

  // Keep ref in sync
  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    selectedAdminDMRef.current = selectedAdminDM;
  }, [selectedAdminDM]);

  // Fetch conversations on mount
  useEffect(() => {
    fetchConversations();
  }, []);

  // Socket connection - separate effect
  useEffect(() => {
    // TODO: Migrate super admin to httpOnly cookies as well
    // For now, super admin still uses localStorage for backward compatibility
    const adminToken = localStorage.getItem('admin_token');

    const newSocket = io(WS_URL, {
      auth: { token: adminToken || 'cookie' },
      withCredentials: true, // Include httpOnly cookie for regular users
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Admin socket connected');
      setIsConnected(true);
      newSocket.emit('join_admin_room');
      newSocket.emit('get_online_restaurants');
      newSocket.emit('admin_online');
    });

    socketRef.current = newSocket;

    newSocket.on('disconnect', () => {
      console.log('Admin socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('new_support_message', (data) => {
      console.log('Received support message:', data);
      const currentSelected = selectedConversationRef.current;

      if (currentSelected?.id === data.conversationId) {
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
        setIsTyping(false);
      }

      setConversations(prev => {
        const existing = prev.find(c => c.id === data.conversationId);
        if (existing) {
          return prev.map(c =>
            c.id === data.conversationId
              ? {
                  ...c,
                  lastMessage: data.message,
                  lastMessageAt: new Date().toISOString(),
                  unreadCount: currentSelected?.id === data.conversationId ? 0 : (c.unreadCount || 0) + 1
                }
              : c
          );
        }
        fetchConversations();
        return prev;
      });
    });

    newSocket.on('user_typing', (data) => {
      const currentSelected = selectedConversationRef.current;
      if (currentSelected?.restaurantId === data.restaurantId) {
        setIsTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    });

    newSocket.on('restaurant_online', (data) => {
      setOnlineRestaurants(prev => new Set([...prev, data.restaurantId]));
    });

    newSocket.on('restaurant_offline', (data) => {
      setOnlineRestaurants(prev => {
        const next = new Set(prev);
        next.delete(data.restaurantId);
        return next;
      });
    });

    newSocket.on('online_restaurants_list', (data) => {
      setOnlineRestaurants(new Set(data.restaurantIds || []));
    });

    newSocket.on('connect_error', (err) => {
      console.log('Admin socket connection error:', err.message);
      setIsConnected(false);
    });

    // Sync conversation status changes across admin tabs
    newSocket.on('conversation_status_changed', (data) => {
      if (data.status === 'CLOSED' || data.status === 'ARCHIVED') {
        setConversations(prev => prev.filter(c => c.id !== data.conversationId));
        const currentSelected = selectedConversationRef.current;
        if (currentSelected?.id === data.conversationId) {
          setSelectedConversation(null);
          setMessages([]);
        }
      } else if (data.status === 'OPEN' && data.wasReopenedByRestaurant) {
        // Restaurant reopened an archived conversation - refresh list
        fetchConversations();
      }
    });

    // Voice calls handled by global AdminVoiceCallProvider

    // Admin DM listeners
    newSocket.on('admin_dm_receive', (message) => {
      const currentDM = selectedAdminDMRef.current;
      const otherAdminId = message.fromId === admin?.id ? message.toId : message.fromId;

      setAdminDMs(prev => {
        const existing = prev[otherAdminId] || [];
        // Avoid duplicates
        if (existing.some(m => m.id === message.id)) return prev;
        return { ...prev, [otherAdminId]: [...existing, message] };
      });
    });

    newSocket.on('admin_dm_history_result', (data) => {
      setAdminDMs(prev => ({ ...prev, [data.targetId]: data.messages || [] }));
    });

    newSocket.on('admin_dm_typing', (data) => {
      const currentDM = selectedAdminDMRef.current;
      if (currentDM?.id === data.fromId) {
        setAdminDMTyping(data.fromName);
        if (adminDMTypingTimeoutRef.current) clearTimeout(adminDMTypingTimeoutRef.current);
        adminDMTypingTimeoutRef.current = setTimeout(() => setAdminDMTyping(null), 3000);
      }
    });

    const statusInterval = setInterval(() => {
      if (newSocket.connected) {
        newSocket.emit('get_online_restaurants');
      }
    }, 30000);

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      clearInterval(statusInterval);
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchConversationDetails(selectedConversation.id);
    }
  }, [selectedConversation?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const fetchConversations = async () => {
    try {
      const data = await adminApi.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversationDetails = async (id) => {
    try {
      const data = await adminApi.getConversation(id);
      setMessages(data.messages || []);
      setConversations(prev => prev.map(c =>
        c.id === id ? { ...c, unreadCount: 0 } : c
      ));
    } catch (error) {
      console.error('Failed to fetch conversation:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('L\'image ne doit pas dépasser 5 Mo');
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

  // Select an admin for DM
  const handleSelectAdminDM = (adminUser) => {
    setSelectedAdminDM(adminUser);
    setSelectedConversation(null);
    setMessages([]);
    // Request history
    if (socketRef.current) {
      socketRef.current.emit('admin_dm_history', { targetId: adminUser.id });
    }
  };

  // Send admin DM
  const handleSendAdminDM = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedAdminDM || !socketRef.current) return;

    socketRef.current.emit('admin_dm_send', {
      targetId: selectedAdminDM.id,
      content: newMessage.trim(),
    });
    setNewMessage('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  // Admin DM typing
  const handleAdminDMTyping = () => {
    if (selectedAdminDM && socketRef.current) {
      socketRef.current.emit('admin_dm_typing', { targetId: selectedAdminDM.id });
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedImage) || sending || !selectedConversation) return;

    setSending(true);
    try {
      const message = await adminApi.sendAdminMessage(selectedConversation.id, newMessage.trim(), selectedImage);
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      removeImage();
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      setConversations(prev => prev.map(c =>
        c.id === selectedConversation.id
          ? { ...c, lastMessage: message, lastMessageAt: new Date().toISOString() }
          : c
      ));
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (!selectedConversation) return;
    try {
      await adminApi.updateConversationStatus(selectedConversation.id, status);

      if (status === 'CLOSED' || status === 'ARCHIVED') {
        // Remove from active list, deselect, clear messages
        setConversations(prev => prev.filter(c => c.id !== selectedConversation.id));
        setSelectedConversation(null);
        setMessages([]);
        // Refresh archived list if on that tab
        if (activeFilter === 'archived') {
          fetchArchivedConversations();
        }
      } else {
        // Just update status in place (OPEN/reopen)
        setConversations(prev => prev.map(c =>
          c.id === selectedConversation.id ? { ...c, status } : c
        ));
        setSelectedConversation(prev => ({ ...prev, status }));
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const fetchArchivedConversations = async () => {
    try {
      const data = await adminApi.getArchivedConversations();
      setArchivedConversations(data);
    } catch (error) {
      console.error('Failed to fetch archived conversations:', error);
    }
  };

  const searchRestaurants = async (search = '') => {
    setLoadingRestaurants(true);
    try {
      const data = await adminApi.getRestaurants(search);
      setRestaurants(data);
    } catch (error) {
      console.error('Failed to search restaurants:', error);
    } finally {
      setLoadingRestaurants(false);
    }
  };

  const handleStartConversation = async (restaurantId) => {
    try {
      const conversation = await adminApi.startConversation(restaurantId);

      // Add to conversations list if not already there
      setConversations(prev => {
        const exists = prev.find(c => c.id === conversation.id);
        if (exists) return prev;
        return [conversation, ...prev];
      });

      // Select the conversation
      setSelectedConversation(conversation);
      setMessages(conversation.messages || []);

      // Close search modal
      setShowRestaurantSearch(false);
      setRestaurantSearchTerm('');
    } catch (error) {
      console.error('Failed to start conversation:', error);
    }
  };

  // Load voice calls from DB when "Appels" tab is active
  useEffect(() => {
    if (currentTab === 'calls' && selectedConversation) {
      fetchAdminVoiceCalls(selectedConversation.restaurantId);
    }
  }, [currentTab, selectedConversation?.id]);

  // Auto-refresh call history when a call ends
  useEffect(() => {
    if (voiceCall?.callState === 'idle' && selectedConversation) {
      // Small delay to let backend persist the call
      const timer = setTimeout(() => {
        if (currentTab === 'calls') {
          fetchAdminVoiceCalls(selectedConversation.restaurantId);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [voiceCall?.callState]);

  const fetchAdminVoiceCalls = async (restaurantId) => {
    try {
      setLoadingCalls(true);
      const data = await voiceCallsApi.getAdminCallHistory({
        restaurantId,
        limit: 50,
      });
      setAdminVoiceCalls(data.calls || []);
    } catch (err) {
      console.error('Error fetching admin voice calls:', err);
    } finally {
      setLoadingCalls(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateSeparator = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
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

  // Filter conversations
  const filteredConversations = activeFilter === 'archived'
    ? archivedConversations.filter(c =>
        c.restaurant?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : conversations.filter(c => {
        const matchesSearch = c.restaurant?.name?.toLowerCase().includes(searchTerm.toLowerCase());
        if (activeFilter === 'all') return matchesSearch;
        if (activeFilter === 'open') return matchesSearch && c.status === 'OPEN';
        if (activeFilter === 'unread') return matchesSearch && c.unreadCount > 0;
        return matchesSearch;
      });

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const totalUnreadBadge = formatBadgeCount(totalUnread);
  const onlineCount = onlineRestaurants.size;

  // Filter out call system messages from the messages tab (calls are now from DB)
  const filteredMessages = messages.filter(msg => {
    const isCallMessage = msg.senderType === 'SYSTEM' && msg.content?.includes('📞 Appel vocal');
    return !isCallMessage;
  });

  const groupedMessages = groupMessagesByDate(filteredMessages);
  const selectedRestaurantOnline = selectedConversation
    ? onlineRestaurants.has(selectedConversation.restaurantId)
    : false;

  return (
    <div className={cn(!embedded && "min-h-screen bg-background")}>
      {/* Header */}
      {!embedded && <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin')}
                className="p-2 -ml-2 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary via-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-primary/20">
                    <MessageCircle className="w-5 h-5 text-white" />
                  </div>
                  {totalUnreadBadge && (
                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold min-w-[20px] h-[20px] px-1.5 rounded-full flex items-center justify-center shadow-lg">
                      {totalUnreadBadge}
                    </span>
                  )}
                </div>
                <div>
                  <h1 className="font-display font-bold text-lg">Messages</h1>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {conversations.length}
                    </span>
                    <span className="text-emerald-500 flex items-center gap-1.5">
                      <Circle className="w-2 h-2 fill-current" />
                      {onlineCount} en ligne
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isConnected && (
                <span className="text-[11px] text-amber-500 flex items-center gap-1.5 px-2 py-1 bg-amber-500/10 rounded-lg">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Connexion...
                </span>
              )}
              <button
                onClick={() => {
                  setShowRestaurantSearch(true);
                  searchRestaurants('');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors"
                title="Nouveau message"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Nouveau</span>
              </button>
              <button
                onClick={fetchConversations}
                className="p-2.5 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <RefreshCw className={cn("w-4.5 h-4.5 text-muted-foreground", loading && "animate-spin")} />
              </button>
              <button
                onClick={handleLogout}
                className="p-2.5 rounded-xl hover:bg-red-500/10 text-red-400 transition-colors"
              >
                <LogOut className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>
      </header>}

      {/* Main content */}
      <div className={cn(!embedded && "max-w-7xl mx-auto")}>
        <div className={cn("flex", embedded ? "h-[calc(100vh-7rem)]" : "h-[calc(100vh-64px)]")}>

          {/* Conversations list */}
          <div className={cn(
            'w-full md:w-[340px] lg:w-[380px] border-r border-border/50 flex flex-col bg-card/30',
            (selectedConversation || selectedAdminDM) && 'hidden md:flex'
          )}>
            {/* Sidebar mode toggle */}
            <div className="flex border-b border-border/50">
              <button
                onClick={() => { setSidebarMode('restaurants'); setSelectedAdminDM(null); }}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all',
                  sidebarMode === 'restaurants'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Store className="w-3.5 h-3.5" />
                Restaurants
              </button>
              <button
                onClick={() => { setSidebarMode('admins'); setSelectedConversation(null); setMessages([]); }}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all',
                  sidebarMode === 'admins'
                    ? 'text-violet-400 border-b-2 border-violet-400'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Users className="w-3.5 h-3.5" />
                Admins
                {connectedAdminsList.filter(ca => ca.id !== admin?.id).length > 0 && (
                  <span className="ml-1 w-5 h-5 rounded-full bg-violet-500/20 text-violet-400 text-[10px] font-bold flex items-center justify-center">
                    {connectedAdminsList.filter(ca => ca.id !== admin?.id).length}
                  </span>
                )}
              </button>
            </div>

            {sidebarMode === 'admins' ? (
              /* Admin DM list */
              <>
                <div className="p-3 border-b border-border/50">
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {connectedAdminsList.filter(ca => ca.id !== admin?.id).length} admin{connectedAdminsList.filter(ca => ca.id !== admin?.id).length > 1 ? 's' : ''} en ligne
                  </p>
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-thin">
                  {connectedAdminsList.filter(ca => ca.id !== admin?.id).length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-center p-6">
                      <Users className="w-10 h-10 text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground text-sm">Aucun autre admin en ligne</p>
                    </div>
                  ) : (
                    connectedAdminsList
                      .filter(ca => ca.id !== admin?.id)
                      .map((ca) => {
                        const lastDM = (adminDMs[ca.id] || []).slice(-1)[0];
                        return (
                          <button
                            key={ca.id}
                            onClick={() => handleSelectAdminDM(ca)}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left border-b border-border/30',
                              selectedAdminDM?.id === ca.id && 'bg-primary/5 border-l-2 border-l-primary'
                            )}
                          >
                            <div className="relative">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                                {(ca.name || '?').charAt(0).toUpperCase()}
                              </div>
                              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-card" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{ca.name || ca.username}</p>
                              {lastDM && (
                                <p className="text-xs text-muted-foreground truncate">{lastDM.content}</p>
                              )}
                            </div>
                          </button>
                        );
                      })
                  )}
                </div>
              </>
            ) : (
              /* Restaurant conversations list */
              <>
                {/* Search & filters */}
                <div className="p-4 border-b border-border/50 space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Rechercher..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-muted/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all placeholder:text-muted-foreground/60"
                    />
                  </div>

                  {/* Filter tabs */}
                  <div className="flex gap-2">
                    {[
                      { id: 'all', label: 'Tous' },
                      { id: 'open', label: 'Ouverts' },
                      { id: 'unread', label: 'Non lus' },
                      { id: 'archived', label: 'Archives' },
                    ].map((filter) => (
                      <button
                        key={filter.id}
                        onClick={() => {
                          setActiveFilter(filter.id);
                          if (filter.id === 'archived') fetchArchivedConversations();
                        }}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                          activeFilter === filter.id
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                        )}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conversations */}
                <div className="flex-1 overflow-y-auto scrollbar-thin">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center h-48">
                      <div className="relative">
                        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                          <MessageCircle className="w-7 h-7 text-primary" />
                        </div>
                        <div className="absolute inset-0 rounded-xl border-2 border-primary/30 border-t-primary animate-spin" />
                      </div>
                      <p className="mt-4 text-sm text-muted-foreground">Chargement...</p>
                    </div>
                  ) : filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center p-6">
                      <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                        <Inbox className="w-8 h-8 text-muted-foreground/50" />
                      </div>
                      <p className="text-muted-foreground font-medium">
                        {searchTerm ? 'Aucun résultat' : 'Aucune conversation'}
                      </p>
                      <p className="text-muted-foreground/70 text-sm mt-1">
                        {searchTerm ? 'Essayez un autre terme' : 'Les messages apparaîtront ici'}
                      </p>
                    </div>
                  ) : (
                    filteredConversations.map(conversation => (
                      <ConversationItem
                        key={conversation.id}
                        conversation={conversation}
                        isSelected={selectedConversation?.id === conversation.id}
                        isOnline={onlineRestaurants.has(conversation.restaurantId)}
                        activeCall={voiceCall?.callState === 'idle' ? activeCalls[conversation.restaurantId] : null}
                        onJoinCall={handleJoinOngoingCall}
                        onClick={() => { setSelectedConversation(conversation); setSelectedAdminDM(null); }}
                      />
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Chat area */}
          <div className={cn(
            'flex-1 flex flex-col',
            !selectedConversation && !selectedAdminDM && 'hidden md:flex'
          )}>
            {/* Admin DM Chat */}
            {selectedAdminDM ? (
              <>
                {/* DM Header */}
                <div className="px-4 py-3 bg-card/80 backdrop-blur-xl border-b border-border/50 flex items-center gap-3">
                  <button
                    onClick={() => setSelectedAdminDM(null)}
                    className="md:hidden p-2 rounded-xl hover:bg-muted/50"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                      {(selectedAdminDM.name || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold">{selectedAdminDM.name}</h3>
                    <p className="text-[11px] text-emerald-400">En ligne</p>
                  </div>
                </div>

                {/* DM Messages */}
                <div
                  className="flex-1 overflow-y-auto px-4 py-4 scrollbar-thin"
                  style={{
                    backgroundImage: `radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)`,
                    backgroundSize: '24px 24px',
                  }}
                >
                  {(adminDMs[selectedAdminDM.id] || []).length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <Users className="w-12 h-12 text-muted-foreground/20 mb-3" />
                      <p className="text-muted-foreground text-sm">Commencez la conversation</p>
                    </div>
                  ) : (
                    <>
                      {(adminDMs[selectedAdminDM.id] || []).map((msg) => {
                        const isMe = msg.fromId === admin?.id;
                        return (
                          <div key={msg.id} className={cn('flex w-full mb-3', isMe ? 'justify-end' : 'justify-start')}>
                            <div className={cn(
                              'relative max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm',
                              isMe
                                ? 'bg-gradient-to-br from-violet-500 to-purple-500 text-white rounded-tr-sm'
                                : 'bg-card border border-border/50 rounded-tl-sm'
                            )}>
                              {!isMe && (
                                <div className="mb-1">
                                  <span className="text-[11px] font-semibold text-violet-400">{msg.fromName}</span>
                                </div>
                              )}
                              <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                              <div className={cn('flex mt-1', isMe ? 'justify-end' : 'justify-start')}>
                                <span className={cn('text-[10px] font-medium', isMe ? 'text-white/70' : 'text-muted-foreground')}>
                                  {new Date(msg.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {adminDMTyping && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                          <div className="flex gap-1">
                            <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                          <span>{adminDMTyping} écrit...</span>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </div>

                {/* DM Input */}
                <form onSubmit={handleSendAdminDM} className="p-3 border-t border-border/50 bg-card/50">
                  <div className="flex items-end gap-2">
                    <textarea
                      ref={textareaRef}
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        handleAdminDMTyping();
                        e.target.style.height = 'auto';
                        e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendAdminDM(e);
                        }
                      }}
                      placeholder={`Message à ${selectedAdminDM.name}...`}
                      className="flex-1 resize-none bg-muted/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/50 transition-all placeholder:text-muted-foreground/60"
                      rows={1}
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim()}
                      className="p-2.5 bg-violet-500 text-white rounded-xl hover:bg-violet-600 disabled:opacity-40 transition-all"
                    >
                      <Send className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </form>
              </>
            ) : selectedConversation ? (
              <>
                {/* Chat header */}
                <div className="px-4 py-3 bg-card/80 backdrop-blur-xl border-b border-border/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSelectedConversation(null)}
                      className="p-2 -ml-2 rounded-xl hover:bg-muted/50 transition-colors md:hidden"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    {/* Avatar */}
                    <div className="relative">
                      {selectedConversation.restaurant?.logoUrl ? (
                        <img
                          src={getImageUrl(selectedConversation.restaurant.logoUrl)}
                          alt={selectedConversation.restaurant?.name}
                          className="w-11 h-11 rounded-xl object-cover shadow-lg shadow-primary/20"
                        />
                      ) : (
                        <div className="w-11 h-11 bg-gradient-to-br from-primary via-orange-500 to-amber-400 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-primary/20">
                          {selectedConversation.restaurant?.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                      )}
                      <span className={cn(
                        'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-[2.5px] border-card transition-all',
                        selectedRestaurantOnline ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-zinc-400'
                      )} />
                    </div>

                    <div>
                      <p className="font-semibold text-[15px]">
                        {selectedConversation.restaurant?.name}
                      </p>
                      <div className="flex items-center gap-2">
                        {isTyping ? (
                          <div className="flex items-center gap-1.5 text-primary">
                            <span className="text-xs font-medium">écrit</span>
                            <TypingIndicator />
                          </div>
                        ) : (
                          <span className={cn(
                            'text-xs font-medium',
                            selectedRestaurantOnline ? 'text-emerald-500' : 'text-muted-foreground'
                          )}>
                            {selectedRestaurantOnline ? 'En ligne' : selectedConversation.restaurant?.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {/* "In call" indicator - show if this restaurant is in a call with another admin */}
                    {activeCalls[selectedConversation.restaurantId] && voiceCall?.callState === 'idle' && (
                      <button
                        onClick={() => handleJoinOngoingCall(selectedConversation.restaurantId)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs font-medium hover:bg-emerald-500/20 transition-all animate-pulse"
                        title={`En appel avec ${activeCalls[selectedConversation.restaurantId]?.claimedBy?.name}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">En appel — {activeCalls[selectedConversation.restaurantId]?.claimedBy?.name}</span>
                        <span className="sm:hidden">Rejoindre</span>
                      </button>
                    )}
                    {/* Voice call button - only if restaurant has PRO or ULTRA subscription */}
                    {['ULTRA', 'PRO'].includes(selectedConversation.restaurant?.subscription?.plan?.code) && voiceCall && !activeCalls[selectedConversation.restaurantId] && (
                      <button
                        onClick={() => {
                          voiceCall.initiateCall(selectedConversation.restaurant.id, selectedConversation.restaurant.name);
                        }}
                        disabled={voiceCall.callState !== 'idle'}
                        className={cn(
                          "p-2 rounded-lg transition-all",
                          voiceCall.callState === 'idle'
                            ? "hover:bg-emerald-500/10 text-emerald-600 hover:text-emerald-700"
                            : "bg-emerald-500/20 text-emerald-500 cursor-not-allowed"
                        )}
                        title="Appeler le restaurant"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                    )}
                    {selectedConversation.status === 'OPEN' ? (
                      <button
                        onClick={() => handleStatusChange('CLOSED')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-500/10 text-zinc-400 rounded-lg text-xs font-medium hover:bg-zinc-500/20 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Fermer</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange('OPEN')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg text-xs font-medium hover:bg-emerald-500/20 transition-colors"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Réouvrir</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleStatusChange('ARCHIVED')}
                      className="p-2 hover:bg-muted/50 rounded-lg transition-colors"
                      title="Archiver"
                    >
                      <Archive className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 px-4 py-2 bg-card/50 border-b border-border/50">
                  <button
                    onClick={() => setCurrentTab('messages')}
                    className={cn(
                      'flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-all',
                      currentTab === 'messages'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    )}
                  >
                    <MessageCircle className="w-4 h-4 inline mr-1.5" />
                    Messages
                  </button>
                  <button
                    onClick={() => setCurrentTab('calls')}
                    className={cn(
                      'flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-all',
                      currentTab === 'calls'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    )}
                  >
                    <Phone className="w-4 h-4 inline mr-1.5" />
                    Appels
                  </button>
                </div>

                {/* Messages / Calls content */}
                <div
                  className="flex-1 overflow-y-auto px-4 py-4 scrollbar-thin"
                  style={{
                    backgroundImage: `radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)`,
                    backgroundSize: '24px 24px',
                  }}
                >
                  {currentTab === 'calls' ? (
                    // Voice calls from DB
                    loadingCalls ? (
                      <div className="flex flex-col items-center justify-center h-full">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                        <p className="text-muted-foreground text-sm">Chargement des appels...</p>
                      </div>
                    ) : adminVoiceCalls.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center px-6">
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                          <div className="relative mb-8">
                            <div className="relative w-32 h-32 mx-auto">
                              <div className="absolute inset-0 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-3xl border-4 border-foreground/20 shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)] dark:shadow-[8px_8px_0px_0px_rgba(255,255,255,0.05)] flex items-center justify-center">
                                <Phone className="w-14 h-14 text-white drop-shadow-lg" />
                              </div>
                              <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-emerald-500 border-3 border-background flex items-center justify-center animate-pulse">
                                <PhoneIncoming className="w-5 h-5 text-white" />
                              </div>
                              <div className="absolute -bottom-2 -left-2 w-10 h-10 rounded-full bg-amber-500 border-3 border-background flex items-center justify-center animate-pulse" style={{ animationDelay: '0.5s' }}>
                                <PhoneOutgoing className="w-5 h-5 text-white" />
                              </div>
                            </div>
                          </div>

                          <h3 className="font-black text-2xl sm:text-3xl mb-3 tracking-tight bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
                            Aucun appel
                          </h3>
                          <p className="text-muted-foreground text-sm sm:text-base max-w-[320px] mx-auto leading-relaxed font-medium">
                            {`Historique d'appels avec ${selectedConversation.restaurant?.name}`}
                          </p>

                          <div className="mt-8 flex items-center justify-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" />
                            <div className="w-2 h-2 rounded-full bg-fuchsia-500 animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <div className="w-2 h-2 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '0.2s' }} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {adminVoiceCalls.map((call) => (
                          <VoiceCallItem
                            key={call.id}
                            call={call}
                            formatTime={formatTime}
                          />
                        ))}
                      </>
                    )
                  ) : filteredMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                        <MessageCircle className="w-8 h-8 text-primary" />
                      </div>
                      <p className="text-muted-foreground font-medium">Aucun message</p>
                      <p className="text-muted-foreground/70 text-sm mt-1">
                        {`Commencez la conversation avec ${selectedConversation.restaurant?.name}`}
                      </p>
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

                        return (
                          <MessageBubble
                            key={item.id}
                            message={item}
                            isFromAdmin={item.isFromAdmin}
                            senderName={item.senderName}
                            restaurantName={selectedConversation.restaurant?.name}
                            restaurantLogo={selectedConversation.restaurant?.logoUrl}
                            formatTime={formatTime}
                            getImageSrc={getImageSrc}
                            onImageClick={setLightboxImage}
                          />
                        );
                      })}

                      {/* Typing indicator */}
                      {isTyping && (
                        <div className="flex justify-start mb-3">
                          <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                            <div className="flex items-center gap-1.5 mb-1">
                              {selectedConversation.restaurant?.logoUrl ? (
                                <img
                                  src={getImageUrl(selectedConversation.restaurant.logoUrl)}
                                  alt={selectedConversation.restaurant?.name}
                                  className="w-4 h-4 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-4 h-4 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
                                  <Store className="w-2.5 h-2.5 text-white" />
                                </div>
                              )}
                              <span className="text-[11px] font-semibold text-primary">
                                {selectedConversation.restaurant?.name}
                              </span>
                            </div>
                            <TypingIndicator />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Image preview */}
                {imagePreview && (
                  <div className="px-4 pb-2">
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

                {/* Input */}
                <div className="px-4 py-3 bg-card/80 backdrop-blur-xl border-t border-border/50">
                  <form onSubmit={handleSendMessage} className="flex items-end gap-2">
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
                      className="shrink-0 p-2.5 rounded-xl hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                    >
                      <ImageIcon className="w-5 h-5" />
                    </button>
                    <div className="flex-1">
                      <textarea
                        ref={textareaRef}
                        value={newMessage}
                        onChange={(e) => {
                          setNewMessage(e.target.value);
                          e.target.style.height = 'auto';
                          e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';

                          // Emit typing event
                          if (socketRef.current?.connected && selectedConversationRef.current) {
                            socketRef.current.emit('typing', {
                              conversationId: selectedConversationRef.current.id,
                              restaurantId: selectedConversationRef.current.restaurantId,
                            });
                          }
                        }}
                        placeholder="Votre réponse..."
                        disabled={sending}
                        rows={1}
                        className={cn(
                          "w-full px-4 py-3 bg-muted/50 border border-border/50 rounded-2xl text-sm resize-none",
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
                        "shrink-0 p-3 rounded-xl transition-all duration-200",
                        "bg-gradient-to-br from-primary to-primary/90 text-primary-foreground",
                        "hover:shadow-lg hover:shadow-primary/30 hover:scale-105",
                        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none"
                      )}
                    >
                      {sending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6">
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/20 via-orange-400/20 to-amber-400/20 flex items-center justify-center">
                    <MessageCircle className="w-12 h-12 text-primary" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center">
                    <Users className="w-5 h-5 text-muted-foreground" />
                  </div>
                </div>
                <h3 className="font-display font-semibold text-xl mb-2">Centre de messagerie</h3>
                <p className="text-muted-foreground text-sm max-w-sm mb-6">
                  Sélectionnez une conversation pour répondre aux messages des restaurants.
                </p>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{conversations.length} conversations</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-500">
                    <Circle className="w-3 h-3 fill-current" />
                    <span>{onlineCount} en ligne</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Restaurant search modal */}
      {showRestaurantSearch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setShowRestaurantSearch(false)}
        >
          <div
            className="bg-card rounded-2xl shadow-xl border border-border max-w-md w-full max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="font-semibold text-lg">Contacter un restaurant</h2>
              <button
                onClick={() => setShowRestaurantSearch(false)}
                className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search */}
            <div className="p-4 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Rechercher un restaurant..."
                  value={restaurantSearchTerm}
                  onChange={(e) => {
                    setRestaurantSearchTerm(e.target.value);
                    searchRestaurants(e.target.value);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-muted/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                  autoFocus
                />
              </div>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto p-2">
              {loadingRestaurants ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : restaurants.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-center p-4">
                  <Store className="w-8 h-8 text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {restaurantSearchTerm ? 'Aucun restaurant trouvé' : 'Aucun restaurant'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {restaurants.map((restaurant) => (
                    <button
                      key={restaurant.id}
                      onClick={() => handleStartConversation(restaurant.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                    >
                      {restaurant.logoUrl ? (
                        <img
                          src={getImageUrl(restaurant.logoUrl)}
                          alt={restaurant.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-bold">
                          {restaurant.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{restaurant.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{restaurant.email}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image lightbox */}
      <ImageLightbox src={lightboxImage} onClose={() => setLightboxImage(null)} />

      {/* Voice call notification and modal are handled by AdminVoiceCallProvider (global) */}
    </div>
  );
};

export default AdminMessagingPage;
