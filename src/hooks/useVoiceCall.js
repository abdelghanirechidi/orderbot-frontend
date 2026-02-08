import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Ultra-optimized WebRTC voice call hook (P2P, zero infrastructure cost)
 * - Uses free STUN servers (Google/Mozilla)
 * - Audio-only for minimal bandwidth
 * - Opus codec for best compression
 * - Echo cancellation & noise suppression enabled
 * Version: 1.2.0 - Fixed audio, notes/tags, callId tracking
 */

// Free STUN servers
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com:3478' },
  ],
};

// Optimized audio constraints
const AUDIO_CONSTRAINTS = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000, // Opus optimal rate
    channelCount: 1, // Mono to save bandwidth
  },
  video: false,
};

export const useVoiceCall = (socket, user, { onUpgradedToGroup } = {}) => {
  const [callState, setCallState] = useState('idle'); // idle, initiating, ringing, connecting, connected, ended
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState(null);
  const [remoteUser, setRemoteUser] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callId, setCallId] = useState(null);

  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const targetIdRef = useRef(null);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    remoteStreamRef.current = null;
    targetIdRef.current = null;
    setRemoteStream(null);
    setCallState('idle');
    setIsMuted(false);
    setError(null);
    setRemoteUser(null);
    setCallId(null);
  }, []);

  // Initialize peer connection
  const createPeerConnection = useCallback(async () => {
    try {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      // Get local audio stream with optimization
      const stream = await navigator.mediaDevices.getUserMedia(AUDIO_CONSTRAINTS);
      localStreamRef.current = stream;

      // Add local tracks to peer connection
      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });

      // Handle remote stream - set BOTH ref and state to trigger re-renders
      pc.ontrack = (event) => {
        console.log('[WebRTC] Remote track received');
        remoteStreamRef.current = event.streams[0];
        setRemoteStream(event.streams[0]);
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket && targetIdRef.current) {
          socket.emit('voice_call_ice_candidate', {
            targetId: targetIdRef.current,
            candidate: event.candidate,
          });
        }
      };

      // Connection state changes
      pc.onconnectionstatechange = () => {
        console.log('[WebRTC] Connection state:', pc.connectionState);

        if (pc.connectionState === 'connected') {
          setCallState('connected');
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          setError('Connection failed');
          cleanup();
        }
      };

      // ICE connection state changes
      pc.oniceconnectionstatechange = () => {
        console.log('[WebRTC] ICE state:', pc.iceConnectionState);

        if (pc.iceConnectionState === 'failed') {
          setError('Connection failed. Please check your network.');
          cleanup();
        }
      };

      peerConnectionRef.current = pc;
      return pc;
    } catch (err) {
      console.error('[WebRTC] Failed to create peer connection:', err);
      setError('Failed to access microphone. Please check permissions.');
      setCallState('idle');
      throw err;
    }
  }, [socket, cleanup]);

  // Initiate call (restaurant -> admin OR admin -> restaurant)
  const initiateCall = useCallback((restaurantId = null, restaurantName = null) => {
    if (!socket) {
      console.error('[Call] No socket connection');
      setError('Not connected to server');
      return;
    }

    console.log('[Call] Initiating call, socket connected:', socket.connected);

    try {
      setCallState('ringing');
      setError(null);

      // If restaurantId provided, it's an admin calling a restaurant
      const data = restaurantId ? { restaurantId, restaurantName } : {};

      // Send initiate signal to server FIRST (before mic access)
      console.log('[Call] Emitting voice_call_initiate', data);
      socket.emit('voice_call_initiate', data);

      // Store remote user info if calling a restaurant
      if (restaurantId) {
        setRemoteUser({ restaurantName, restaurantId });
      }

      // Mic access will happen when admin accepts (in handleAccepted)
    } catch (err) {
      console.error('[Call] Failed to initiate:', err);
      setError(err.message || 'Failed to start call');
      cleanup();
    }
  }, [socket, cleanup]);

  // Accept call (admin)
  const acceptCall = useCallback(async (callerId, callerInfo) => {
    if (!socket || !callerId) return;

    try {
      setCallState('connecting');
      setError(null);
      setRemoteUser(callerInfo);
      targetIdRef.current = callerId;

      // Create peer connection
      await createPeerConnection();

      // Notify caller
      socket.emit('voice_call_accept', { callerId });
    } catch (err) {
      console.error('[Call] Failed to accept:', err);
      setError(err.message || 'Failed to accept call');
      cleanup();
    }
  }, [socket, createPeerConnection, cleanup]);

  // Reject call (admin)
  const rejectCall = useCallback((callerId) => {
    if (!socket || !callerId) return;

    socket.emit('voice_call_reject', { callerId });
    setCallState('idle');
  }, [socket]);

  // End call - accepts notes and tags to save with the call
  const endCall = useCallback((notes = null, tags = null) => {
    if (socket) {
      // If we're still ringing (waiting for answer), cancel the call
      if (callState === 'ringing' && !targetIdRef.current) {
        console.log('[Call] Cancelling outgoing call');
        socket.emit('voice_call_cancel');
      }
      // Otherwise end normally with notes/tags
      else if (targetIdRef.current) {
        socket.emit('voice_call_end', {
          targetId: targetIdRef.current,
          notes: notes || null,
          tags: tags || null,
        });
      }
    }
    cleanup();
  }, [socket, callState, cleanup]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  }, []);

  // Get remote audio stream (kept for backward compatibility)
  const getRemoteStream = useCallback(() => remoteStreamRef.current, []);

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    // Call initiated successfully (confirmation from server)
    const handleInitiated = (data) => {
      console.log('[Call] Server confirmed call initiated, callId:', data?.callId);
      if (data?.callId) {
        setCallId(data.callId);
      }
    };

    // Call accepted by admin
    const handleAccepted = async (data) => {
      try {
        console.log('[Call] Admin accepted, getting mic access...');
        setCallState('connecting');
        targetIdRef.current = data.adminId;

        // NOW request microphone permission and create peer connection
        const pc = await createPeerConnection();

        console.log('[Call] Mic access granted, creating offer...');

        // Create offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        // Send offer to admin
        socket.emit('voice_call_offer', {
          targetId: data.adminId,
          offer,
        });
      } catch (err) {
        console.error('[Call] Failed to create offer:', err);
        setError(err.message || 'Failed to access microphone');

        // Notify admin that we failed to get mic access
        socket.emit('voice_call_error', {
          targetId: data.adminId,
          error: 'Microphone access denied or unavailable',
        });

        cleanup();
      }
    };

    // Received call offer
    const handleOffer = async (data) => {
      try {
        const pc = peerConnectionRef.current;
        if (!pc) throw new Error('No peer connection');

        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));

        // Create answer
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        // Send answer back
        socket.emit('voice_call_answer', {
          targetId: data.callerId,
          answer,
        });

        setCallState('connected');
      } catch (err) {
        console.error('[Call] Failed to handle offer:', err);
        setError('Failed to answer call');
        cleanup();
      }
    };

    // Received call answer
    const handleAnswer = async (data) => {
      try {
        const pc = peerConnectionRef.current;
        if (!pc) throw new Error('No peer connection');

        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        setCallState('connected');
      } catch (err) {
        console.error('[Call] Failed to handle answer:', err);
        setError('Failed to complete connection');
        cleanup();
      }
    };

    // Received ICE candidate
    const handleIceCandidate = async (data) => {
      try {
        const pc = peerConnectionRef.current;
        if (pc && data.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      } catch (err) {
        console.error('[Call] Failed to add ICE candidate:', err);
      }
    };

    // Call rejected
    const handleRejected = (data) => {
      setError(data.reason || 'Call rejected');
      cleanup();
    };

    // Call ended
    const handleEnded = () => {
      cleanup();
    };

    // Call error
    const handleError = (data) => {
      const errorMessage = data.error || 'Call failed';
      setError(errorMessage);

      // Keep error visible for 5 seconds before cleanup
      setTimeout(() => {
        cleanup();
      }, 5000);
    };

    // Call cancelled (caller hung up before answer)
    const handleCancelled = () => {
      console.log('[Call] Incoming call was cancelled');
      cleanup();
    };

    // Call upgraded to group - clean up 1-on-1 WebRTC connection, then let group hook take over
    const handleUpgradeToGroup = (data) => {
      console.log('[Call] Upgrading to group call, room:', data.roomId, '- cleaning up 1-on-1');
      // Close peer connection WITHOUT sending voice_call_end (the backend already handled the transition)
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      remoteStreamRef.current = null;
      targetIdRef.current = null;
      setRemoteStream(null);
      setCallState('idle');
      setIsMuted(false);
      setError(null);
      setRemoteUser(null);
      setCallId(null);
      // Notify the provider so it can coordinate with the group call hook
      if (onUpgradedToGroup) {
        onUpgradedToGroup(data);
      }
    };

    socket.on('voice_call_initiated', handleInitiated);
    socket.on('voice_call_accepted', handleAccepted);
    socket.on('voice_call_offer', handleOffer);
    socket.on('voice_call_answer', handleAnswer);
    socket.on('voice_call_ice_candidate', handleIceCandidate);
    socket.on('voice_call_rejected', handleRejected);
    socket.on('voice_call_ended', handleEnded);
    socket.on('voice_call_error', handleError);
    socket.on('voice_call_cancelled', handleCancelled);
    socket.on('voice_call_upgrade_to_group', handleUpgradeToGroup);

    return () => {
      socket.off('voice_call_initiated', handleInitiated);
      socket.off('voice_call_accepted', handleAccepted);
      socket.off('voice_call_offer', handleOffer);
      socket.off('voice_call_answer', handleAnswer);
      socket.off('voice_call_ice_candidate', handleIceCandidate);
      socket.off('voice_call_rejected', handleRejected);
      socket.off('voice_call_ended', handleEnded);
      socket.off('voice_call_error', handleError);
      socket.off('voice_call_cancelled', handleCancelled);
      socket.off('voice_call_upgrade_to_group', handleUpgradeToGroup);
    };
  }, [socket, cleanup]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    callState,
    isMuted,
    error,
    remoteUser,
    remoteStream,
    callId,
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    getRemoteStream,
  };
};
