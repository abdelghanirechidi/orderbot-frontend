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
  ChevronRight,
  LogOut,
  Search,
  Image,
  X,
  Loader2,
  CheckCheck,
  Paperclip,
  Users,
  Circle,
} from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import * as adminApi from '../../api/admin';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = API_URL.replace('/api', '');

// Format badge count - max "9+"
const formatBadgeCount = (count) => {
  if (count <= 0) return null;
  if (count > 9) return '9+';
  return count.toString();
};

const ConversationItem = ({ conversation, isSelected, onClick, isOnline }) => {
  const hasUnread = conversation.unreadCount > 0;
  const badgeText = formatBadgeCount(conversation.unreadCount);

  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 p-3 sm:p-4 cursor-pointer transition-all border-b border-border/50',
        isSelected
          ? 'bg-primary/10 border-l-2 border-l-primary'
          : 'hover:bg-muted/50 border-l-2 border-l-transparent',
        hasUnread && !isSelected && 'bg-primary/5'
      )}
    >
      {/* Avatar with online indicator */}
      <div className="relative shrink-0">
        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary to-orange-400 rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base">
          {conversation.restaurant?.name?.charAt(0) || '?'}
        </div>
        <span
          className={cn(
            'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background transition-colors',
            isOnline ? 'bg-emerald-500' : 'bg-gray-400'
          )}
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className={cn(
            'font-medium truncate text-sm sm:text-base',
            hasUnread && 'text-foreground font-semibold'
          )}>
            {conversation.restaurant?.name || 'Restaurant'}
          </p>
          <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">
            {formatRelativeTime(conversation.lastMessageAt)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className={cn(
            'text-xs sm:text-sm truncate',
            hasUnread ? 'text-foreground' : 'text-muted-foreground'
          )}>
            {conversation.lastMessage?.isFromAdmin && (
              <span className="text-muted-foreground">Vous: </span>
            )}
            {(conversation.lastMessage?.imageData || conversation.lastMessage?.imageUrl)
              ? '📷 Image'
              : conversation.lastMessage?.content || 'Nouvelle conversation'}
          </p>

          {badgeText && (
            <span className="bg-primary text-primary-foreground text-[10px] font-bold min-w-[18px] h-[18px] px-1.5 rounded-full flex items-center justify-center shrink-0">
              {badgeText}
            </span>
          )}
        </div>

        {/* Status badge */}
        <div className="flex items-center gap-2 mt-1.5">
          <span className={cn(
            'text-[10px] px-1.5 py-0.5 rounded-full font-medium',
            conversation.status === 'OPEN'
              ? 'bg-emerald-500/10 text-emerald-500'
              : conversation.status === 'CLOSED'
                ? 'bg-red-500/10 text-red-500'
                : 'bg-gray-500/10 text-gray-500'
          )}>
            {conversation.status === 'OPEN' ? '● Ouvert' :
             conversation.status === 'CLOSED' ? '● Fermé' : '● Archivé'}
          </span>
          {isOnline && (
            <span className="text-[10px] text-emerald-500">En ligne</span>
          )}
        </div>
      </div>
    </div>
  );
};

const AdminMessagingPage = () => {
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
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchConversations();

    const adminToken = localStorage.getItem('admin_token');

    const socket = io(WS_URL, {
      auth: { token: adminToken },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Admin socket connected');
      setIsConnected(true);
      socket.emit('join_admin_room');
      socket.emit('admin_online');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('new_support_message', (data) => {
      if (selectedConversation?.id === data.conversationId) {
        setMessages(prev => [...prev, data.message]);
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
                  unreadCount: selectedConversation?.id === data.conversationId ? 0 : (c.unreadCount || 0) + 1
                }
              : c
          );
        }
        fetchConversations();
        return prev;
      });
    });

    socket.on('user_typing', (data) => {
      if (selectedConversation?.restaurantId === data.restaurantId) {
        setIsTyping(true);
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    });

    socket.on('restaurant_online', (data) => {
      setOnlineRestaurants(prev => new Set([...prev, data.restaurantId]));
    });

    socket.on('restaurant_offline', (data) => {
      setOnlineRestaurants(prev => {
        const next = new Set(prev);
        next.delete(data.restaurantId);
        return next;
      });
    });

    socket.on('online_restaurants_list', (data) => {
      setOnlineRestaurants(new Set(data.restaurantIds || []));
    });

    socket.on('connect_error', (err) => {
      console.error('Admin socket connection error:', err);
      setIsConnected(false);
    });

    socketRef.current = socket;

    // Request online restaurants list periodically
    const statusInterval = setInterval(() => {
      socket.emit('get_online_restaurants');
    }, 30000);

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      clearInterval(statusInterval);
      socket.disconnect();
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
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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
      setConversations(prev => prev.map(c =>
        c.id === selectedConversation.id ? { ...c, status } : c
      ));
      setSelectedConversation(prev => ({ ...prev, status }));
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateSeparator = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) {
      return date.toLocaleDateString('fr-FR', { weekday: 'long' });
    }
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Group messages by date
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
    if (message.imageData) return message.imageData;
    if (message.imageUrl) {
      if (message.imageUrl.startsWith('http') || message.imageUrl.startsWith('data:')) {
        return message.imageUrl;
      }
      return `${WS_URL}${message.imageUrl}`;
    }
    return null;
  };

  const filteredConversations = conversations.filter(c =>
    c.restaurant?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const totalUnreadBadge = formatBadgeCount(totalUnread);
  const onlineCount = onlineRestaurants.size;
  const groupedMessages = groupMessagesByDate(messages);
  const selectedRestaurantOnline = selectedConversation
    ? onlineRestaurants.has(selectedConversation.restaurantId)
    : false;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => navigate('/admin')}
                className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  {totalUnreadBadge && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                      {totalUnreadBadge}
                    </span>
                  )}
                </div>
                <div>
                  <h1 className="font-bold text-base sm:text-lg">Messages</h1>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {conversations.length}
                    </span>
                    <span className="text-emerald-500 flex items-center gap-1">
                      <Circle className="w-2 h-2 fill-current" />
                      {onlineCount} en ligne
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!isConnected && (
                <span className="text-[10px] text-yellow-500 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Connexion...
                </span>
              )}
              <button
                onClick={fetchConversations}
                className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <RefreshCw className={cn("w-5 h-5", loading && "animate-spin")} />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl hover:bg-muted/50 transition-colors text-red-400"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-7xl mx-auto">
        <div className="flex h-[calc(100vh-56px)] sm:h-[calc(100vh-64px)]">
          {/* Conversations list */}
          <div className={cn(
            'w-full md:w-80 lg:w-96 border-r border-border flex flex-col bg-card/50',
            selectedConversation && 'hidden md:flex'
          )}>
            {/* Search */}
            <div className="p-3 sm:p-4 border-b border-border bg-card">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Rechercher un restaurant..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent"
                />
              </div>
            </div>

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-48">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <MessageCircle className="w-6 h-6 text-primary" />
                    </div>
                    <div className="absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">Chargement...</p>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center p-4">
                  <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                    <MessageCircle className="w-8 h-8 text-muted-foreground/50" />
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">
                    {searchTerm ? 'Aucun résultat' : 'Aucune conversation'}
                  </p>
                  <p className="text-muted-foreground/70 text-xs mt-1">
                    {searchTerm ? 'Essayez un autre terme' : 'Les messages des restaurants apparaîtront ici'}
                  </p>
                </div>
              ) : (
                filteredConversations.map(conversation => (
                  <ConversationItem
                    key={conversation.id}
                    conversation={conversation}
                    isSelected={selectedConversation?.id === conversation.id}
                    isOnline={onlineRestaurants.has(conversation.restaurantId)}
                    onClick={() => setSelectedConversation(conversation)}
                  />
                ))
              )}
            </div>
          </div>

          {/* Chat area */}
          <div className={cn(
            'flex-1 flex flex-col bg-muted/20',
            !selectedConversation && 'hidden md:flex'
          )}>
            {selectedConversation ? (
              <>
                {/* Chat header */}
                <div className="px-4 py-3 bg-card border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSelectedConversation(null)}
                      className="p-2 rounded-xl hover:bg-muted/50 transition-colors md:hidden"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    {/* Avatar with online status */}
                    <div className="relative">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary to-orange-400 rounded-full flex items-center justify-center text-white font-bold">
                        {selectedConversation.restaurant?.name?.charAt(0) || '?'}
                      </div>
                      <span
                        className={cn(
                          'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card transition-colors',
                          selectedRestaurantOnline ? 'bg-emerald-500' : 'bg-gray-400'
                        )}
                      />
                    </div>

                    <div>
                      <p className="font-semibold text-sm sm:text-base">
                        {selectedConversation.restaurant?.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isTyping ? (
                          <span className="text-primary">En train d'écrire...</span>
                        ) : selectedRestaurantOnline ? (
                          <span className="text-emerald-500">En ligne</span>
                        ) : (
                          <span>{selectedConversation.restaurant?.email}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2">
                    {selectedConversation.status === 'OPEN' ? (
                      <button
                        onClick={() => handleStatusChange('CLOSED')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 text-red-500 rounded-lg text-xs sm:text-sm hover:bg-red-500/20 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Fermer</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange('OPEN')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-lg text-xs sm:text-sm hover:bg-emerald-500/20 transition-colors"
                      >
                        <CheckCircle className="w-4 h-4" />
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

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 space-y-1">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                        <MessageCircle className="w-8 h-8 text-primary" />
                      </div>
                      <p className="text-muted-foreground font-medium">Aucun message</p>
                      <p className="text-muted-foreground/70 text-sm mt-1">
                        Commencez la conversation avec {selectedConversation.restaurant?.name}
                      </p>
                    </div>
                  ) : (
                    <>
                      {groupedMessages.map((item, index) => {
                        if (item.type === 'date') {
                          return (
                            <div key={`date-${index}`} className="flex justify-center my-4">
                              <span className="px-3 py-1 bg-muted rounded-full text-xs text-muted-foreground">
                                {formatDateSeparator(item.date)}
                              </span>
                            </div>
                          );
                        }

                        const message = item;
                        const isFromAdmin = message.isFromAdmin;
                        const imageSrc = getImageSrc(message);

                        return (
                          <div
                            key={message.id}
                            className={cn(
                              'flex mb-1',
                              isFromAdmin ? 'justify-end' : 'justify-start'
                            )}
                          >
                            <div
                              className={cn(
                                'max-w-[85%] sm:max-w-[70%] rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5',
                                isFromAdmin
                                  ? 'bg-primary text-primary-foreground rounded-br-md'
                                  : 'bg-card border border-border rounded-bl-md'
                              )}
                            >
                              {!isFromAdmin && (
                                <p className="text-[10px] sm:text-xs font-medium text-primary mb-1">
                                  {selectedConversation.restaurant?.name}
                                </p>
                              )}

                              {imageSrc && (
                                <img
                                  src={imageSrc}
                                  alt="Image"
                                  className="max-w-[200px] sm:max-w-[250px] max-h-[200px] object-contain rounded-lg mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => window.open(imageSrc, '_blank')}
                                />
                              )}

                              {message.content && (
                                <p className="text-sm whitespace-pre-wrap break-words">
                                  {message.content}
                                </p>
                              )}

                              <div className={cn(
                                'flex items-center gap-1 mt-1',
                                isFromAdmin ? 'justify-end' : 'justify-start'
                              )}>
                                <span
                                  className={cn(
                                    'text-[10px]',
                                    isFromAdmin ? 'text-primary-foreground/70' : 'text-muted-foreground'
                                  )}
                                >
                                  {formatTime(message.createdAt)}
                                </span>
                                {isFromAdmin && (
                                  <CheckCheck className={cn(
                                    'w-3.5 h-3.5',
                                    message.read ? 'text-red-400' : 'text-primary-foreground/50'
                                  )} />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* Typing indicator */}
                      {isTyping && (
                        <div className="flex justify-start mb-1">
                          <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
                            <p className="text-[10px] font-medium text-primary mb-1">
                              {selectedConversation.restaurant?.name}
                            </p>
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce"
                                style={{ animationDelay: '0ms', animationDuration: '0.6s' }}
                              />
                              <span
                                className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce"
                                style={{ animationDelay: '150ms', animationDuration: '0.6s' }}
                              />
                              <span
                                className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce"
                                style={{ animationDelay: '300ms', animationDuration: '0.6s' }}
                              />
                            </div>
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
                        className="max-h-32 rounded-xl border border-border"
                      />
                      <button
                        onClick={removeImage}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-white rounded-full flex items-center justify-center hover:bg-destructive/90 transition-colors shadow-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Input */}
                <div className="px-3 sm:px-4 py-3 bg-card border-t border-border">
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
                      className="shrink-0 p-2.5 hover:bg-muted/50 rounded-full transition-colors disabled:opacity-50 text-muted-foreground hover:text-foreground"
                    >
                      <Paperclip className="w-5 h-5" />
                    </button>
                    <textarea
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                      }}
                      placeholder="Écrivez votre réponse..."
                      disabled={sending}
                      rows={1}
                      className={cn(
                        "flex-1 px-4 py-2.5 bg-muted/50 border border-border rounded-2xl text-sm resize-none",
                        "focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent",
                        "disabled:opacity-50 max-h-[120px] overflow-y-auto",
                        "placeholder:text-muted-foreground"
                      )}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                    />
                    <button
                      type="submit"
                      disabled={(!newMessage.trim() && !selectedImage) || sending}
                      className="shrink-0 p-2.5 bg-primary text-primary-foreground rounded-full hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-orange-400/20 flex items-center justify-center mb-6">
                  <MessageCircle className="w-10 h-10 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Centre de messagerie</h3>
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
    </div>
  );
};

export default AdminMessagingPage;
