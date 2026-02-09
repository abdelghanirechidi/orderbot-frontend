import { useState, useRef, useEffect } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  UserPlus,
  Users,
  Minimize2,
  Maximize2,
  LogOut,
  LogIn,
  Waves,
  Crown,
  Store,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { MAX_GROUP_PARTICIPANTS } from '../../utils/webrtcConfig';

// Web Audio API sound helpers
const playJoinSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + i * 0.12);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.12 + 0.03);
      gain.gain.linearRampToValueAtTime(0, now + i * 0.12 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.2);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {}
};

const playLeaveSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    [659.25, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + i * 0.12);
      gain.gain.linearRampToValueAtTime(0.15, now + i * 0.12 + 0.03);
      gain.gain.linearRampToValueAtTime(0, now + i * 0.12 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.2);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {}
};

const GroupCallModal = ({
  groupCallState,
  participants,
  isMuted,
  error,
  connectedAdmins = [],
  onlineRestaurants = [],
  onLeave,
  onToggleMute,
  onInvite,
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [events, setEvents] = useState([]);
  const audioRefs = useRef(new Map());
  const timerRef = useRef(null);
  const prevParticipantsRef = useRef([]);

  // Timer
  useEffect(() => {
    if (groupCallState === 'active') {
      setCallDuration(0);
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setCallDuration(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [groupCallState]);

  // Auto-open invite panel when group call starts with few participants
  useEffect(() => {
    if (groupCallState === 'active' && participants.length <= 2 && !isMinimized) {
      const timer = setTimeout(() => setShowInvite(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [groupCallState]);

  // Detect joins and leaves
  useEffect(() => {
    if (groupCallState !== 'active') {
      prevParticipantsRef.current = [];
      return;
    }

    const prevIds = new Set(prevParticipantsRef.current.map(p => p.socketId));
    const currIds = new Set(participants.map(p => p.socketId));

    if (prevParticipantsRef.current.length > 0) {
      participants.forEach(p => {
        if (!prevIds.has(p.socketId) && !p.isSelf) {
          playJoinSound();
          const eventId = `join-${p.socketId}-${Date.now()}`;
          setEvents(prev => [...prev, { type: 'join', name: p.name, id: eventId }]);
          setTimeout(() => {
            setEvents(prev => prev.filter(e => e.id !== eventId));
          }, 3000);
        }
      });

      prevParticipantsRef.current.forEach(p => {
        if (!currIds.has(p.socketId) && !p.isSelf) {
          playLeaveSound();
          const eventId = `leave-${p.socketId}-${Date.now()}`;
          setEvents(prev => [...prev, { type: 'leave', name: p.name, id: eventId }]);
          setTimeout(() => {
            setEvents(prev => prev.filter(e => e.id !== eventId));
          }, 3000);
        }
      });
    }

    prevParticipantsRef.current = [...participants];
  }, [participants, groupCallState]);

  // Attach remote streams to audio elements (programmatic for reliability)
  useEffect(() => {
    const currentIds = new Set();
    participants.forEach(p => {
      if (!p.isSelf && p.stream) {
        currentIds.add(p.socketId);
        let audioEl = audioRefs.current.get(p.socketId);
        if (!audioEl) {
          audioEl = document.createElement('audio');
          audioEl.id = `group-audio-${p.socketId}`;
          audioEl.autoplay = true;
          audioEl.playsInline = true;
          audioEl.style.display = 'none';
          document.body.appendChild(audioEl);
          audioRefs.current.set(p.socketId, audioEl);
        }
        if (audioEl.srcObject !== p.stream) {
          audioEl.srcObject = p.stream;
          audioEl.play().catch(err => console.warn('[GroupCall] Audio play failed:', err));
        }
      }
    });
    audioRefs.current.forEach((el, socketId) => {
      if (!currentIds.has(socketId)) {
        el.srcObject = null;
        el.remove();
        audioRefs.current.delete(socketId);
      }
    });
  }, [participants]);

  // Cleanup all audio elements on unmount
  useEffect(() => {
    return () => {
      audioRefs.current.forEach((el) => {
        el.srcObject = null;
        el.remove();
      });
      audioRefs.current.clear();
    };
  }, []);

  if (groupCallState === 'idle') return null;

  // Creating state
  if (groupCallState === 'creating') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center gc-fade-in">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
        <div className="relative z-10">
          <div className="relative overflow-hidden rounded-3xl bg-card/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] p-10 flex flex-col items-center gap-5">
            {/* Ambient glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-violet-500/15 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl" />

            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 flex items-center justify-center shadow-xl shadow-violet-500/25 gc-connecting-pulse">
                <Users className="w-9 h-9 text-white" />
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-lg bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/30 gc-dot-bounce">
                <Waves className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
            <div className="text-center relative">
              <h3 className="font-bold text-lg text-foreground">Connexion en cours</h3>
              <p className="text-sm text-muted-foreground mt-1">Initialisation de l'appel de groupe...</p>
            </div>
            {/* Loading dots */}
            <div className="flex gap-1.5">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-violet-400"
                  style={{ animation: `gcLoadDot 1.2s ease-in-out ${i * 0.2}s infinite` }}
                />
              ))}
            </div>
            <button
              onClick={onLeave}
              className="mt-1 px-5 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200"
            >
              Annuler
            </button>
          </div>
        </div>

        <style>{`
          .gc-fade-in { animation: gcFadeIn 0.3s ease-out; }
          .gc-connecting-pulse { animation: gcConnPulse 2s ease-in-out infinite; }
          .gc-dot-bounce { animation: gcDotBounce 2s ease-in-out infinite; }
          @keyframes gcFadeIn { from { opacity: 0; } to { opacity: 1; } }
          @keyframes gcConnPulse {
            0%, 100% { box-shadow: 0 20px 40px -10px rgba(139, 92, 246, 0.25); transform: scale(1); }
            50% { box-shadow: 0 20px 60px -10px rgba(139, 92, 246, 0.4); transform: scale(1.05); }
          }
          @keyframes gcDotBounce {
            0%, 100% { transform: scale(1) rotate(0deg); }
            50% { transform: scale(1.15) rotate(8deg); }
          }
          @keyframes gcLoadDot {
            0%, 100% { opacity: 0.3; transform: scale(0.8); }
            50% { opacity: 1; transform: scale(1.2); }
          }
        `}</style>
      </div>
    );
  }

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const avatarGradients = [
    'from-violet-500 to-indigo-600',
    'from-sky-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-orange-500 to-rose-500',
    'from-fuchsia-500 to-pink-600',
    'from-amber-500 to-orange-600',
  ];

  const avatarShadows = [
    'shadow-violet-500/25',
    'shadow-sky-500/25',
    'shadow-emerald-500/25',
    'shadow-orange-500/25',
    'shadow-fuchsia-500/25',
    'shadow-amber-500/25',
  ];

  const invitableAdmins = connectedAdmins.filter(
    ca => !participants.some(p => p.id === ca.id)
  );
  const invitableRestaurants = onlineRestaurants.filter(
    r => !participants.some(p => p.id === r.id && p.type === 'restaurant')
  );
  const hasInvitables = invitableAdmins.length > 0 || invitableRestaurants.length > 0;

  // Event toasts
  const eventToasts = events.length > 0 && (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2.5 pointer-events-none">
      {events.map(ev => (
        <div
          key={ev.id}
          className={cn(
            'flex items-center gap-2.5 px-4 py-2.5 rounded-2xl backdrop-blur-2xl border shadow-xl gc-toast-in',
            ev.type === 'join'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 shadow-emerald-500/5'
              : 'bg-red-500/10 border-red-500/20 text-red-400 shadow-red-500/5'
          )}
        >
          <div className={cn(
            'w-6 h-6 rounded-lg flex items-center justify-center',
            ev.type === 'join' ? 'bg-emerald-500/20' : 'bg-red-500/20'
          )}>
            {ev.type === 'join' ? <LogIn className="w-3 h-3" /> : <LogOut className="w-3 h-3" />}
          </div>
          <span className="text-xs font-semibold">
            {ev.name} {ev.type === 'join' ? 'a rejoint' : 'a quitté'}
          </span>
        </div>
      ))}
    </div>
  );

  // Minimized view - sleek floating pill
  if (isMinimized) {
    return (
      <>
        {eventToasts}
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 cursor-pointer gc-min-slide-up"
          onClick={() => setIsMinimized(false)}
        >
          <div className="relative overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
            {/* Glass bg */}
            <div className="absolute inset-0 bg-gradient-to-r from-violet-600/95 via-purple-600/95 to-indigo-600/95 backdrop-blur-2xl" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent" />

            <div className="relative flex items-center gap-2 sm:gap-3.5 px-3 sm:px-5 py-3 sm:py-3.5 max-w-[calc(100vw-2rem)] sm:min-w-[360px]">
              {/* Pulse indicator */}
              <div className="relative flex-shrink-0 flex items-center justify-center">
                <div className="absolute w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-white/10 gc-min-ring" />
                <Phone className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-white relative z-10" />
              </div>

              {/* Info - hidden on very small screens */}
              <div className="hidden xs:flex flex-col flex-shrink-0">
                <span className="text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider sm:tracking-widest leading-none">
                  Groupe
                </span>
                <span className="text-white/60 text-[9px] sm:text-[10px] font-medium mt-0.5">
                  {participants.length} pers.
                </span>
              </div>

              {/* Separator */}
              <div className="w-px h-6 sm:h-7 bg-white/15 flex-shrink-0 hidden xs:block" />

              {/* Avatars stack */}
              <div className="flex -space-x-2 sm:-space-x-2.5 flex-1 min-w-0">
                {participants.slice(0, 3).map((p, i) => (
                  <div
                    key={p.socketId}
                    className={cn(
                      'w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-[9px] sm:text-[10px] font-bold ring-2 ring-purple-600 transition-all duration-300 flex-shrink-0',
                      avatarGradients[i % avatarGradients.length],
                      p.isSpeaking && 'ring-emerald-400 scale-110 z-10'
                    )}
                  >
                    {getInitials(p.name)}
                  </div>
                ))}
                {participants.length > 3 && (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/15 backdrop-blur flex items-center justify-center text-[9px] sm:text-[10px] font-bold text-white ring-2 ring-purple-600 flex-shrink-0">
                    +{participants.length - 3}
                  </div>
                )}
              </div>

              {/* Timer */}
              <span className="text-white/80 text-[11px] sm:text-xs font-mono font-bold tabular-nums flex-shrink-0">
                {formatDuration(callDuration)}
              </span>

              {/* Mute toggle */}
              <button
                onClick={(e) => { e.stopPropagation(); onToggleMute(); }}
                className={cn(
                  'p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all flex-shrink-0',
                  isMuted
                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
                    : 'bg-white/10 text-white hover:bg-white/20'
                )}
              >
                {isMuted ? <MicOff className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Mic className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              </button>

              {/* Expand - hidden on mobile, tap on bar instead */}
              <button
                onClick={(e) => { e.stopPropagation(); setIsMinimized(false); }}
                className="hidden sm:flex p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex-shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              {/* Leave */}
              <button
                onClick={(e) => { e.stopPropagation(); onLeave(); }}
                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-red-500 text-white hover:bg-red-400 transition-all shadow-lg shadow-red-500/30 active:scale-90 flex-shrink-0"
              >
                <PhoneOff className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <style>{`
          .gc-min-slide-up { animation: gcMinSlide 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
          .gc-min-ring { animation: gcMinRing 2s ease-out infinite; }
          @keyframes gcMinSlide { from { opacity: 0; transform: translate(-50%, 20px); } to { opacity: 1; transform: translate(-50%, 0); } }
          @keyframes gcMinRing { 0% { transform: scale(1); opacity: 0.5; } 100% { transform: scale(2.5); opacity: 0; } }
        `}</style>
      </>
    );
  }

  return (
    <>
      {eventToasts}
      <div className="fixed inset-0 z-50 flex items-center justify-center gc-modal-in">
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />

        {/* Modal */}
        <div className="relative z-10 w-full max-w-[480px] mx-3 sm:mx-4 gc-modal-card">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-card/90 backdrop-blur-2xl border border-white/[0.06] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.5)]">
            {/* Ambient glows */}
            <div className="absolute top-0 left-1/4 w-60 h-32 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-48 h-24 bg-indigo-500/8 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="relative border-b border-white/[0.06]">
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500/[0.06] via-purple-500/[0.04] to-indigo-500/[0.06]" />
              <div className="relative flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20 flex-shrink-0">
                    <Users className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm sm:text-[15px] text-foreground leading-tight truncate">Appel de groupe</h3>
                    <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 flex-wrap">
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 gc-live-dot" />
                        <span className="text-emerald-400 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">En cours</span>
                      </div>
                      <span className="text-muted-foreground/40 text-[10px]">|</span>
                      <span className="text-muted-foreground text-[10px] sm:text-[11px] font-mono tabular-nums">{formatDuration(callDuration)}</span>
                      <span className="text-muted-foreground/40 text-[10px] hidden sm:inline">|</span>
                      <span className="text-muted-foreground text-[10px] sm:text-[11px] hidden sm:inline">{participants.length} pers.</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-2.5 rounded-xl hover:bg-white/[0.06] text-muted-foreground hover:text-foreground transition-all"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Participants */}
            <div className="p-3.5 sm:p-5">
              <div className={cn(
                'grid gap-2 sm:gap-3',
                participants.length <= 2 ? 'grid-cols-2' :
                participants.length <= 4 ? 'grid-cols-2' :
                'grid-cols-3'
              )}>
                {participants.map((p, i) => (
                  <div
                    key={p.socketId}
                    className={cn(
                      'group relative flex flex-col items-center gap-2 sm:gap-2.5 p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all duration-300',
                      p.isSpeaking
                        ? 'bg-emerald-500/[0.08] border border-emerald-500/20'
                        : 'bg-white/[0.03] border border-white/[0.04] hover:bg-white/[0.05]'
                    )}
                  >
                    {/* Speaking wave indicator */}
                    {p.isSpeaking && (
                      <div className="absolute inset-0 rounded-xl sm:rounded-2xl overflow-hidden pointer-events-none">
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent gc-speaking-wave" />
                      </div>
                    )}

                    <div className="relative">
                      <div className={cn(
                        'w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br flex items-center justify-center text-white text-base sm:text-lg font-bold shadow-lg transition-all duration-300',
                        avatarGradients[i % avatarGradients.length],
                        avatarShadows[i % avatarShadows.length],
                        p.isSpeaking && 'scale-110 shadow-xl'
                      )}>
                        {getInitials(p.name)}
                      </div>
                      {/* Speaking ring */}
                      {p.isSpeaking && (
                        <div className="absolute -inset-1 sm:-inset-1.5 rounded-xl sm:rounded-2xl border-2 border-emerald-400/50 gc-speak-ring" />
                      )}
                      {/* Muted badge */}
                      {p.isMuted && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-md sm:rounded-lg bg-red-500 flex items-center justify-center shadow-md shadow-red-500/30">
                          <MicOff className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />
                        </div>
                      )}
                      {/* Self badge */}
                      {p.isSelf && (
                        <div className="absolute -top-1 -left-1 w-4 h-4 sm:w-5 sm:h-5 rounded-md sm:rounded-lg bg-violet-500 flex items-center justify-center shadow-md shadow-violet-500/30">
                          <Crown className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="text-center">
                      <span className="text-xs font-semibold text-foreground truncate block max-w-[80px]">
                        {p.isSelf ? 'Vous' : p.name}
                      </span>
                      <span className={cn(
                        'text-[10px] font-medium mt-0.5 block',
                        p.isSpeaking ? 'text-emerald-400' : 'text-muted-foreground'
                      )}>
                        {p.isSpeaking ? 'Parle...' : p.type === 'restaurant' ? 'Restaurant' : 'Admin'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mx-3.5 sm:mx-5 mb-2.5 sm:mb-3 p-2.5 sm:p-3 bg-red-500/[0.08] border border-red-500/15 rounded-lg sm:rounded-xl text-[11px] sm:text-xs text-red-400 text-center font-medium">
                {error}
              </div>
            )}

            {/* Invite panel */}
            {showInvite && (
              <div className="mx-3.5 sm:mx-5 mb-2.5 sm:mb-3 overflow-hidden rounded-xl sm:rounded-2xl border border-white/[0.06] bg-white/[0.02]">
                {/* Admins section */}
                <div className="p-3.5">
                  <div className="flex items-center gap-2 mb-2.5">
                    <div className="w-5 h-5 rounded-md bg-violet-500/15 flex items-center justify-center">
                      <Crown className="w-3 h-3 text-violet-400" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-400">Admins</span>
                  </div>
                  {invitableAdmins.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground py-1">Aucun autre admin en ligne</p>
                  ) : (
                    <div className="space-y-1">
                      {invitableAdmins.map((ca) => (
                        <button
                          key={ca.id}
                          onClick={() => {
                            onInvite(ca.socketId, ca.name);
                            setShowInvite(false);
                          }}
                          className="w-full flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-white/[0.05] transition-all group/inv text-left"
                        >
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-[11px] font-bold shadow-md shadow-violet-500/20">
                            {getInitials(ca.name)}
                          </div>
                          <span className="text-xs font-medium flex-1">{ca.name}</span>
                          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center opacity-0 group-hover/inv:opacity-100 transition-opacity">
                            <Phone className="w-3 h-3 text-emerald-400" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Restaurants section */}
                {invitableRestaurants.length > 0 && (
                  <div className="p-3.5 border-t border-white/[0.04]">
                    <div className="flex items-center gap-2 mb-2.5">
                      <div className="w-5 h-5 rounded-md bg-primary/15 flex items-center justify-center">
                        <Store className="w-3 h-3 text-primary" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Restaurants</span>
                    </div>
                    <div className="space-y-1">
                      {invitableRestaurants.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            onInvite(null, r.name, r.id);
                            setShowInvite(false);
                          }}
                          className="w-full flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-white/[0.05] transition-all group/inv text-left"
                        >
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center text-white text-[11px] font-bold shadow-md shadow-primary/20">
                            {(r.name || '?').charAt(0).toUpperCase()}
                          </div>
                          <span className="text-xs font-medium flex-1">{r.name}</span>
                          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center opacity-0 group-hover/inv:opacity-100 transition-opacity">
                            <Phone className="w-3 h-3 text-emerald-400" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Controls */}
            <div className="relative border-t border-white/[0.06]">
              <div className="absolute inset-0 bg-gradient-to-t from-black/[0.03] to-transparent" />
              <div className="relative flex items-center justify-center gap-2.5 sm:gap-3 px-4 sm:px-6 py-4 sm:py-5">
                {/* Mute */}
                <button
                  onClick={onToggleMute}
                  className={cn(
                    'relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-90',
                    isMuted
                      ? 'bg-red-500/15 text-red-400 border border-red-500/20 hover:bg-red-500/25 shadow-lg shadow-red-500/5'
                      : 'bg-white/[0.06] text-foreground border border-white/[0.08] hover:bg-white/[0.1]'
                  )}
                >
                  {isMuted ? <MicOff className="w-4.5 h-4.5 sm:w-5 sm:h-5" /> : <Mic className="w-4.5 h-4.5 sm:w-5 sm:h-5" />}
                  {isMuted && <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border border-card" />}
                </button>

                {/* Invite */}
                <div className="relative">
                  <button
                    onClick={() => setShowInvite(!showInvite)}
                    disabled={participants.length >= MAX_GROUP_PARTICIPANTS}
                    className={cn(
                      'w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-90',
                      participants.length >= MAX_GROUP_PARTICIPANTS && 'opacity-40 cursor-not-allowed',
                      showInvite
                        ? 'bg-violet-500/15 text-violet-400 border border-violet-500/20 hover:bg-violet-500/25 shadow-lg shadow-violet-500/5'
                        : 'bg-white/[0.06] text-foreground border border-white/[0.08] hover:bg-white/[0.1]'
                    )}
                  >
                    <UserPlus className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                  </button>
                  {/* Participant count badge */}
                  <span className="absolute -top-1.5 -right-1.5 text-[9px] font-bold bg-violet-500/80 text-white px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                    {participants.length}/{MAX_GROUP_PARTICIPANTS}
                  </span>
                  {/* Pulsing dot when invitables available and panel is closed */}
                  {!showInvite && hasInvitables && participants.length < MAX_GROUP_PARTICIPANTS && participants.length <= 2 && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-violet-400 animate-pulse border border-card" />
                  )}
                </div>

                {/* End call */}
                <button
                  onClick={onLeave}
                  className="w-13 h-11 sm:w-14 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-red-500 to-red-600 text-white flex items-center justify-center hover:from-red-400 hover:to-red-500 transition-all duration-200 shadow-xl shadow-red-500/25 active:scale-90"
                >
                  <PhoneOff className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .gc-modal-in { animation: gcFadeIn 0.3s ease-out; }
        .gc-modal-card { animation: gcCardUp 0.45s cubic-bezier(0.16, 1, 0.3, 1); }
        .gc-toast-in { animation: gcToastIn 0.35s cubic-bezier(0.16, 1, 0.3, 1); }
        .gc-live-dot { animation: gcLiveDot 2s ease-in-out infinite; }
        .gc-speaking-wave { animation: gcSpeakWave 1.5s ease-in-out infinite; }
        .gc-speak-ring { animation: gcSpeakRing 1.5s ease-in-out infinite; }
        @keyframes gcFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes gcCardUp {
          from { opacity: 0; transform: translateY(30px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes gcToastIn {
          from { opacity: 0; transform: translateY(-12px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes gcLiveDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.7); }
        }
        @keyframes gcSpeakWave {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes gcSpeakRing {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 0.2; }
        }
      `}</style>
    </>
  );
};

// Full-screen incoming group call notification with ringtone
export const IncomingGroupCallNotification = ({ incomingGroupCall, onAccept, onReject }) => {
  const audioContextRef = useRef(null);

  useEffect(() => {
    if (!incomingGroupCall) return;

    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      const playRingtone = () => {
        const now = audioContext.currentTime;
        const notes = [523.25, 659.25, 783.99];
        const duration = 0.25;
        const gap = 0.08;

        notes.forEach((freq, i) => {
          const osc = audioContext.createOscillator();
          const gain = audioContext.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0, now + i * (duration + gap));
          gain.gain.linearRampToValueAtTime(0.15, now + i * (duration + gap) + 0.04);
          gain.gain.linearRampToValueAtTime(0, now + i * (duration + gap) + duration);
          osc.connect(gain);
          gain.connect(audioContext.destination);
          osc.start(now + i * (duration + gap));
          osc.stop(now + i * (duration + gap) + duration);
        });
      };

      playRingtone();
      const interval = setInterval(playRingtone, 2500);

      return () => {
        clearInterval(interval);
        if (audioContext.state !== 'closed') {
          audioContext.close();
        }
      };
    } catch (err) {
      console.error('[GroupCall Ringtone] Failed:', err);
    }
  }, [incomingGroupCall]);

  if (!incomingGroupCall) return null;

  const inviterName = incomingGroupCall.inviter?.name || 'Quelqu\'un';
  const initials = inviterName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center gc-incoming-overlay">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" />

      {/* Animated rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="gc-ring gc-ring-1" />
        <div className="gc-ring gc-ring-2" />
        <div className="gc-ring gc-ring-3" />
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-[360px] mx-3 sm:mx-4 gc-incoming-card">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-card/85 backdrop-blur-2xl border border-white/[0.08] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]">
          {/* Ambient glows */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-56 h-28 bg-violet-500/15 rounded-full blur-3xl" />
          <div className="absolute bottom-16 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl" />

          <div className="relative px-6 sm:px-8 pt-8 sm:pt-10 pb-7 sm:pb-8 flex flex-col items-center">
            {/* Status label */}
            <div className="flex items-center gap-2 sm:gap-2.5 mb-5 sm:mb-7">
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg bg-violet-500/15 flex items-center justify-center">
                <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-violet-400 gc-icon-pulse" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold text-violet-400 uppercase tracking-[0.12em] sm:tracking-[0.15em]">
                Appel de groupe
              </span>
            </div>

            {/* Avatar */}
            <div className="relative mb-5 sm:mb-6">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/30 gc-avatar-pulse">
                <span className="text-2xl sm:text-3xl font-black text-white drop-shadow-sm">
                  {initials}
                </span>
              </div>
              <div className="absolute -bottom-1 sm:-bottom-1.5 right-0 w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-gradient-to-br from-violet-400 to-indigo-500 border-[3px] border-card shadow-lg shadow-violet-400/40 flex items-center justify-center gc-dot-ping">
                <Waves className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
              </div>
            </div>

            {/* Name */}
            <h3 className="text-lg sm:text-xl font-bold text-foreground mb-1.5 text-center">
              {inviterName}
            </h3>
            <p className="text-sm text-muted-foreground mb-1">
              vous invite à rejoindre
            </p>
            <div className="flex items-center gap-1.5 mt-1 mb-8">
              <Users className="w-3 h-3 text-violet-400" />
              <p className="text-xs text-violet-400 font-semibold">
                {incomingGroupCall.participantCount} participant{incomingGroupCall.participantCount > 1 ? 's' : ''} dans l'appel
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-6 sm:gap-8">
              {/* Reject */}
              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={onReject}
                  className="group w-14 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-red-500/10 border border-red-500/15 flex items-center justify-center hover:bg-red-500 hover:border-red-500/50 hover:shadow-xl hover:shadow-red-500/25 active:scale-90 transition-all duration-200"
                >
                  <PhoneOff className="w-5 h-5 sm:w-6 sm:h-6 text-red-400 group-hover:text-white transition-colors" />
                </button>
                <span className="text-[10px] sm:text-[11px] text-muted-foreground font-medium">Refuser</span>
              </div>

              {/* Accept */}
              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={onAccept}
                  className="group w-14 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 border border-violet-400/30 flex items-center justify-center shadow-xl shadow-violet-500/30 hover:shadow-2xl hover:shadow-violet-500/40 hover:from-violet-400 hover:to-indigo-500 active:scale-90 transition-all duration-200 gc-accept-glow"
                >
                  <Phone className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </button>
                <span className="text-[10px] sm:text-[11px] text-violet-400 font-semibold">Rejoindre</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .gc-incoming-overlay { animation: gcFadeIn 0.4s ease-out; }
        .gc-incoming-card { animation: gcCardUp 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
        .gc-icon-pulse { animation: gcIconPulse 1.5s ease-in-out infinite; }
        .gc-avatar-pulse { animation: gcAvatarPulse 2s ease-in-out infinite; }
        .gc-dot-ping { animation: gcDotPing 2s ease-in-out infinite; }
        .gc-accept-glow { animation: gcAcceptGlow 2s ease-out infinite; }
        .gc-ring {
          position: absolute;
          border-radius: 24px;
          border: 1px solid rgba(139, 92, 246, 0.12);
          animation: gcRingExpand 3s ease-out infinite;
        }
        .gc-ring-1 { width: 200px; height: 200px; animation-delay: 0s; }
        .gc-ring-2 { width: 200px; height: 200px; animation-delay: 1s; }
        .gc-ring-3 { width: 200px; height: 200px; animation-delay: 2s; }
        @keyframes gcFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes gcCardUp {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes gcIconPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
        @keyframes gcAvatarPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.25), 0 25px 50px -12px rgba(139, 92, 246, 0.3); }
          50% { box-shadow: 0 0 0 12px rgba(139, 92, 246, 0), 0 25px 50px -12px rgba(139, 92, 246, 0.2); }
        }
        @keyframes gcDotPing {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
        @keyframes gcAcceptGlow {
          0% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.4), 0 20px 40px -10px rgba(139, 92, 246, 0.3); }
          70% { box-shadow: 0 0 0 14px rgba(139, 92, 246, 0), 0 20px 40px -10px rgba(139, 92, 246, 0.3); }
          100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0), 0 20px 40px -10px rgba(139, 92, 246, 0.3); }
        }
        @keyframes gcRingExpand {
          0% { transform: scale(1); opacity: 0.3; border-radius: 24px; }
          100% { transform: scale(3.5); opacity: 0; border-radius: 50%; }
        }
      `}</style>
    </div>
  );
};

export default GroupCallModal;
