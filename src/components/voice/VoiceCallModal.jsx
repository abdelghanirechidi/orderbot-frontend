import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

const VoiceCallModal = ({
  callState,
  isMuted,
  error,
  remoteUser,
  onEndCall,
  onToggleMute,
  getRemoteStream,
}) => {
  const audioRef = useRef(null);

  // Play remote audio stream
  useEffect(() => {
    if (audioRef.current && callState === 'connected') {
      const stream = getRemoteStream();
      if (stream) {
        audioRef.current.srcObject = stream;
        audioRef.current.play().catch(err => {
          console.error('[Audio] Failed to play:', err);
        });
      }
    }
  }, [callState, getRemoteStream]);

  // Show modal for active call states OR if there's an error to display
  if (callState === 'idle' && !error) return null;

  const isConnected = callState === 'connected';
  const isRinging = callState === 'ringing' || callState === 'initiating';
  const isConnecting = callState === 'connecting';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4">
        {/* Call card */}
        <div className="relative bg-gradient-to-br from-card/95 to-card overflow-hidden rounded-3xl shadow-2xl border border-border/50">
          {/* Animated background */}
          <div className={cn(
            'absolute inset-0 opacity-10',
            isConnected && 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500',
            isRinging && 'bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 animate-pulse',
            isConnecting && 'bg-gradient-to-br from-amber-500 via-orange-500 to-red-500',
            error && 'bg-gradient-to-br from-red-500 to-rose-500'
          )} />

          <div className="relative p-8 flex flex-col items-center gap-6">
            {/* Avatar with status ring */}
            <div className="relative">
              <div className={cn(
                'absolute -inset-4 rounded-full blur-xl',
                isConnected && 'bg-emerald-500/40 animate-pulse',
                isRinging && 'bg-blue-500/40 animate-ping',
                isConnecting && 'bg-amber-500/40 animate-pulse',
                error && 'bg-red-500/40'
              )} />

              <div className={cn(
                'relative w-24 h-24 rounded-full flex items-center justify-center text-white font-black text-3xl',
                'bg-gradient-to-br shadow-2xl ring-4 transition-all',
                isConnected && 'from-emerald-500 to-teal-500 ring-emerald-500/30',
                isRinging && 'from-blue-500 to-purple-500 ring-blue-500/30',
                isConnecting && 'from-amber-500 to-orange-500 ring-amber-500/30',
                error && 'from-red-500 to-rose-500 ring-red-500/30'
              )}>
                {error ? (
                  <AlertCircle className="w-10 h-10" />
                ) : isRinging || isConnecting ? (
                  <Loader2 className="w-10 h-10 animate-spin" />
                ) : (
                  <Phone className="w-10 h-10" />
                )}
              </div>
            </div>

            {/* Status text */}
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-black text-foreground">
                {remoteUser?.restaurantName || 'Support Admin'}
              </h3>

              <p className={cn(
                'text-sm font-semibold tracking-wide uppercase',
                isConnected && 'text-emerald-500',
                isRinging && 'text-blue-500 animate-pulse',
                isConnecting && 'text-amber-500',
                error && 'text-red-500'
              )}>
                {error ? error : isConnected ? 'En communication' : isRinging ? 'Appel en cours...' : 'Connexion...'}
              </p>

              {/* Call duration (only when connected) */}
              {isConnected && <CallDuration />}
            </div>

            {/* Error message - More prominent */}
            {error && (
              <div className="flex flex-col items-center gap-2 px-6 py-4 bg-red-500/20 border-2 border-red-500/50 rounded-xl text-red-500 text-center max-w-sm">
                <AlertCircle className="w-6 h-6" />
                <p className="font-semibold text-base">{error}</p>
                {error.includes('offline') && (
                  <p className="text-sm text-red-400 mt-1">
                    Le support n'est pas disponible pour le moment. Réessayez plus tard.
                  </p>
                )}
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center gap-4">
              {/* Mute button (only when connected) */}
              {isConnected && (
                <button
                  onClick={onToggleMute}
                  className={cn(
                    'w-14 h-14 rounded-full flex items-center justify-center transition-all',
                    'hover:scale-110 active:scale-95 shadow-lg',
                    isMuted
                      ? 'bg-red-500/20 text-red-500 ring-2 ring-red-500/30'
                      : 'bg-muted/80 text-foreground hover:bg-muted'
                  )}
                >
                  {isMuted ? (
                    <MicOff className="w-6 h-6" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                </button>
              )}

              {/* End call button */}
              <button
                onClick={onEndCall}
                className="w-16 h-16 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-red-500/40 hover:shadow-xl hover:scale-110 active:scale-95 transition-all"
              >
                <PhoneOff className="w-7 h-7" />
              </button>
            </div>
          </div>
        </div>

        {/* Hidden audio element */}
        <audio ref={audioRef} autoPlay playsInline />
      </div>

      <style jsx>{`
        @keyframes ping {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        .animate-ping {
          animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>
    </div>
  );
};

// Call duration timer component
const CallDuration = () => {
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDuration(d => d + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;

  return (
    <div className="text-xs text-muted-foreground font-mono tabular-nums">
      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
    </div>
  );
};

export default VoiceCallModal;
