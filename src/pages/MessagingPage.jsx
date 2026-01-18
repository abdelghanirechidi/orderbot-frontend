import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, RefreshCw, HelpCircle, Image, X, Loader2 } from 'lucide-react';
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
  const { resetUnread, incrementUnread } = useMessagingStore();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    fetchConversation();

    // Setup Socket.io connection
    const socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Socket connected for messaging');
    });

    socket.on('new_admin_message', (data) => {
      if (data.conversationId === conversation?.id || !conversation) {
        setMessages(prev => [...prev, data.message]);
        setIsTyping(false);
      }
    });

    socket.on('admin_typing', (data) => {
      if (data.conversationId === conversation?.id || !conversation) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [token]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const fetchConversation = async () => {
    try {
      const data = await messagingApi.getConversation();
      setConversation(data);
      setMessages(data.messages || []);
      setError(null);
      // Reset unread count when opening the conversation
      resetUnread();
    } catch (err) {
      console.error('Failed to fetch conversation:', err);
      setError('Impossible de charger la conversation');
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('L\'image ne doit pas dépasser 5 Mo');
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
      setError('Impossible d\'envoyer le message');
    } finally {
      setSending(false);
    }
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="mt-4 text-muted-foreground">Chargement de la conversation...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-180px)]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <HelpCircle className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold">Support OrderBot</h2>
            <p className="text-xs text-muted-foreground">
              {conversation?.status === 'CLOSED' ? (
                <span className="text-yellow-500">Ticket fermé</span>
              ) : (
                'Contactez notre équipe'
              )}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={fetchConversation}>
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <MessageCircle className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-semibold mb-2">Bienvenue sur le support</h3>
            <p className="text-muted-foreground text-sm max-w-xs">
              Vous avez une question ou besoin d'aide ? Envoyez-nous un message et notre équipe vous répondra rapidement.
            </p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex',
                  message.isFromAdmin ? 'justify-start' : 'justify-end'
                )}
              >
                <div
                  className={cn(
                    'max-w-[80%] rounded-2xl px-4 py-3',
                    message.isFromAdmin
                      ? 'bg-muted/50 rounded-tl-md'
                      : 'bg-primary text-primary-foreground rounded-tr-md'
                  )}
                >
                  {message.isFromAdmin && (
                    <p className="text-xs font-medium text-primary mb-1">Support OrderBot</p>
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
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  )}
                  <p
                    className={cn(
                      'text-[10px] mt-1',
                      message.isFromAdmin ? 'text-muted-foreground' : 'text-primary-foreground/70'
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
                <div className="bg-muted/50 rounded-2xl px-4 py-3 rounded-tl-md">
                  <p className="text-xs font-medium text-primary mb-1">Support OrderBot</p>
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

      {/* Error message */}
      {error && (
        <div className="mt-2 p-3 bg-destructive/10 text-destructive text-sm rounded-xl">
          {error}
        </div>
      )}

      {/* Image preview */}
      {imagePreview && (
        <div className="mt-2 relative inline-block">
          <img
            src={imagePreview}
            alt="Preview"
            className="max-h-32 rounded-lg"
          />
          <button
            onClick={removeImage}
            className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-white rounded-full flex items-center justify-center hover:bg-destructive/90 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageSelect}
          accept="image/*"
          className="hidden"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => fileInputRef.current?.click()}
          disabled={sending}
        >
          <Image className="w-4 h-4" />
        </Button>
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Écrivez votre message..."
          disabled={sending || conversation?.status === 'CLOSED'}
          className="flex-1 px-4 py-3 bg-muted/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent disabled:opacity-50"
        />
        <Button
          type="submit"
          disabled={(!newMessage.trim() && !selectedImage) || sending || conversation?.status === 'CLOSED'}
          className="px-4"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </form>

      {conversation?.status === 'CLOSED' && (
        <p className="mt-2 text-xs text-center text-muted-foreground">
          Ce ticket est fermé. Envoyez un message pour le réouvrir.
        </p>
      )}
    </div>
  );
};

export default MessagingPage;
