import { useEffect, useRef, useState } from 'react';
import {
  Phone, PhoneOff, Mic, MicOff, Loader2, AlertCircle, Minimize2,
  MessageSquare, Tag, ExternalLink, Signal, SignalHigh, SignalLow, SignalMedium,
  Clock, TrendingUp, Calendar, Save
} from 'lucide-react';
import { cn } from '../../utils/cn';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Call quality indicator
const CallQuality = ({ quality = 'good' }) => {
  const configs = {
    excellent: { icon: SignalHigh, color: 'text-emerald-500', label: 'Excellente' },
    good: { icon: Signal, color: 'text-green-500', label: 'Bonne' },
    medium: { icon: SignalMedium, color: 'text-amber-500', label: 'Moyenne' },
    poor: { icon: SignalLow, color: 'text-red-500', label: 'Faible' }
  };

  const config = configs[quality] || configs.good;
  const Icon = config.icon;

  return (
    <div className="flex items-center gap-1.5 text-xs">
      <Icon className={cn("w-3.5 h-3.5", config.color)} />
      <span className="text-muted-foreground font-medium">{config.label}</span>
    </div>
  );
};

// Call tag chip
const CallTag = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={cn(
      "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
      "border hover:scale-105 active:scale-95",
      active
        ? "bg-primary text-primary-foreground border-primary shadow-sm"
        : "bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
    )}
  >
    {label}
  </button>
);

const VoiceCallModal = ({
  callState,
  isMuted,
  error,
  remoteUser,
  remoteStream,
  onEndCall,
  onToggleMute,
  onQuickAction,
}) => {
  const audioRef = useRef(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callNotes, setCallNotes] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [noteSaved, setNoteSaved] = useState(false);
  const [callContext, setCallContext] = useState(null);
  const [loadingContext, setLoadingContext] = useState(false);

  // Available tags
  const availableTags = [
    'Urgent',
    'Bug',
    'Question',
    'Feedback',
    'Fonctionnalité'
  ];

  // Toggle tag selection
  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  // Handle end call - pass notes and tags to be saved in DB
  const handleEndCall = () => {
    onEndCall(callNotes || null, selectedTags.length > 0 ? selectedTags : null);
    setCallNotes('');
    setSelectedTags([]);
    setCallContext(null);
  };

  // Fetch call context (admin calling restaurant)
  useEffect(() => {
    const fetchCallContext = async () => {
      if (callState === 'connected' && remoteUser?.restaurantId) {
        setLoadingContext(true);
        try {
          const token = localStorage.getItem('admin_token');
          const response = await axios.get(
            `${API_URL}/admin/restaurants/${remoteUser.restaurantId}/call-context`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setCallContext(response.data);
        } catch (error) {
          console.error('Failed to fetch call context:', error);
        } finally {
          setLoadingContext(false);
        }
      }
    };

    fetchCallContext();
  }, [callState, remoteUser?.restaurantId]);

  // Play remote audio stream - depends on remoteStream STATE for proper reactivity
  useEffect(() => {
    if (audioRef.current && remoteStream) {
      console.log('[Audio] Attaching remote stream to audio element');
      audioRef.current.srcObject = remoteStream;
      audioRef.current.play().catch(err => {
        console.error('[Audio] Failed to play:', err);
      });
    }
  }, [remoteStream]);

  // Call duration timer
  useEffect(() => {
    if (callState === 'connected') {
      const interval = setInterval(() => {
        setCallDuration(d => d + 1);
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setCallDuration(0);
    }
  }, [callState]);

  // Reset notes when a new call starts
  useEffect(() => {
    if (callState === 'ringing' || callState === 'initiating') {
      setCallNotes('');
      setSelectedTags([]);
      setCallContext(null);
      setNoteSaved(false);
    }
  }, [callState]);

  if (callState === 'idle' && !error) return null;

  const isConnected = callState === 'connected';
  const isRinging = callState === 'ringing' || callState === 'initiating';
  const isConnecting = callState === 'connecting';

  // Audio element is always mounted outside conditional rendering to prevent
  // stream interruption when toggling between minimized and full modal views
  return (
    <>
      <audio ref={audioRef} autoPlay playsInline style={{ display: 'none' }} />

      {/* Minimized floating widget */}
      {isMinimized ? (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className="bg-background border-2 border-border rounded-2xl shadow-2xl w-80 overflow-hidden">
            <div className={cn(
              "h-1 w-full",
              isConnected && "bg-emerald-500",
              isRinging && "bg-blue-500 animate-pulse",
              isConnecting && "bg-amber-500"
            )} />

            <div className="p-4 flex items-center gap-3">
              <button
                onClick={() => setIsMinimized(false)}
                className="flex-shrink-0 w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <Phone className="w-4 h-4 text-foreground" />
              </button>

              <button
                onClick={() => setIsMinimized(false)}
                className="flex-1 min-w-0 text-left"
              >
                <p className="text-sm font-semibold text-foreground truncate">
                  {remoteUser?.restaurantName || 'Support Admin'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isConnected ? <CallDuration duration={callDuration} /> : 'En cours...'}
                </p>
              </button>

              <div className="flex items-center gap-1.5">
                {isConnected && (
                  <button
                    onClick={onToggleMute}
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                      isMuted ? "bg-red-500/10 text-red-500" : "bg-muted text-foreground hover:bg-muted/80"
                    )}
                  >
                    {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  onClick={handleEndCall}
                  className="w-8 h-8 rounded-lg bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
      /* Full modal */
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl bg-background rounded-2xl shadow-2xl border border-border overflow-hidden animate-in zoom-in-95 fade-in duration-200">

        {/* Header */}
        <div className="relative border-b border-border bg-muted/30 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-lg font-semibold text-foreground">
              {isConnected ? 'Appel en cours' : isRinging ? 'Appel sortant' : 'Connexion'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <CallQuality quality="good" />
            <button
              onClick={() => setIsMinimized(true)}
              className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              title="Réduire"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main content area */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">

          {/* Contact info */}
          <div className="flex items-center gap-4 pb-6 border-b border-border">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground font-bold text-xl border border-border">
              {(remoteUser?.restaurantName || 'SA')[0]}
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-bold text-foreground">
                {remoteUser?.restaurantName || 'Support Admin'}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium",
                  isConnected && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                  isRinging && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                  isConnecting && "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                )}>
                  {isConnected ? (
                    <>
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Connecté
                    </>
                  ) : isRinging ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Sonnerie...
                    </>
                  ) : (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Connexion...
                    </>
                  )}
                </span>

                {isConnected && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <CallDuration duration={callDuration} />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Error display */}
          {error && (
            <div className="flex items-start gap-3 p-4 bg-red-500/5 border border-red-500/20 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
                {error.includes('offline') && (
                  <p className="text-xs text-red-500/70 mt-1">
                    Le support n'est pas disponible. Réessayez dans quelques instants.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Context info - admin calling restaurant */}
          {isConnected && remoteUser?.restaurantId && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {loadingContext ? (
                <div className="col-span-1 sm:col-span-3 flex items-center justify-center py-6">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : callContext ? (
                <>
                  <div className="p-3 bg-muted/50 rounded-lg border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-medium">Commandes</span>
                    </div>
                    <p className="text-lg font-bold text-foreground">{callContext.ordersToday || 0}</p>
                    <p className="text-xs text-muted-foreground">Aujourd'hui</p>
                  </div>

                  <div className="p-3 bg-muted/50 rounded-lg border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-medium">Abonnement</span>
                    </div>
                    {callContext.subscription ? (
                      <>
                        <p className="text-lg font-bold text-foreground">{callContext.subscription.planName}</p>
                        <p className={cn(
                          "text-xs font-medium",
                          callContext.subscription.isActive
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        )}>
                          {callContext.subscription.isActive ? 'Actif' : 'Inactif'}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-lg font-bold text-foreground">Aucun</p>
                        <p className="text-xs text-muted-foreground">-</p>
                      </>
                    )}
                  </div>

                  <div className="p-3 bg-muted/50 rounded-lg border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-medium">Dernier appel</span>
                    </div>
                    {callContext.lastCall ? (
                      <>
                        <p className="text-sm font-semibold text-foreground">{callContext.lastCall.timeAgo}</p>
                        <p className="text-xs text-muted-foreground">{callContext.lastCall.duration}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-foreground">Jamais</p>
                        <p className="text-xs text-muted-foreground">-</p>
                      </>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* Call notes */}
          {isConnected && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Notes d'appel</label>
                {noteSaved && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Save className="w-3 h-3" />
                    Sauvegardé
                  </span>
                )}
              </div>
              <textarea
                value={callNotes}
                onChange={(e) => setCallNotes(e.target.value)}
                placeholder="Prendre des notes pendant l'appel..."
                className="w-full h-24 px-3 py-2 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>
          )}

          {/* Call tags */}
          {isConnected && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Tags</label>
              <div className="flex flex-wrap gap-2">
                {availableTags.map(tag => (
                  <CallTag
                    key={tag}
                    label={tag}
                    active={selectedTags.includes(tag)}
                    onClick={() => toggleTag(tag)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Quick actions - admin calling restaurant */}
          {isConnected && remoteUser?.restaurantId && onQuickAction && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Actions rapides</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => onQuickAction('conversation', remoteUser)}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 bg-muted hover:bg-muted/80 border border-border rounded-lg text-xs font-medium text-foreground transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Conversation
                </button>
                <button
                  onClick={() => {
                    if (!selectedTags.includes('Urgent')) {
                      setSelectedTags(prev => [...prev, 'Urgent']);
                    }
                    setNoteSaved(true);
                    setTimeout(() => setNoteSaved(false), 2000);
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 px-3 py-2.5 border rounded-lg text-xs font-medium transition-colors",
                    selectedTags.includes('Urgent')
                      ? "bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400"
                      : "bg-muted hover:bg-muted/80 border-border text-foreground"
                  )}
                >
                  <Tag className="w-3.5 h-3.5" />
                  {selectedTags.includes('Urgent') ? 'Marqué urgent' : 'Ticket urgent'}
                </button>
                <button
                  onClick={() => onQuickAction('restaurant', remoteUser)}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 bg-muted hover:bg-muted/80 border border-border rounded-lg text-xs font-medium text-foreground transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Restaurant
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer controls */}
        <div className="border-t border-border bg-muted/30 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isConnected && (
                <button
                  onClick={onToggleMute}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all",
                    isMuted
                      ? "bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                      : "bg-muted text-foreground hover:bg-muted/80 border border-border"
                  )}
                >
                  {isMuted ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Micro coupé</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Micro actif</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <button
              onClick={handleEndCall}
              className="flex items-center gap-2 px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold text-sm transition-colors shadow-lg shadow-red-500/20"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Raccrocher</span>
            </button>
          </div>
        </div>

      </div>
    </div>
      )}
    </>
  );
};

// Call duration component
const CallDuration = ({ duration }) => {
  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  return (
    <span className="font-mono text-xs tabular-nums">
      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
    </span>
  );
};

export default VoiceCallModal;
