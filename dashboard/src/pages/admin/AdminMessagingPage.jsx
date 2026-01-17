import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  ArrowLeft,
  RefreshCw,
  Store,
  Clock,
  CheckCircle,
  XCircle,
  Archive,
  ChevronRight,
  Shield,
  LogOut,
  Search,
} from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import * as adminApi from '../../api/admin';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const ConversationItem = ({ conversation, isSelected, onClick }) => {
  const hasUnread = conversation.unreadCount > 0;

  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 p-4 cursor-pointer transition-colors border-b border-border/50',
        isSelected ? 'bg-primary/10' : 'hover:bg-muted/30',
        hasUnread && 'bg-primary/5'
      )}
    >
      <div className="w-10 h-10 bg-gradient-to-br from-primary to-orange-400 rounded-xl flex items-center justify-center text-white font-bold shrink-0">
        {conversation.restaurant?.name?.charAt(0) || '?'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className={cn('font-medium truncate', hasUnread && 'text-primary')}>
            {conversation.restaurant?.name || 'Restaurant'}
          </p>
          {hasUnread && (
            <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full">
              {conversation.unreadCount}
            </span>
          )}
        </div>
        {conversation.lastMessage && (
          <p className="text-sm text-muted-foreground truncate mt-0.5">
            {conversation.lastMessage.isFromAdmin ? 'Vous: ' : ''}
            {conversation.lastMessage.content}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <span className={cn(
            'text-[10px] px-1.5 py-0.5 rounded',
            conversation.status === 'OPEN' ? 'bg-emerald-500/10 text-emerald-400' :
            conversation.status === 'CLOSED' ? 'bg-red-500/10 text-red-400' :
            'bg-gray-500/10 text-gray-400'
          )}>
            {conversation.status === 'OPEN' ? 'Ouvert' :
             conversation.status === 'CLOSED' ? 'Fermé' : 'Archivé'}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {formatRelativeTime(conversation.lastMessageAt)}
          </span>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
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
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchConversationDetails(selectedConversation.id);
    }
  }, [selectedConversation?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
      // Update the conversation in the list to mark as read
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

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending || !selectedConversation) return;

    setSending(true);
    try {
      const message = await adminApi.sendAdminMessage(selectedConversation.id, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      // Update last message in conversations list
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

  const filteredConversations = conversations.filter(c =>
    c.restaurant?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin')}
                className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="font-bold">Messages</h1>
                  <p className="text-xs text-muted-foreground">
                    {totalUnread > 0 ? `${totalUnread} non lu(s)` : 'Tous les messages lus'}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchConversations}
                className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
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
        <div className="flex h-[calc(100vh-64px)]">
          {/* Conversations list */}
          <div className={cn(
            'w-full md:w-96 border-r border-border flex flex-col',
            selectedConversation && 'hidden md:flex'
          )}>
            {/* Search */}
            <div className="p-4 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Rechercher un restaurant..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-muted/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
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
                  <p className="text-muted-foreground">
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
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSelectedConversation(null)}
                      className="p-2 rounded-xl hover:bg-muted/50 transition-colors md:hidden"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-orange-400 rounded-xl flex items-center justify-center text-white font-bold">
                      {selectedConversation.restaurant?.name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <p className="font-semibold">{selectedConversation.restaurant?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {selectedConversation.restaurant?.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedConversation.status === 'OPEN' ? (
                      <>
                        <button
                          onClick={() => handleStatusChange('CLOSED')}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 text-red-400 rounded-lg text-sm hover:bg-red-500/20 transition-colors"
                        >
                          <XCircle className="w-4 h-4" />
                          <span className="hidden sm:inline">Fermer</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleStatusChange('OPEN')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg text-sm hover:bg-emerald-500/20 transition-colors"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Réouvrir</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleStatusChange('ARCHIVED')}
                      className="p-1.5 hover:bg-muted/50 rounded-lg transition-colors"
                      title="Archiver"
                    >
                      <Archive className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <MessageCircle className="w-12 h-12 text-muted-foreground/30 mb-4" />
                      <p className="text-muted-foreground">Aucun message</p>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={cn(
                          'flex',
                          message.isFromAdmin ? 'justify-end' : 'justify-start'
                        )}
                      >
                        <div
                          className={cn(
                            'max-w-[80%] rounded-2xl px-4 py-3',
                            message.isFromAdmin
                              ? 'bg-primary text-primary-foreground rounded-tr-md'
                              : 'bg-muted/50 rounded-tl-md'
                          )}
                        >
                          {!message.isFromAdmin && (
                            <p className="text-xs font-medium text-primary mb-1">
                              {selectedConversation.restaurant?.name}
                            </p>
                          )}
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          <p
                            className={cn(
                              'text-[10px] mt-1',
                              message.isFromAdmin ? 'text-primary-foreground/70' : 'text-muted-foreground'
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

                {/* Input */}
                <form onSubmit={handleSendMessage} className="p-4 border-t border-border flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Écrivez votre réponse..."
                    disabled={sending}
                    className="flex-1 px-4 py-3 bg-muted/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || sending}
                    className="px-4 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sending ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                  <MessageCircle className="w-10 h-10 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Centre de messagerie</h3>
                <p className="text-muted-foreground max-w-sm">
                  Sélectionnez une conversation dans la liste pour répondre aux messages des restaurants.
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
