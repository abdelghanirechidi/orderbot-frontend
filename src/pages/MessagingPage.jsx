import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  MessageCircle,
  RefreshCw,
  HelpCircle,
  Image,
  X,
  Loader2,
  ArrowLeft,
  MoreVertical,
  Phone,
  Video,
  Paperclip,
  Smile,
  Check,
  CheckCheck
} from 'lucide-react';
import { Button } from '../components/ui/button';
import * as messagingApi from '../api/messaging';
import useAuthStore from '../stores/authStore';
import useMessagingStore from '../stores/messagingStore';
import { cn } from '../utils/cn';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = API_URL.replace('/api', '');

const MessagingPage = () => {
  const { restaurant, token } = useAuthStore();
  const { resetUnread } = useMessagingStore();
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
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchConversation();

    // Setup Socket.io connection
    const socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Socket connected for messaging');
      setIsConnected(true);
      // Notify we're online
      socket.emit('user_online', { restaurantId: restaurant?.id });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('new_admin_message', (data) => {
      if (data.conversationId === conversation?.id || !conversation) {
        setMessages(prev => [...prev, data.message]);
        setIsAdminTyping(false);
      }
    });

    socket.on('admin_typing', (data) => {
      if (data.conversationId === conversation?.id || !conversation) {
        setIsAdminTyping(true);
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => setIsAdminTyping(false), 3000);
      }
    });

    socket.on('admin_online_status', (data) => {
      setIsAdminOnline(data.isOnline);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
      setIsConnected(false);
    });

    socketRef.current = socket;

    // Check admin online status periodically
    const statusInterval = setInterval(() => {
      socket.emit('check_admin_status');
    }, 30000);

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      clearInterval(statusInterval);
      socket.disconnect();
    };
  }, [token, restaurant?.id]);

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
      console.error('Failed to fetch conversation:', err);
      setError('Impossible de charger la conversation');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("L'image ne doit pas depasser 5 Mo");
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
    if ((!newMessage.trim() && !selectedImage) || sending) return;

    setSending(true);
    try {
      const result = await messagingApi.sendMessage(newMessage.trim(), selectedImage);
      setMessages(prev => [...prev, result]);
      setNewMessage('');
      removeImage();
      setError(null);
    } catch (err) {
      console.error('Failed to send message:', err);
      setError("Impossible d'envoyer le message");
    } finally {
      setSending(false);
    }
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

  // Get image source - supports both imageData (base64) and imageUrl (legacy)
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

  const groupedMessages = groupMessagesByDate(messages);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <MessageCircle className="w-8 h-8 text-primary animate-pulse" />
          </div>
          <div className="absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        </div>
        <p className="mt-4 text-muted-foreground">Chargement de la conversation...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] lg:h-[calc(100vh-140px)] bg-background -mx-4 sm:-mx-6 lg:mx-0">
      {/* Header - Mobile optimized */}
      <div className="flex items-center gap-3 px-4 py-3 bg-card border-b border-border sticky top-0 z-10">
        {/* Back button for mobile */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden -ml-2"
          onClick={() => window.history.back()}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        {/* Avatar with online status */}
        <div className="relative">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
            <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
          </div>
          <span
            className={cn(
              'absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card transition-colors',
              isAdminOnline ? 'bg-emerald-500' : 'bg-gray-400'
            )}
          />
        </div>

        {/* Contact info */}
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-sm sm:text-base truncate">Support OrderBot</h2>
          <p className="text-xs text-muted-foreground">
            {isAdminTyping ? (
              <span className="text-primary">En train d'ecrire...</span>
            ) : isAdminOnline ? (
              <span className="text-emerald-500">En ligne</span>
            ) : (
              <span>Hors ligne</span>
            )}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:flex"
            onClick={fetchConversation}
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </Button>
          <Button variant="ghost" size="icon" className="sm:hidden" onClick={fetchConversation}>
            <MoreVertical className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Connection status bar */}
      {!isConnected && (
        <div className="px-4 py-2 bg-yellow-500/10 border-b border-yellow-500/20">
          <p className="text-xs text-yellow-600 dark:text-yellow-400 text-center flex items-center justify-center gap-2">
            <Loader2 className="w-3 h-3 animate-spin" />
            Reconnexion en cours...
          </p>
        </div>
      )}

      {/* Messages area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 space-y-1 bg-muted/30"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <MessageCircle className="w-10 h-10 text-primary" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Bienvenue sur le support</h3>
            <p className="text-muted-foreground text-sm max-w-xs">
              Vous avez une question ou besoin d'aide ? Envoyez-nous un message et notre equipe vous repondra rapidement.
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
                    isFromAdmin ? 'justify-start' : 'justify-end'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[85%] sm:max-w-[75%] lg:max-w-[65%] rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5',
                      isFromAdmin
                        ? 'bg-card border border-border rounded-bl-md'
                        : 'bg-primary text-primary-foreground rounded-br-md'
                    )}
                  >
                    {isFromAdmin && (
                      <p className="text-[10px] sm:text-xs font-medium text-primary mb-1">
                        Support OrderBot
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
                      <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                    )}

                    <div className={cn(
                      'flex items-center gap-1 mt-1',
                      isFromAdmin ? 'justify-start' : 'justify-end'
                    )}>
                      <span
                        className={cn(
                          'text-[10px]',
                          isFromAdmin ? 'text-muted-foreground' : 'text-primary-foreground/70'
                        )}
                      >
                        {formatTime(message.createdAt)}
                      </span>
                      {!isFromAdmin && (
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
            {isAdminTyping && (
              <div className="flex justify-start mb-1">
                <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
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

      {/* Error message */}
      {error && (
        <div className="mx-3 sm:mx-4 mb-2 p-3 bg-destructive/10 text-destructive text-sm rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="p-1 hover:bg-destructive/20 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Image preview */}
      {imagePreview && (
        <div className="mx-3 sm:mx-4 mb-2">
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="max-h-24 sm:max-h-32 rounded-xl border border-border"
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

      {/* Input area - Mobile optimized */}
      <div className="px-3 sm:px-4 py-3 bg-card border-t border-border">
        {conversation?.status === 'CLOSED' && (
          <p className="text-xs text-center text-muted-foreground mb-2 py-1 px-3 bg-yellow-500/10 rounded-lg">
            Ce ticket est ferme. Envoyez un message pour le reouvrir.
          </p>
        )}

        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageSelect}
            accept="image/*"
            className="hidden"
          />

          {/* Attachment button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10 sm:h-11 sm:w-11 rounded-full text-muted-foreground hover:text-foreground"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending}
          >
            <Paperclip className="w-5 h-5" />
          </Button>

          {/* Message input */}
          <div className="flex-1 relative">
            <textarea
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
              placeholder="Ecrivez votre message..."
              disabled={sending}
              rows={1}
              className={cn(
                "w-full px-4 py-2.5 bg-muted/50 border border-border rounded-2xl text-sm resize-none",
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
          </div>

          {/* Send button */}
          <Button
            type="submit"
            size="icon"
            disabled={(!newMessage.trim() && !selectedImage) || sending}
            className="shrink-0 h-10 w-10 sm:h-11 sm:w-11 rounded-full"
          >
            {sending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default MessagingPage;
