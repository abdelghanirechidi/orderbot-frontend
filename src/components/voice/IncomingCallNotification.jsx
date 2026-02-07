import { useEffect, useRef } from 'react';
import { Phone, PhoneOff, PhoneIncoming } from 'lucide-react';

/**
 * Modern incoming call notification — shared by admin and restaurant.
 * Displays a premium full-screen overlay with ringtone.
 */
const IncomingCallNotification = ({ caller, onAccept, onReject }) => {
  const audioContextRef = useRef(null);

  // Chill ringtone using Web Audio API
  useEffect(() => {
    if (!caller) return;

    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      const playRingtone = () => {
        const now = audioContext.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50];
        const duration = 0.3;
        const gap = 0.1;

        notes.forEach((freq, i) => {
          const osc = audioContext.createOscillator();
          const gain = audioContext.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0, now + i * (duration + gap));
          gain.gain.linearRampToValueAtTime(0.15, now + i * (duration + gap) + 0.05);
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
      console.error('[Ringtone] Failed to create audio:', err);
    }
  }, [caller]);

  if (!caller) return null;

  const displayName = caller.restaurantName || caller.name || 'Appel entrant';
  const initials = displayName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center incoming-call-overlay">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" />

      {/* Animated rings behind avatar */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="incoming-ring incoming-ring-1" />
        <div className="incoming-ring incoming-ring-2" />
        <div className="incoming-ring incoming-ring-3" />
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-[340px] mx-4 incoming-call-card">
        <div className="relative overflow-hidden rounded-3xl bg-card/80 backdrop-blur-2xl border border-white/[0.08] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)]">
          {/* Top glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-emerald-500/20 rounded-full blur-3xl" />

          <div className="relative px-8 pt-10 pb-8 flex flex-col items-center">
            {/* Status label */}
            <div className="flex items-center gap-2 mb-6">
              <PhoneIncoming className="w-4 h-4 text-emerald-400 incoming-phone-icon" />
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">
                Appel entrant
              </span>
            </div>

            {/* Avatar */}
            <div className="relative mb-5">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 flex items-center justify-center shadow-2xl shadow-emerald-500/30 incoming-avatar-pulse">
                <span className="text-3xl font-black text-white drop-shadow-sm">
                  {initials}
                </span>
              </div>
              {/* Online dot */}
              <div className="absolute -bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-400 border-[3px] border-card shadow-lg shadow-emerald-400/50 incoming-dot-ping" />
            </div>

            {/* Name */}
            <h3 className="text-xl font-bold text-foreground mb-1 text-center">
              {displayName}
            </h3>
            <p className="text-sm text-muted-foreground mb-8">
              Appel vocal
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
                  className="group w-16 h-16 rounded-full bg-emerald-500 border border-emerald-400/50 flex items-center justify-center shadow-lg shadow-emerald-500/40 hover:shadow-xl hover:shadow-emerald-500/50 hover:bg-emerald-400 active:scale-90 transition-all duration-200 incoming-accept-ring"
                >
                  <Phone className="w-6 h-6 text-white" />
                </button>
                <span className="text-[11px] text-emerald-400 font-medium">Accepter</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .incoming-call-overlay {
          animation: incomingFadeIn 0.4s ease-out;
        }
        .incoming-call-card {
          animation: incomingSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .incoming-phone-icon {
          animation: incomingShake 1.5s ease-in-out infinite;
        }
        .incoming-avatar-pulse {
          animation: incomingPulse 2s ease-in-out infinite;
        }
        .incoming-dot-ping {
          animation: incomingDotPing 2s ease-in-out infinite;
        }
        .incoming-accept-ring {
          animation: incomingAcceptRing 2s ease-out infinite;
        }
        .incoming-ring {
          position: absolute;
          border-radius: 9999px;
          border: 1px solid rgba(16, 185, 129, 0.15);
          animation: incomingRingExpand 3s ease-out infinite;
        }
        .incoming-ring-1 {
          width: 200px; height: 200px;
          animation-delay: 0s;
        }
        .incoming-ring-2 {
          width: 200px; height: 200px;
          animation-delay: 1s;
        }
        .incoming-ring-3 {
          width: 200px; height: 200px;
          animation-delay: 2s;
        }
        @keyframes incomingFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes incomingSlideUp {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes incomingShake {
          0%, 100% { transform: rotate(0deg); }
          10% { transform: rotate(-12deg); }
          20% { transform: rotate(12deg); }
          30% { transform: rotate(-8deg); }
          40% { transform: rotate(8deg); }
          50% { transform: rotate(0deg); }
        }
        @keyframes incomingPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.3), 0 25px 50px -12px rgba(16, 185, 129, 0.3); }
          50% { box-shadow: 0 0 0 12px rgba(16, 185, 129, 0), 0 25px 50px -12px rgba(16, 185, 129, 0.2); }
        }
        @keyframes incomingDotPing {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        @keyframes incomingAcceptRing {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.5), 0 10px 25px -5px rgba(16, 185, 129, 0.4); }
          70% { box-shadow: 0 0 0 14px rgba(16, 185, 129, 0), 0 10px 25px -5px rgba(16, 185, 129, 0.4); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0), 0 10px 25px -5px rgba(16, 185, 129, 0.4); }
        }
        @keyframes incomingRingExpand {
          0% { transform: scale(1); opacity: 0.4; }
          100% { transform: scale(3.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default IncomingCallNotification;
