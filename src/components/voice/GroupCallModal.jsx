import { useState, useRef, useEffect } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  UserPlus,
  Users,
  X,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { cn } from '../../utils/cn';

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
  const audioRefs = useRef(new Map());
  const timerRef = useRef(null);

  // Timer
  useEffect(() => {
    if (groupCallState === 'active') {
      setCallDuration(0);
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [groupCallState]);

  // Attach remote streams to audio elements
  useEffect(() => {
    participants.forEach(p => {
      if (p.stream && p.socketId !== 'self') {
        const audioEl = audioRefs.current.get(p.socketId);
        if (audioEl && audioEl.srcObject !== p.stream) {
          audioEl.srcObject = p.stream;
        }
      }
    });
  }, [participants]);

  if (groupCallState === 'idle') return null;

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Get initials
  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  // Color palette for participant avatars
  const colors = [
    'from-violet-500 to-purple-600',
    'from-blue-500 to-cyan-500',
    'from-emerald-500 to-teal-500',
    'from-orange-500 to-red-500',
    'from-pink-500 to-rose-500',
    'from-amber-500 to-yellow-500',
  ];

  // Admins available to invite (not already in the call)
  const invitableAdmins = connectedAdmins.filter(
    ca => !participants.some(p => p.id === ca.id)
  );

  // Audio elements (always mounted)
  const audioElements = participants
    .filter(p => p.socketId !== 'self' && p.stream)
    .map(p => (
      <audio
        key={`audio-${p.socketId}`}
        ref={el => {
          if (el) audioRefs.current.set(p.socketId, el);
        }}
        autoPlay
        playsInline
        style={{ display: 'none' }}
      />
    ));

  // Minimized view
  if (isMinimized) {
    return (
      <>
        {audioElements}
        <div
          className="fixed bottom-6 right-6 z-50 cursor-pointer"
          onClick={() => setIsMinimized(false)}
        >
          <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl p-3 flex items-center gap-3 hover:translate-y-[-2px] transition-transform">
            {/* Participant avatars stacked */}
            <div className="flex -space-x-2">
              {participants.slice(0, 4).map((p, i) => (
                <div
                  key={p.socketId}
                  className={cn(
                    'w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold border-2 border-card',
                    colors[i % colors.length],
                    p.isSpeaking && 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-card'
                  )}
                >
                  {getInitials(p.name)}
                </div>
              ))}
              {participants.length > 4 && (
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold border-2 border-card">
                  +{participants.length - 4}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold">{formatDuration(callDuration)}</span>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <button
              onClick={(e) => { e.stopPropagation(); onLeave(); }}
              className="p-1.5 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors"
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
                  <span>•</span>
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
                    'flex flex-col items-center gap-2 p-3 rounded-xl transition-all',
                    p.isSpeaking ? 'bg-emerald-500/10 border-2 border-emerald-500/30' : 'bg-muted/30 border-2 border-transparent'
                  )}
                >
                  <div className="relative">
                    <div className={cn(
                      'w-14 h-14 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-lg font-bold transition-all',
                      colors[i % colors.length],
                      p.isSpeaking && 'ring-3 ring-emerald-400 ring-offset-2 ring-offset-card scale-105'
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
                    {p.socketId === 'self' || p.id === participants[0]?.id ? `${p.name} (vous)` : p.name}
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
              {onlineRestaurants.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold mb-2 flex items-center gap-1.5 text-primary">
                    <Users className="w-3.5 h-3.5" />
                    Inviter un restaurant
                  </h4>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {onlineRestaurants.map((r) => (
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
                'p-3 rounded-xl border-2 transition-all',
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
                'p-3 rounded-xl border-2 transition-all',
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

// Incoming group call notification
export const IncomingGroupCallNotification = ({ incomingGroupCall, onAccept, onReject }) => {
  if (!incomingGroupCall) return null;

  return (
    <div className="fixed top-6 right-6 z-[60] animate-in slide-in-from-top-4 duration-300">
      <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl p-4 w-72">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center animate-pulse">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-sm">Appel de groupe</p>
            <p className="text-xs text-muted-foreground">
              {incomingGroupCall.inviter.name} vous invite
            </p>
            <p className="text-[10px] text-muted-foreground">
              {incomingGroupCall.participantCount} participant{incomingGroupCall.participantCount > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onReject}
            className="flex-1 py-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 text-xs font-bold transition-colors"
          >
            Refuser
          </button>
          <button
            onClick={onAccept}
            className="flex-1 py-2 rounded-xl bg-emerald-500 text-white border border-emerald-600/50 hover:bg-emerald-600 text-xs font-bold transition-colors shadow-lg shadow-emerald-500/30"
          >
            Rejoindre
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupCallModal;
