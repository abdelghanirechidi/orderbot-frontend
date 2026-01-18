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
} from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import * as adminApi from '../../api/admin';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = API_URL.replace('/api', '');

const ConversationItem = ({ conversation, isSelected, onClick }) => {
  const hasUnread = conversation.unreadCount > 0;

  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 sm:gap-3 p-3 sm:p-4 cursor-pointer transition-colors border-b border-border/50',
        isSelected ? 'bg-primary/10' : 'hover:bg-muted/30',
        hasUnread && 'bg-primary/5'
      )}
    >
      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-orange-400 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-sm sm:text-base shrink-0">
        {conversation.restaurant?.name?.charAt(0) || '?'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className={cn('font-medium truncate text-sm sm:text-base', hasUnread && 'text-primary')}>
            {conversation.restaurant?.name || 'Restaurant'}
          </p>
          {hasUnread && (
            <span className="bg-primary text-primary-foreground text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
              {conversation.unreadCount}
            </span>
          )}
        </div>
        {conversation.lastMessage && (
          <p className="text-xs sm:text-sm text-muted-foreground truncate mt-0.5">
            {conversation.lastMessage.isFromAdmin ? 'Vous: ' : ''}
            {(conversation.lastMessage.imageData || conversation.lastMessage.imageUrl) ? '📷 Image' : conversation.lastMessage.content}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <span className={cn(
            'text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 rounded',
            conversation.status === 'OPEN' ? 'bg-emerald-500/10 text-emerald-400' :
            conversation.status === 'CLOSED' ? 'bg-red-500/10 text-red-400' :
            'bg-gray-500/10 text-gray-400'
          )}>
            {conversation.status === 'OPEN' ? 'Ouvert' :
             conversation.status === 'CLOSED' ? 'Fermé' : 'Archivé'}
          </span>
          <span className="text-[9px] sm:text-[10px] text-muted-foreground">
            {formatRelativeTime(conversation.lastMessageAt)}
          </span>
        </div>
      </div>
      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground shrink-0 hidden sm:block" />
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
  const [typingRestaurant, setTypingRestaurant] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    fetchConversations();

    // Get admin token
    const adminToken = localStorage.getItem('admin_token');

    // Setup Socket.io connection for admin
    const socket = io(WS_URL, {
      auth: { token: adminToken },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Admin socket connected');
      socket.emit('join_admin_room');
    });

    socket.on('new_support_message', (data) => {
      // Add message to the conversation if it's selected
      if (selectedConversation?.id === data.conversationId) {
        setMessages(prev => [...prev, data.message]);
        setIsTyping(false);
      }

      // Update conversations list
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
        // New conversation
        fetchConversations();
        return prev;
      });
    });

    socket.on('user_typing', (data) => {
      if (selectedConversation?.restaurantId === data.restaurantId) {
        setIsTyping(true);
        setTypingRestaurant(data.restaurantId);
        setTimeout(() => {
          setIsTyping(false);
          setTypingRestaurant(null);
        }, 3000);
      }
    });

    socket.on('connect_error', (err) => {
      console.error('Admin socket connection error:', err);
    });

    socketRef.current = socket;

    return () => {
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

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return `Hier ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays < 7) {
      return date.toLocaleDateString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  // Get image source - supports both imageData (base64) and imageUrl (legacy)
  const getImageSrc = (message) => {
    // Prefer imageData (base64) if available - it's persistent
    if (message.imageData) {
      return message.imageData;
    }
    // Fallback to imageUrl (legacy)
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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => navigate('/admin')}
                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-sm sm:text-base">Messages</h1>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                    {totalUnread > 0 ? `${totalUnread} non lu(s)` : 'Tous lus'}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={fetchConversations}
                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors"
              >
                <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                onClick={handleLogout}
                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors text-red-400"
              >
                <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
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
            'w-full md:w-80 lg:w-96 border-r border-border flex flex-col',
            selectedConversation && 'hidden md:flex'
          )}>
            {/* Search */}
            <div className="p-3 sm:p-4 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 bg-muted/50 border border-border rounded-lg sm:rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center p-4">
                  <MessageCircle className="w-12 h-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground text-sm">
                    {searchTerm ? 'Aucun résultat' : 'Aucune conversation'}
                  </p>
                </div>
              ) : (
                filteredConversations.map(conversation => (
                  <ConversationItem
                    key={conversation.id}
                    conversation={conversation}
                    isSelected={selectedConversation?.id === conversation.id}
                    onClick={() => setSelectedConversation(conversation)}
                  />
                ))
              )}
            </div>
          </div>

          {/* Chat area */}
          <div className={cn(
            'flex-1 flex flex-col',
            !selectedConversation && 'hidden md:flex'
          )}>
            {selectedConversation ? (
              <>
                {/* Chat header */}
                <div className="p-3 sm:p-4 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      onClick={() => setSelectedConversation(null)}
                      className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors md:hidden"
                    >
                      <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-orange-400 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-sm sm:text-base">
                      {selectedConversation.restaurant?.name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <p className="font-semibold text-sm sm:text-base">{selectedConversation.restaurant?.name}</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        {selectedConversation.restaurant?.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    {selectedConversation.status === 'OPEN' ? (
                      <button
                        onClick={() => handleStatusChange('CLOSED')}
                        className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-red-500/10 text-red-400 rounded-lg text-[10px] sm:text-sm hover:bg-red-500/20 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span className="hidden sm:inline">Fermer</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange('OPEN')}
                        className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg text-[10px] sm:text-sm hover:bg-emerald-500/20 transition-colors"
                      >
                        <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span className="hidden sm:inline">Réouvrir</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleStatusChange('ARCHIVED')}
                      className="p-1.5 hover:bg-muted/50 rounded-lg transition-colors"
                      title="Archiver"
                    >
                      <Archive className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <MessageCircle className="w-12 h-12 text-muted-foreground/30 mb-4" />
                      <p className="text-muted-foreground">Aucun message</p>
                    </div>
                  ) : (
                    <>
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={cn(
                            'flex',
                            message.isFromAdmin ? 'justify-end' : 'justify-start'
                          )}
                        >
                          <div
                            className={cn(
                              'max-w-[85%] sm:max-w-[80%] rounded-2xl px-3 sm:px-4 py-2 sm:py-3',
                              message.isFromAdmin
                                ? 'bg-primary text-primary-foreground rounded-tr-md'
                                : 'bg-muted/50 rounded-tl-md'
                            )}
                          >
                            {!message.isFromAdmin && (
                              <p className="text-[10px] sm:text-xs font-medium text-primary mb-1">
                                {selectedConversation.restaurant?.name}
                              </p>
                            )}
                            {getImageSrc(message) && (
                              <img
                                src={getImageSrc(message)}
                                alt="Image"
                                className="max-w-full rounded-lg mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() => window.open(getImageSrc(message), '_blank')}
                              />
                            )}
                            {message.content && (
                              <p className="text-xs sm:text-sm whitespace-pre-wrap">{message.content}</p>
                            )}
                            <p
                              className={cn(
                                'text-[9px] sm:text-[10px] mt-1',
                                message.isFromAdmin ? 'text-primary-foreground/70' : 'text-muted-foreground'
                              )}
                            >
                              {formatDate(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      ))}

                      {/* Typing indicator */}
                      {isTyping && (
                        <div className="flex justify-start">
                          <div className="bg-muted/50 rounded-2xl px-3 sm:px-4 py-2 sm:py-3 rounded-tl-md">
                            <p className="text-[10px] sm:text-xs font-medium text-primary mb-1">
                              {selectedConversation.restaurant?.name}
                            </p>
                            <div className="flex gap-1">
                              <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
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
                  <div className="px-3 sm:px-4 pb-2">
                    <div className="relative inline-block">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="max-h-24 sm:max-h-32 rounded-lg"
                      />
                      <button
                        onClick={removeImage}
                        className="absolute -top-2 -right-2 w-5 h-5 sm:w-6 sm:h-6 bg-destructive text-white rounded-full flex items-center justify-center hover:bg-destructive/90 transition-colors"
                      >
                        <X className="w-3 h-3 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Input */}
                <form onSubmit={handleSendMessage} className="p-3 sm:p-4 border-t border-border flex gap-2">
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
                    className="p-2 sm:p-3 hover:bg-muted/50 rounded-lg sm:rounded-xl transition-colors disabled:opacity-50"
                  >
                    <Image className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                  </button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Écrivez votre réponse..."
                    disabled={sending}
                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 bg-muted/50 border border-border rounded-lg sm:rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={(!newMessage.trim() && !selectedImage) || sending}
                    className="px-3 sm:px-4 py-2 sm:py-3 bg-primary text-primary-foreground rounded-lg sm:rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 sm:mb-6">
                  <MessageCircle className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold mb-2">Centre de messagerie</h3>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Sélectionnez une conversation pour répondre aux messages des restaurants.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminMessagingPage;
