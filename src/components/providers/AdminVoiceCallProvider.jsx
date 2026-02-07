import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import useAdminStore from '../../stores/adminStore';
import { useVoiceCall } from '../../hooks/useVoiceCall';
import { useGroupVoiceCall } from '../../hooks/useGroupVoiceCall';
import IncomingCallNotification from '../voice/IncomingCallNotification';
import VoiceCallModal from '../voice/VoiceCallModal';
import GroupCallModal, { IncomingGroupCallNotification } from '../voice/GroupCallModal';

const WS_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace('/api', '');

const AdminVoiceCallContext = createContext(null);

export const useAdminVoiceCallContext = () => useContext(AdminVoiceCallContext);

/**
 * Global voice call provider for admin users.
 * Renders as a layout component with <Outlet /> for nested admin routes.
 * Creates a dedicated socket for voice call signaling so incoming calls
 * are visible on ALL admin pages, not just the messaging page.
 * Also handles group voice calls (Discord-style).
 */
const AdminVoiceCallProvider = () => {
  const navigate = useNavigate();
  const { admin } = useAdminStore();
  const [socket, setSocket] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [connectedAdmins, setConnectedAdmins] = useState([]);
  const socketRef = useRef(null);

  const voiceCall = useVoiceCall(socket, admin);
  const groupCall = useGroupVoiceCall(socket, admin);

  // Create dedicated socket for voice calls
  useEffect(() => {
    const adminToken = localStorage.getItem('admin_token');
    if (!adminToken) return;

    const newSocket = io(WS_URL, {
      auth: { token: adminToken },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('[AdminVoiceCallProvider] Socket connected, joining admin_room...');
      newSocket.emit('join_admin_room');
      newSocket.emit('get_connected_admins');
    });

    newSocket.on('disconnect', () => {
      console.log('[AdminVoiceCallProvider] Socket disconnected');
      setConnectedAdmins([]);
    });

    // Track connected admins
    newSocket.on('connected_admins_update', (admins) => {
      setConnectedAdmins(admins || []);
    });

    // Incoming call from restaurant
    newSocket.on('voice_call_incoming', (data) => {
      console.log('[AdminVoiceCallProvider] Incoming call:', data);
      setIncomingCall({
        callerId: data.callerId,
        caller: {
          restaurantName: data.restaurantName,
          restaurantId: data.restaurantId,
        },
      });
    });

    setSocket(newSocket);
    socketRef.current = newSocket;

    return () => {
      newSocket.disconnect();
      socketRef.current = null;
    };
  }, []);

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
    connectedAdmins,
  };

  return (
    <AdminVoiceCallContext.Provider value={value}>
      <Outlet />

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
        onQuickAction={(action, user) => {
          if (action === 'conversation') {
            navigate('/admin/messaging');
          } else if (action === 'restaurant') {
            navigate('/admin');
          }
        }}
      />

      {/* Global group call modal */}
      <GroupCallModal
        groupCallState={groupCall.groupCallState}
        participants={groupCall.participants}
        isMuted={groupCall.isMuted}
        error={groupCall.error}
        connectedAdmins={connectedAdmins}
        onLeave={groupCall.leaveGroupCall}
        onToggleMute={groupCall.toggleMute}
        onInvite={groupCall.inviteToGroupCall}
      />
    </AdminVoiceCallContext.Provider>
  );
};

export default AdminVoiceCallProvider;
