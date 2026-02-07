import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import useAuthStore from '../../stores/authStore';
import useSubscriptionStore from '../../stores/subscriptionStore';
import { useVoiceCall } from '../../hooks/useVoiceCall';
import { useGroupVoiceCall } from '../../hooks/useGroupVoiceCall';
import IncomingCallNotification from '../voice/IncomingCallNotification';
import VoiceCallModal from '../voice/VoiceCallModal';
import GroupCallModal, { IncomingGroupCallNotification } from '../voice/GroupCallModal';

const WS_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace('/api', '');

const VoiceCallContext = createContext(null);

export const useVoiceCallContext = () => useContext(VoiceCallContext);

/**
 * Global voice call provider for restaurant users.
 * Creates a dedicated socket for voice call signaling so incoming calls
 * are visible on ALL pages, not just the messaging page.
 * Supports both 1-on-1 and group voice calls.
 */
const VoiceCallProvider = ({ children }) => {
  const { restaurant, user, isAuthenticated } = useAuthStore();
  const { plan } = useSubscriptionStore();
  const [socket, setSocket] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const socketRef = useRef(null);

  const voiceCall = useVoiceCall(socket, restaurant);
  const groupCall = useGroupVoiceCall(socket, { ...user, name: restaurant?.name || user?.firstName });

  // Create dedicated socket for voice calls
  useEffect(() => {
    if (!isAuthenticated || !restaurant?.id) return;
    if (!['ULTRA', 'PRO'].includes(plan?.code)) return;

    const newSocket = io(WS_URL, {
      auth: { token: 'cookie' },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('[VoiceCallProvider] Socket connected');
      newSocket.emit('user_online', { restaurantId: restaurant.id });
    });

    newSocket.on('disconnect', () => {
      console.log('[VoiceCallProvider] Socket disconnected');
    });

    // Incoming 1-on-1 call from admin
    newSocket.on('voice_call_incoming', (data) => {
      console.log('[VoiceCallProvider] Incoming call:', data);
      setIncomingCall({
        callerId: data.callerId,
        caller: data.caller || { name: 'Support Admin', isAdmin: true },
      });
    });

    setSocket(newSocket);
    socketRef.current = newSocket;

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, restaurant?.id, plan?.code]);

  const handleAcceptCall = () => {
    if (incomingCall) {
      voiceCall.acceptCall(incomingCall.callerId, incomingCall.caller);
      setIncomingCall(null);
    }
  };

  const handleRejectCall = () => {
    if (incomingCall) {
      voiceCall.rejectCall(incomingCall.callerId);
      setIncomingCall(null);
    }
  };

  const value = {
    voiceCall,
    groupCall,
    incomingCall,
  };

  return (
    <VoiceCallContext.Provider value={value}>
      {children}

      {/* Global incoming 1-on-1 call notification */}
      {incomingCall && (
        <IncomingCallNotification
          caller={incomingCall.caller}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
        />
      )}

      {/* Global incoming group call notification */}
      <IncomingGroupCallNotification
        incomingGroupCall={groupCall.incomingGroupCall}
        onAccept={() => groupCall.joinGroupCall(groupCall.incomingGroupCall?.roomId)}
        onReject={() => groupCall.leaveGroupCall()}
      />

      {/* Global 1-on-1 voice call modal */}
      <VoiceCallModal
        callState={voiceCall.callState}
        isMuted={voiceCall.isMuted}
        error={voiceCall.error}
        remoteUser={voiceCall.remoteUser}
        remoteStream={voiceCall.remoteStream}
        onEndCall={voiceCall.endCall}
        onToggleMute={voiceCall.toggleMute}
      />

      {/* Global group call modal */}
      <GroupCallModal
        groupCallState={groupCall.groupCallState}
        participants={groupCall.participants}
        isMuted={groupCall.isMuted}
        error={groupCall.error}
        onLeave={groupCall.leaveGroupCall}
        onToggleMute={groupCall.toggleMute}
        onInvite={groupCall.inviteToGroupCall}
      />
    </VoiceCallContext.Provider>
  );
};

export default VoiceCallProvider;
