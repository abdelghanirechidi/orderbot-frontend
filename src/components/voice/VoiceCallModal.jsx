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
      /* Full modal - compact design */
      <div className="fixed inset-0 z-50 flex items-center justify-center vcm-overlay">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={handleEndCall} />

        <div className="relative z-10 w-full max-w-[420px] mx-3 sm:mx-4 vcm-card">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-card/90 backdrop-blur-2xl border border-white/[0.06] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.5)]">
            {/* Ambient glows */}
            <div className="absolute top-0 left-1/4 w-48 h-24 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-40 h-20 bg-primary/8 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="relative border-b border-white/[0.06]">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/[0.06] via-primary/[0.04] to-emerald-500/[0.06]" />
              <div className="relative flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shrink-0",
                    isConnected ? "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/20" :
                    isRinging ? "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/20" :
                    "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/20"
                  )}>
                    <Phone className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-foreground leading-tight truncate">
                      {isConnected ? 'Appel en cours' : isRinging ? 'Appel sortant' : 'Connexion'}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {isConnected && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 vcm-live-dot" />}
                      {!isConnected && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
                      <span className="text-[10px] sm:text-[11px] text-muted-foreground font-mono tabular-nums">
                        {isConnected ? <CallDuration duration={callDuration} /> : isRinging ? 'Sonnerie...' : 'Connexion...'}
                      </span>
                      <CallQuality quality="good" />
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-2 rounded-xl hover:bg-white/[0.06] text-muted-foreground hover:text-foreground transition-all shrink-0"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Contact + content */}
            <div className="p-4 sm:p-5 space-y-3 max-h-[65vh] overflow-y-auto scrollbar-thin">
              {/* Contact card */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.04]">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-bold text-base shadow-lg shadow-primary/20 shrink-0">
                  {(remoteUser?.restaurantName || 'SA')[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{remoteUser?.restaurantName || 'Support Admin'}</p>
                  <span className={cn(
                    "inline-flex items-center gap-1 text-[10px] font-semibold mt-0.5",
                    isConnected ? "text-emerald-400" : isRinging ? "text-blue-400" : "text-amber-400"
                  )}>
                    {isConnected ? 'Connecte' : isRinging ? 'En attente...' : 'Connexion...'}
                  </span>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2.5 p-2.5 bg-red-500/[0.08] border border-red-500/15 rounded-xl">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <p className="text-[11px] sm:text-xs text-red-400 font-medium">{error}</p>
                </div>
              )}

              {/* Context info - compact row */}
              {isConnected && remoteUser?.restaurantId && (
                <div className="grid grid-cols-3 gap-2">
                  {loadingContext ? (
                    <div className="col-span-3 flex items-center justify-center py-4">
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : callContext ? (
                    <>
                      <div className="p-2.5 bg-white/[0.03] border border-white/[0.04] rounded-xl text-center">
                        <p className="text-base font-bold">{callContext.ordersToday || 0}</p>
                        <p className="text-[9px] text-muted-foreground mt-0.5">Commandes</p>
                      </div>
                      <div className="p-2.5 bg-white/[0.03] border border-white/[0.04] rounded-xl text-center">
                        <p className="text-xs font-bold truncate">{callContext.subscription?.planName || '-'}</p>
                        <p className={cn("text-[9px] mt-0.5", callContext.subscription?.isActive ? "text-emerald-400" : "text-red-400")}>
                          {callContext.subscription ? (callContext.subscription.isActive ? 'Actif' : 'Inactif') : 'Aucun'}
                        </p>
                      </div>
                      <div className="p-2.5 bg-white/[0.03] border border-white/[0.04] rounded-xl text-center">
                        <p className="text-xs font-semibold truncate">{callContext.lastCall?.timeAgo || 'Jamais'}</p>
                        <p className="text-[9px] text-muted-foreground mt-0.5">Dernier appel</p>
                      </div>
                    </>
                  ) : null}
                </div>
              )}

              {/* Notes */}
              {isConnected && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Notes</label>
                    {noteSaved && (
                      <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                        <Save className="w-2.5 h-2.5" />
                        OK
                      </span>
                    )}
                  </div>
                  <textarea
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Prendre des notes..."
                    className="w-full h-16 px-3 py-2 bg-background/50 border border-white/[0.06] rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  />
                </div>
              )}

              {/* Tags - inline */}
              {isConnected && (
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all active:scale-95",
                        selectedTags.includes(tag)
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-white/[0.04] border border-white/[0.06] text-muted-foreground hover:text-foreground hover:bg-white/[0.08]"
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}

              {/* Quick actions - compact */}
              {isConnected && remoteUser?.restaurantId && onQuickAction && (
                <div className="flex gap-1.5">
                  <button
                    onClick={() => onQuickAction('conversation', remoteUser)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/[0.04] border border-white/[0.06] rounded-xl text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-all"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Chat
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
                      "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[10px] font-semibold transition-all",
                      selectedTags.includes('Urgent')
                        ? "bg-red-500/10 border border-red-500/20 text-red-400"
                        : "bg-white/[0.04] border border-white/[0.06] text-muted-foreground hover:text-foreground hover:bg-white/[0.08]"
                    )}
                  >
                    <Tag className="w-3 h-3" />
                    Urgent
                  </button>
                  <button
                    onClick={() => onQuickAction('restaurant', remoteUser)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/[0.04] border border-white/[0.06] rounded-xl text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-all"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Fiche
                  </button>
                </div>
              )}
            </div>

            {/* Footer controls - compact */}
            <div className="relative border-t border-white/[0.06]">
              <div className="absolute inset-0 bg-gradient-to-t from-black/[0.03] to-transparent" />
              <div className="relative flex items-center justify-center gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4">
                {isConnected && (
                  <button
                    onClick={onToggleMute}
                    className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90",
                      isMuted
                        ? "bg-red-500/15 text-red-400 border border-red-500/20 hover:bg-red-500/25 shadow-lg shadow-red-500/5"
                        : "bg-white/[0.06] text-foreground border border-white/[0.08] hover:bg-white/[0.1]"
                    )}
                  >
                    {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                )}
                <button
                  onClick={handleEndCall}
                  className="w-14 h-11 rounded-xl bg-gradient-to-br from-red-500 to-red-600 text-white flex items-center justify-center hover:from-red-400 hover:to-red-500 transition-all duration-200 shadow-xl shadow-red-500/25 active:scale-90"
                >
                  <PhoneOff className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          .vcm-overlay { animation: vcmFade 0.3s ease-out; }
          .vcm-card { animation: vcmUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
          .vcm-live-dot { animation: vcmPulse 2s ease-in-out infinite; }
          @keyframes vcmFade { from { opacity: 0; } to { opacity: 1; } }
          @keyframes vcmUp { from { opacity: 0; transform: translateY(24px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
          @keyframes vcmPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        `}</style>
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
