import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Phone } from 'lucide-react';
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
  const [activeCallInfo, setActiveCallInfo] = useState(null); // Track ongoing call claimed by another admin
  const [connectedAdmins, setConnectedAdmins] = useState([]);
  const [onlineRestaurants, setOnlineRestaurants] = useState([]); // { id, name }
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
      setOnlineRestaurants([]);
    });

    // Track connected admins
    newSocket.on('connected_admins_update', (admins) => {
      setConnectedAdmins(admins || []);
    });

    // Track online restaurants
    newSocket.on('online_restaurants_list', (data) => {
      setOnlineRestaurants(data.restaurants || []);
    });
    newSocket.on('restaurant_online', (data) => {
      setOnlineRestaurants(prev => {
        if (prev.some(r => r.id === data.restaurantId)) return prev;
        return [...prev, { id: data.restaurantId, name: data.restaurantName }];
      });
    });
    newSocket.on('restaurant_offline', (data) => {
      setOnlineRestaurants(prev => prev.filter(r => r.id !== data.restaurantId));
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

    // Another admin claimed (accepted) the call - dismiss our notification
    newSocket.on('voice_call_claimed', (data) => {
      console.log('[AdminVoiceCallProvider] Call claimed by:', data.claimedBy?.name);
      setIncomingCall((prev) => {
        if (prev && prev.callerId === data.callerId) {
          return null; // Dismiss notification
        }
        return prev;
      });
      // Store info about the active call so we can offer "join" option
      setActiveCallInfo({
        callerId: data.callerId,
        claimedBy: data.claimedBy,
        restaurantId: data.restaurantId,
        restaurantName: data.restaurantName,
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

  // Clear activeCallInfo when the call ends
  useEffect(() => {
    if (!socket) return;
    const handleCallEnded = () => setActiveCallInfo(null);
    const handleClaimedCleared = () => setActiveCallInfo(null);
    socket.on('voice_call_ended', handleCallEnded);
    socket.on('voice_call_cancelled', handleCallEnded);
    socket.on('voice_call_claimed_cleared', handleClaimedCleared);
    return () => {
      socket.off('voice_call_ended', handleCallEnded);
      socket.off('voice_call_cancelled', handleCallEnded);
      socket.off('voice_call_claimed_cleared', handleClaimedCleared);
    };
  }, [socket]);

  // Join an ongoing 1-on-1 call (converts to group)
  const handleJoinOngoingCall = () => {
    if (activeCallInfo && socket) {
      socket.emit('voice_call_join_ongoing', { callerId: activeCallInfo.callerId });
      setActiveCallInfo(null);
    }
  };

  const value = {
    voiceCall,
    groupCall,
    incomingCall,
    activeCallInfo,
    connectedAdmins,
    onlineRestaurants,
    handleJoinOngoingCall,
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

      {/* Floating "Join ongoing call" button when another admin is in a call */}
      {activeCallInfo && voiceCall.callState === 'idle' && groupCall.groupCallState === 'idle' && (
        <div className="fixed bottom-6 left-6 z-50 animate-in">
          <button
            onClick={handleJoinOngoingCall}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary/90 text-primary-foreground backdrop-blur-sm border border-primary/50 shadow-lg hover:bg-primary transition-all hover:scale-105"
          >
            <Phone className="w-4 h-4" />
            <span className="text-sm font-medium">
              Rejoindre l'appel ({activeCallInfo.claimedBy?.name})
            </span>
          </button>
        </div>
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
        onlineRestaurants={onlineRestaurants}
        onLeave={groupCall.leaveGroupCall}
        onToggleMute={groupCall.toggleMute}
        onInvite={groupCall.inviteToGroupCall}
      />
    </AdminVoiceCallContext.Provider>
  );
};

export default AdminVoiceCallProvider;
