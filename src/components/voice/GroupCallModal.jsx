import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  UserPlus,
  Users,
  Minimize2,
  LogOut,
  LogIn,
} from 'lucide-react';
import { cn } from '../../utils/cn';

// Web Audio API sound helpers
const playJoinSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    // Ascending two-note chime (C5 → E5)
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
    // Descending two-note (E5 → C5)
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
  const [events, setEvents] = useState([]); // [{ type: 'join'|'leave', name, id }]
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

  // Detect joins and leaves to show toasts + play sounds
  useEffect(() => {
    if (groupCallState !== 'active') {
      prevParticipantsRef.current = [];
      return;
    }

    const prevIds = new Set(prevParticipantsRef.current.map(p => p.socketId));
    const currIds = new Set(participants.map(p => p.socketId));

    // Detect new joins (skip initial load)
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

      // Detect leaves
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
          // Create audio element programmatically - more reliable than JSX for WebRTC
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
          // Explicit play() to handle autoplay policy
          audioEl.play().catch(err => console.warn('[GroupCall] Audio play failed:', err));
        }
      }
    });
    // Cleanup removed participants' audio elements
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

  // Creating state - show a connecting overlay
  if (groupCallState === 'creating') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center animate-pulse">
            <Users className="w-8 h-8 text-white" />
          </div>
          <h3 className="font-bold text-lg">Connexion en cours...</h3>
          <p className="text-sm text-muted-foreground">Préparation de l'appel de groupe</p>
          <button
            onClick={onLeave}
            className="mt-2 px-4 py-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 text-sm font-medium transition-colors"
          >
            Annuler
          </button>
        </div>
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

  const colors = [
    'from-violet-500 to-purple-600',
    'from-blue-500 to-cyan-500',
    'from-emerald-500 to-teal-500',
    'from-orange-500 to-red-500',
    'from-pink-500 to-rose-500',
    'from-amber-500 to-yellow-500',
  ];

  const invitableAdmins = connectedAdmins.filter(
    ca => !participants.some(p => p.id === ca.id)
  );

  const invitableRestaurants = onlineRestaurants.filter(
    r => !participants.some(p => p.id === r.id && p.type === 'restaurant')
  );

  // Audio elements are created programmatically in useEffect above (more reliable for WebRTC)

  // Event toasts (join/leave notifications)
  const eventToasts = events.length > 0 && (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 pointer-events-none">
      {events.map(ev => (
        <div
          key={ev.id}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-xl border shadow-lg animate-in slide-in-from-top-2 duration-300',
            ev.type === 'join'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : 'bg-red-500/15 border-red-500/30 text-red-400'
          )}
        >
          {ev.type === 'join' ? (
            <LogIn className="w-3.5 h-3.5" />
          ) : (
            <LogOut className="w-3.5 h-3.5" />
          )}
          <span className="text-xs font-semibold">
            {ev.name} {ev.type === 'join' ? 'a rejoint' : 'a quitté'}
          </span>
        </div>
      ))}
    </div>
  );

  // Minimized view - persistent floating bar (Discord-style)
  if (isMinimized) {
    return (
      <>
        {/* Audio elements managed programmatically via useEffect */}
        {eventToasts}
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 cursor-pointer"
          onClick={() => setIsMinimized(false)}
        >
          <div className="bg-emerald-600/95 backdrop-blur-xl border border-emerald-500/50 rounded-2xl shadow-2xl shadow-emerald-500/20 px-4 py-3 flex items-center gap-4 hover:bg-emerald-600 transition-all min-w-[320px]">
            {/* Call indicator */}
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-white" />
              <span className="text-white text-xs font-bold uppercase tracking-wider">En appel</span>
            </div>

            {/* Separator */}
            <div className="w-px h-5 bg-white/20" />

            {/* Participant avatars */}
            <div className="flex -space-x-2 flex-1">
              {participants.slice(0, 5).map((p, i) => (
                <div
                  key={p.socketId}
                  className={cn(
                    'w-7 h-7 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-[10px] font-bold border-2 border-emerald-600 transition-all',
                    colors[i % colors.length],
                    p.isSpeaking && 'ring-2 ring-white/60 scale-110'
                  )}
                >
                  {getInitials(p.name)}
                </div>
              ))}
              {participants.length > 5 && (
                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold text-white border-2 border-emerald-600">
                  +{participants.length - 5}
                </div>
              )}
            </div>

            {/* Timer */}
            <span className="text-white/80 text-xs font-mono font-bold">{formatDuration(callDuration)}</span>

            {/* Leave button */}
            <button
              onClick={(e) => { e.stopPropagation(); onLeave(); }}
              className="p-1.5 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors shadow-sm"
            >
              <PhoneOff className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {audioElements}
      {eventToasts}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border/50 bg-gradient-to-r from-violet-500/10 to-purple-500/10">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-violet-400" />
              <div>
                <h3 className="font-bold text-sm">Appel de groupe</h3>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{participants.length} participant{participants.length > 1 ? 's' : ''}</span>
                  <span>·</span>
                  <span className="font-mono">{formatDuration(callDuration)}</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsMinimized(true)}
              className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Participants grid */}
          <div className="p-4">
            <div className={cn(
              'grid gap-3',
              participants.length <= 2 ? 'grid-cols-2' :
              participants.length <= 4 ? 'grid-cols-2' :
              'grid-cols-3'
            )}>
              {participants.map((p, i) => (
                <div
                  key={p.socketId}
                  className={cn(
                    'flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300',
                    p.isSpeaking
                      ? 'bg-emerald-500/10 border border-emerald-500/30 shadow-lg shadow-emerald-500/10'
                      : 'bg-muted/30 border border-transparent'
                  )}
                >
                  <div className="relative">
                    <div className={cn(
                      'w-14 h-14 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-lg font-bold transition-all duration-300',
                      colors[i % colors.length],
                      p.isSpeaking && 'ring-[3px] ring-emerald-400 ring-offset-2 ring-offset-card scale-110'
                    )}>
                      {getInitials(p.name)}
                    </div>
                    {p.isMuted && (
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
                        <MicOff className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className="text-xs font-medium truncate max-w-full">
                    {p.isSelf ? `${p.name} (vous)` : p.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mx-4 mb-3 p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 text-center">
              {error}
            </div>
          )}

          {/* Invite panel */}
          {showInvite && (
            <div className="mx-4 mb-3 p-3 bg-muted/30 border border-border/50 rounded-xl space-y-3">
              {/* Admins section */}
              <div>
                <h4 className="text-xs font-bold mb-2 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  Inviter un admin
                </h4>
                {invitableAdmins.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Aucun autre admin en ligne</p>
                ) : (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {invitableAdmins.map((ca) => (
                      <button
                        key={ca.id}
                        onClick={() => {
                          onInvite(ca.socketId, ca.name);
                          setShowInvite(false);
                        }}
                        className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors text-left"
                      >
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
                          {getInitials(ca.name)}
                        </div>
                        <span className="text-xs font-medium">{ca.name}</span>
                        <Phone className="w-3 h-3 ml-auto text-emerald-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Restaurants section */}
              {invitableRestaurants.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold mb-2 flex items-center gap-1.5 text-primary">
                    <Users className="w-3.5 h-3.5" />
                    Inviter un restaurant
                  </h4>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {invitableRestaurants.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          onInvite(null, r.name, r.id);
                          setShowInvite(false);
                        }}
                        className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors text-left"
                      >
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white text-xs font-bold">
                          {r.name?.charAt(0) || '?'}
                        </div>
                        <span className="text-xs font-medium">{r.name}</span>
                        <Phone className="w-3 h-3 ml-auto text-emerald-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-3 p-4 border-t border-border/50 bg-muted/20">
            <button
              onClick={onToggleMute}
              className={cn(
                'p-3 rounded-xl border transition-all',
                isMuted
                  ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                  : 'bg-muted/30 border-border hover:bg-muted/50'
              )}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              onClick={() => setShowInvite(!showInvite)}
              className={cn(
                'p-3 rounded-xl border transition-all',
                showInvite
                  ? 'bg-violet-500/10 border-violet-500/30 text-violet-400'
                  : 'bg-muted/30 border-border hover:bg-muted/50'
              )}
            >
              <UserPlus className="w-5 h-5" />
            </button>

            <button
              onClick={onLeave}
              className="p-3 rounded-xl bg-red-500 text-white border border-red-600/50 hover:bg-red-600 transition-all shadow-lg shadow-red-500/30"
            >
              <PhoneOff className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

// Full-screen incoming group call notification with ringtone
export const IncomingGroupCallNotification = ({ incomingGroupCall, onAccept, onReject }) => {
  const audioContextRef = useRef(null);

  // Ringtone (slightly different melody from 1-on-1)
  useEffect(() => {
    if (!incomingGroupCall) return;

    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      const playRingtone = () => {
        const now = audioContext.currentTime;
        // Group call melody: C5, E5, G5 (major chord arpeggio)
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
    <div className="fixed inset-0 z-[70] flex items-center justify-center group-call-incoming-overlay">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" />

      {/* Animated rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="gc-ring gc-ring-1" />
        <div className="gc-ring gc-ring-2" />
        <div className="gc-ring gc-ring-3" />
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-[340px] mx-4 gc-card">
        <div className="relative overflow-hidden rounded-3xl bg-card/80 backdrop-blur-2xl border border-white/[0.08] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)]">
          {/* Top glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-violet-500/20 rounded-full blur-3xl" />

          <div className="relative px-8 pt-10 pb-8 flex flex-col items-center">
            {/* Status label */}
            <div className="flex items-center gap-2 mb-6">
              <Users className="w-4 h-4 text-violet-400 gc-icon-pulse" />
              <span className="text-xs font-semibold text-violet-400 uppercase tracking-widest">
                Appel de groupe
              </span>
            </div>

            {/* Avatar */}
            <div className="relative mb-5">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/30 gc-avatar-pulse">
                <span className="text-3xl font-black text-white drop-shadow-sm">
                  {initials}
                </span>
              </div>
              <div className="absolute -bottom-1 right-1 w-5 h-5 rounded-full bg-violet-400 border-[3px] border-card shadow-lg shadow-violet-400/50 gc-dot-ping" />
            </div>

            {/* Name */}
            <h3 className="text-xl font-bold text-foreground mb-1 text-center">
              {inviterName}
            </h3>
            <p className="text-sm text-muted-foreground mb-1">
              vous invite à rejoindre
            </p>
            <p className="text-xs text-violet-400 font-medium mb-8">
              {incomingGroupCall.participantCount} participant{incomingGroupCall.participantCount > 1 ? 's' : ''} dans l'appel
            </p>

            {/* Action buttons */}
            <div className="flex items-center gap-6">
              {/* Reject */}
              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={onReject}
                  className="group w-16 h-16 rounded-full bg-red-500/15 border border-red-500/25 flex items-center justify-center hover:bg-red-500 hover:border-red-500 hover:shadow-lg hover:shadow-red-500/30 active:scale-90 transition-all duration-200"
                >
                  <PhoneOff className="w-6 h-6 text-red-400 group-hover:text-white transition-colors" />
                </button>
                <span className="text-[11px] text-muted-foreground font-medium">Refuser</span>
              </div>

              {/* Accept */}
              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={onAccept}
                  className="group w-16 h-16 rounded-full bg-violet-500 border border-violet-400/50 flex items-center justify-center shadow-lg shadow-violet-500/40 hover:shadow-xl hover:shadow-violet-500/50 hover:bg-violet-400 active:scale-90 transition-all duration-200 gc-accept-ring"
                >
                  <Phone className="w-6 h-6 text-white" />
                </button>
                <span className="text-[11px] text-violet-400 font-medium">Rejoindre</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .group-call-incoming-overlay {
          animation: gcFadeIn 0.4s ease-out;
        }
        .gc-card {
          animation: gcSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .gc-icon-pulse {
          animation: gcIconPulse 1.5s ease-in-out infinite;
        }
        .gc-avatar-pulse {
          animation: gcAvatarPulse 2s ease-in-out infinite;
        }
        .gc-dot-ping {
          animation: gcDotPing 2s ease-in-out infinite;
        }
        .gc-accept-ring {
          animation: gcAcceptRing 2s ease-out infinite;
        }
        .gc-ring {
          position: absolute;
          border-radius: 9999px;
          border: 1px solid rgba(139, 92, 246, 0.15);
          animation: gcRingExpand 3s ease-out infinite;
        }
        .gc-ring-1 { width: 200px; height: 200px; animation-delay: 0s; }
        .gc-ring-2 { width: 200px; height: 200px; animation-delay: 1s; }
        .gc-ring-3 { width: 200px; height: 200px; animation-delay: 2s; }
        @keyframes gcFadeIn {
          from { opacity: 0; } to { opacity: 1; }
        }
        @keyframes gcSlideUp {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes gcIconPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
        @keyframes gcAvatarPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.3), 0 25px 50px -12px rgba(139, 92, 246, 0.3); }
          50% { box-shadow: 0 0 0 12px rgba(139, 92, 246, 0), 0 25px 50px -12px rgba(139, 92, 246, 0.2); }
        }
        @keyframes gcDotPing {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        @keyframes gcAcceptRing {
          0% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.5), 0 10px 25px -5px rgba(139, 92, 246, 0.4); }
          70% { box-shadow: 0 0 0 14px rgba(139, 92, 246, 0), 0 10px 25px -5px rgba(139, 92, 246, 0.4); }
          100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0), 0 10px 25px -5px rgba(139, 92, 246, 0.4); }
        }
        @keyframes gcRingExpand {
          0% { transform: scale(1); opacity: 0.4; }
          100% { transform: scale(3.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default GroupCallModal;
