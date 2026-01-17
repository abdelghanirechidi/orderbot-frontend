import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, ArrowLeft, RefreshCw, HelpCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import * as messagingApi from '../api/messaging';
import useAuthStore from '../stores/authStore';
import { cn } from '../utils/cn';

const MessagingPage = () => {
  const { restaurant } = useAuthStore();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversation();
    // Rafraîchir toutes les 10 secondes
    const interval = setInterval(fetchConversation, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversation = async () => {
    try {
      const data = await messagingApi.getConversation();
      setConversation(data.conversation);
      setMessages(data.conversation?.messages || []);
      setError(null);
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

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const result = await messagingApi.sendMessage(newMessage.trim());
      setMessages(prev => [...prev, result.message]);
      setNewMessage('');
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
            <p className="text-xs text-muted-foreground">Contactez notre équipe</p>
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
          messages.map((message) => (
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
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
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
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-2 p-3 bg-destructive/10 text-destructive text-sm rounded-xl">
          {error}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Écrivez votre message..."
          disabled={sending}
          className="flex-1 px-4 py-3 bg-muted/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent disabled:opacity-50"
        />
        <Button
          type="submit"
          disabled={!newMessage.trim() || sending}
          className="px-4"
        >
          {sending ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </form>
    </div>
  );
};

export default MessagingPage;
