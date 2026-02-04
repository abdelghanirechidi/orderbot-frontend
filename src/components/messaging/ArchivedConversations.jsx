import { useState, useEffect } from 'react';
import {
  Archive,
  Download,
  Clock,
  MessageCircle,
  Loader2,
  FileText,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import * as messagingApi from '../../api/messaging';
import { cn } from '../../utils/cn';

const ArchivedConversations = ({ onClose }) => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchArchivedConversations();
  }, []);

  const fetchArchivedConversations = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await messagingApi.getArchivedConversations();
      setConversations(data || []);
    } catch (err) {
      console.error('Failed to fetch archived conversations:', err);
      setError('Erreur lors du chargement des archives');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (conversationId, index) => {
    try {
      setDownloadingId(conversationId);
      const blob = await messagingApi.downloadConversationPDF(conversationId);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `conversation-${conversationId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      alert('Erreur lors du téléchargement du PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const calculateTimeRemaining = (archivedAt) => {
    const archived = new Date(archivedAt);
    const expiresAt = new Date(archived.getTime() + (14 * 24 * 60 * 60 * 1000)); // 14 days
    const now = new Date();
    const remaining = expiresAt - now;

    if (remaining <= 0) return { text: 'Expiré', color: 'text-red-500', days: 0 };

    const days = Math.floor(remaining / (24 * 60 * 60 * 1000));
    const hours = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

    if (days > 0) {
      return {
        text: `${days}j ${hours}h restants`,
        color: days > 3 ? 'text-green-500' : days > 1 ? 'text-amber-500' : 'text-red-500',
        days,
      };
    }

    return {
      text: `${hours}h restants`,
      color: 'text-red-500',
      days: 0,
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center px-6">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h3 className="font-semibold text-lg mb-2">{error}</h3>
        <button
          onClick={fetchArchivedConversations}
          className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center px-6">
        <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <Archive className="w-10 h-10 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-2">Aucune conversation archivée</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Les conversations résolues par le support sont automatiquement archivées pendant 14 jours avant suppression.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold">Conversations archivées</h2>
          <p className="text-sm text-muted-foreground">
            {conversations.length} conversation{conversations.length > 1 ? 's' : ''} • Suppression automatique après 14 jours
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {conversations.map((conv, index) => {
          const timeRemaining = calculateTimeRemaining(conv.archivedAt);
          const lastMessage = conv.messages?.[0];

          return (
            <div
              key={conv.id}
              className="p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <MessageCircle className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium text-sm">
                      Conversation #{index + 1}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    Archivée le {new Date(conv.archivedAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className={cn("flex items-center gap-1 text-xs font-medium", timeRemaining.color)}>
                    <Clock className="w-3 h-3" />
                    {timeRemaining.text}
                  </div>
                  <button
                    onClick={() => handleDownloadPDF(conv.id, index)}
                    disabled={downloadingId === conv.id}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {downloadingId === conv.id ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Téléchargement...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3 h-3" />
                        <span>PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {lastMessage && (
                <div className="mt-3 pt-3 border-t border-border/50">
                  <div className="flex items-start gap-2">
                    <FileText className="w-3 h-3 text-muted-foreground mt-0.5" />
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {lastMessage.content || 'Image'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ArchivedConversations;
