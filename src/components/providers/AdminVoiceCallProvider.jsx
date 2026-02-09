import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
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
  // Track ALL ongoing calls: Map<restaurantId, { callerId, claimedBy, restaurantId, restaurantName }>
  const [activeCalls, setActiveCalls] = useState({});
  const [connectedAdmins, setConnectedAdmins] = useState([]);
  const [onlineRestaurants, setOnlineRestaurants] = useState([]); // { id, name }
  const socketRef = useRef(null);

  // Coordinate 1-on-1 → group call transition: when useVoiceCall receives upgrade,
  // it cleans up its WebRTC connection and notifies us via this callback.
  // The useGroupVoiceCall hook handles the `voice_call_upgrade_to_group` event independently.
  const handleUpgradedToGroup = useCallback((data) => {
    console.log('[AdminVoiceCallProvider] 1-on-1 call upgraded to group, room:', data.roomId);
    // Nothing extra to do - useVoiceCall cleaned up, useGroupVoiceCall picks up
  }, []);

  const voiceCall = useVoiceCall(socket, admin, { onUpgradedToGroup: handleUpgradedToGroup });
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
      setActiveCalls({});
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

    // Hydrate active calls from server (persistence across refresh)
    newSocket.on('active_calls_list', (calls) => {
      console.log('[AdminVoiceCallProvider] Received active calls list:', calls);
      if (calls && typeof calls === 'object') {
        setActiveCalls(calls);
      }
    });

    // Another admin claimed (accepted) the call - dismiss our notification & track active call
    newSocket.on('voice_call_claimed', (data) => {
      console.log('[AdminVoiceCallProvider] Call claimed by:', data.claimedBy?.name, 'restaurant:', data.restaurantId);
      setIncomingCall((prev) => {
        if (prev && prev.callerId === data.callerId) {
          return null; // Dismiss notification
        }
        return prev;
      });
      // Add to active calls map (keyed by restaurantId)
      if (data.restaurantId) {
        setActiveCalls(prev => ({
          ...prev,
          [data.restaurantId]: {
            callerId: data.callerId,
            claimedBy: data.claimedBy,
            restaurantId: data.restaurantId,
            restaurantName: data.restaurantName,
          },
        }));
      }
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

  // Clear active call entries when calls end
  useEffect(() => {
    if (!socket) return;

    const handleCallEnded = () => {
      // When OUR call ends, we don't know which restaurantId - clear all (rare edge case)
      // The claimed_cleared event handles the specific restaurant cleanup
    };

    const handleClaimedCleared = (data) => {
      if (data?.restaurantId) {
        setActiveCalls(prev => {
          const next = { ...prev };
          delete next[data.restaurantId];
          return next;
        });
      } else {
        // Fallback: clear by callerId
        setActiveCalls(prev => {
          const next = { ...prev };
          for (const [rid, info] of Object.entries(next)) {
            if (info.callerId === data?.callerId) {
              delete next[rid];
            }
          }
          return next;
        });
      }
    };

    const handleCancelled = (data) => {
      // Call was cancelled before being answered - remove from active calls
      setActiveCalls(prev => {
        const next = { ...prev };
        for (const [rid, info] of Object.entries(next)) {
          if (info.callerId === data?.callerId) {
            delete next[rid];
          }
        }
        return next;
      });
    };

    socket.on('voice_call_ended', handleCallEnded);
    socket.on('voice_call_cancelled', handleCancelled);
    socket.on('voice_call_claimed_cleared', handleClaimedCleared);
    return () => {
      socket.off('voice_call_ended', handleCallEnded);
      socket.off('voice_call_cancelled', handleCancelled);
      socket.off('voice_call_claimed_cleared', handleClaimedCleared);
    };
  }, [socket]);

  // Track which call is being joined (for loading state in UI)
  const [joiningCallRestaurantId, setJoiningCallRestaurantId] = useState(null);
  const joiningTimeoutRef = useRef(null);

  // Clear joining state when group call becomes active
  useEffect(() => {
    if (groupCall.groupCallState === 'active') {
      setJoiningCallRestaurantId(null);
      if (joiningTimeoutRef.current) clearTimeout(joiningTimeoutRef.current);
    }
  }, [groupCall.groupCallState]);

  // Join an ongoing 1-on-1 call for a specific restaurant (converts to group)
  const handleJoinOngoingCall = useCallback((restaurantId) => {
    const callInfo = restaurantId ? activeCalls[restaurantId] : Object.values(activeCalls)[0];
    if (callInfo && socket) {
      setJoiningCallRestaurantId(callInfo.restaurantId);
      socket.emit('voice_call_join_ongoing', { callerId: callInfo.callerId });
      // Remove from active calls since we're now in the call
      if (callInfo.restaurantId) {
        setActiveCalls(prev => {
          const next = { ...prev };
          delete next[callInfo.restaurantId];
          return next;
        });
      }
      // Timeout: clear joining state after 5s if group call doesn't start
      if (joiningTimeoutRef.current) clearTimeout(joiningTimeoutRef.current);
      joiningTimeoutRef.current = setTimeout(() => {
        setJoiningCallRestaurantId(null);
      }, 5000);
    }
  }, [activeCalls, socket]);

  // Backward compat: activeCallInfo returns first active call (for floating button)
  const activeCallInfo = Object.values(activeCalls)[0] || null;

  const value = {
    voiceCall,
    groupCall,
    incomingCall,
    activeCallInfo,     // Single call (backward compat for floating button / header indicator)
    activeCalls,        // All active calls map { restaurantId: callInfo }
    connectedAdmins,
    onlineRestaurants,
    handleJoinOngoingCall,
    joiningCallRestaurantId, // Loading state when joining an ongoing call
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
        onReject={() => groupCall.dismissIncomingGroupCall()}
      />

      {/* Global 1-on-1 voice call modal (hidden when group call is active) */}
      {groupCall.groupCallState === 'idle' && (
        <VoiceCallModal
          callState={voiceCall.callState}
          isMuted={voiceCall.isMuted}
          error={voiceCall.error}
          remoteUser={voiceCall.remoteUser}
          remoteStream={voiceCall.remoteStream}
          onEndCall={voiceCall.endCall}
          onToggleMute={voiceCall.toggleMute}
          onQuickAction={(action) => {
            if (action === 'conversation') {
              navigate('/admin/messaging');
            } else if (action === 'restaurant') {
              navigate('/admin');
            }
          }}
        />
      )}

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
