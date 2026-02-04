import { Phone, PhoneOff } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Incoming call notification component for admin
 * Displays with ringtone and accept/reject actions
 */

const IncomingCallNotification = ({ caller, onAccept, onReject }) => {
  if (!caller) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-sm mx-4">
        {/* Call notification card */}
        <div className="relative bg-gradient-to-br from-card/95 to-card overflow-hidden rounded-3xl shadow-2xl border border-border/50">
          {/* Animated background */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 opacity-10 animate-pulse" />

          <div className="relative p-8 flex flex-col items-center gap-6">
            {/* Pulsing phone icon */}
            <div className="relative">
              <div className="absolute -inset-4 rounded-full bg-blue-500/40 blur-xl animate-ping" />

              <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white shadow-2xl ring-4 ring-blue-500/30 animate-bounce-subtle">
                <Phone className="w-9 h-9" />
              </div>
            </div>

            {/* Caller info */}
            <div className="text-center space-y-2">
              <h3 className="text-xl font-black text-foreground">
                {caller.restaurantName || 'Restaurant'}
              </h3>
              <p className="text-sm font-semibold text-blue-500 uppercase tracking-wide animate-pulse">
                Appel entrant...
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-4">
              {/* Reject button */}
              <button
                onClick={onReject}
                className="w-16 h-16 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-red-500/40 hover:shadow-xl hover:scale-110 active:scale-95 transition-all"
              >
                <PhoneOff className="w-7 h-7" />
              </button>

              {/* Accept button */}
              <button
                onClick={onAccept}
                className="w-16 h-16 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/40 hover:shadow-xl hover:scale-110 active:scale-95 transition-all animate-pulse-ring"
              >
                <Phone className="w-7 h-7" />
              </button>
            </div>
          </div>
        </div>

        {/* Ringtone audio (browser will play) */}
        <audio autoPlay loop>
          <source
            src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBDGH0fPTgjMGHm7A7+OZSA0PVKzn77BdGAg+ltryxXcsB" />
        </audio>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes bounce-subtle {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        @keyframes pulse-ring {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
          }
          50% {
            box-shadow: 0 0 0 15px rgba(16, 185, 129, 0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 1s ease-in-out infinite;
        }
        .animate-pulse-ring {
          animation: pulse-ring 1.5s ease-out infinite;
        }
      `}</style>
    </div>
  );
};

export default IncomingCallNotification;
