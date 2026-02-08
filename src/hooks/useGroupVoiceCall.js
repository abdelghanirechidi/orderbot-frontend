import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Discord-style group voice call hook (WebRTC mesh topology)
 * - Each participant has a peer connection to every other participant
 * - Speaking detection via AudioContext AnalyserNode
 * - Supports admin-to-admin and admin-to-restaurant calls
 */

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com:3478' },
  ],
};

const AUDIO_CONSTRAINTS = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1,
  },
  video: false,
};

const SPEAKING_THRESHOLD = 15; // Volume threshold (0-255)
const SPEAKING_POLL_INTERVAL = 100; // ms
const SPEAKING_DEBOUNCE = 300; // ms

export const useGroupVoiceCall = (socket, user) => {
  const [groupCallState, setGroupCallState] = useState('idle'); // idle, creating, active
  const [roomId, setRoomId] = useState(null);
  const [callId, setCallId] = useState(null);
  const [participants, setParticipants] = useState([]); // [{ id, name, type, socketId, stream, isSpeaking, isMuted }]
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState(null);
  const [incomingGroupCall, setIncomingGroupCall] = useState(null);

  const localStreamRef = useRef(null);
  const peerConnectionsRef = useRef(new Map()); // socketId -> RTCPeerConnection
  const pendingConnectionsRef = useRef(new Set()); // guard against concurrent createPeerConnection calls
  const remoteStreamsRef = useRef(new Map()); // socketId -> MediaStream
  const speakingAnalysersRef = useRef(new Map()); // socketId -> { analyser, dataArray, intervalId }
  const speakingTimeoutsRef = useRef(new Map()); // socketId -> timeoutId
  const roomIdRef = useRef(null);
  const selfSocketIdRef = useRef(null);

  // Get local audio stream
  const getLocalStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    const stream = await navigator.mediaDevices.getUserMedia(AUDIO_CONSTRAINTS);
    localStreamRef.current = stream;
    return stream;
  }, []);

  // Set up speaking detection for a stream
  const setupSpeakingDetection = useCallback((socketId, stream) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const intervalId = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        const volume = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

        if (volume > SPEAKING_THRESHOLD) {
          // Clear debounce timeout
          const existingTimeout = speakingTimeoutsRef.current.get(socketId);
          if (existingTimeout) clearTimeout(existingTimeout);

          setParticipants(prev =>
            prev.map(p => p.socketId === socketId ? { ...p, isSpeaking: true } : p)
          );

          // Set debounce to stop speaking
          const timeout = setTimeout(() => {
            setParticipants(prev =>
              prev.map(p => p.socketId === socketId ? { ...p, isSpeaking: false } : p)
            );
          }, SPEAKING_DEBOUNCE);
          speakingTimeoutsRef.current.set(socketId, timeout);
        }
      }, SPEAKING_POLL_INTERVAL);

      speakingAnalysersRef.current.set(socketId, { analyser, dataArray, intervalId, audioCtx });
    } catch (err) {
      console.error('[GroupCall] Speaking detection error:', err);
    }
  }, []);

  // Clean up speaking detection
  const cleanupSpeakingDetection = useCallback((socketId) => {
    const data = speakingAnalysersRef.current.get(socketId);
    if (data) {
      clearInterval(data.intervalId);
      data.audioCtx.close().catch(() => {});
      speakingAnalysersRef.current.delete(socketId);
    }
    const timeout = speakingTimeoutsRef.current.get(socketId);
    if (timeout) {
      clearTimeout(timeout);
      speakingTimeoutsRef.current.delete(socketId);
    }
  }, []);

  // Create peer connection to a specific participant (with race guard)
  const createPeerConnection = useCallback(async (targetSocketId, isInitiator) => {
    // Don't create duplicate connections
    if (peerConnectionsRef.current.has(targetSocketId)) {
      console.log('[GroupCall] PC already exists for:', targetSocketId);
      return peerConnectionsRef.current.get(targetSocketId);
    }
    // Race guard: prevent concurrent creation for same target
    if (pendingConnectionsRef.current.has(targetSocketId)) {
      console.log('[GroupCall] PC creation already pending for:', targetSocketId);
      return null;
    }
    pendingConnectionsRef.current.add(targetSocketId);

    try {
      const localStream = await getLocalStream();
      const pc = new RTCPeerConnection(ICE_SERVERS);

      // Add local tracks
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });

      // Handle remote stream (with null safety)
      pc.ontrack = (event) => {
        console.log('[GroupCall] Remote track from:', targetSocketId);
        const remoteStream = event.streams?.[0];
        if (!remoteStream) {
          console.warn('[GroupCall] No stream in ontrack event');
          return;
        }
        remoteStreamsRef.current.set(targetSocketId, remoteStream);
        setupSpeakingDetection(targetSocketId, remoteStream);
        setParticipants(prev =>
          prev.map(p => p.socketId === targetSocketId ? { ...p, stream: remoteStream } : p)
        );
      };

      // ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('group_call_ice_candidate', {
            targetId: targetSocketId,
            candidate: event.candidate,
            roomId: roomIdRef.current,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log(`[GroupCall] Connection to ${targetSocketId}:`, pc.connectionState);
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          cleanupPeerConnection(targetSocketId);
        }
      };

      peerConnectionsRef.current.set(targetSocketId, pc);

      // If initiator, create and send offer
      if (isInitiator) {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('group_call_offer', {
          targetId: targetSocketId,
          offer,
          roomId: roomIdRef.current,
        });
      }

      return pc;
    } finally {
      pendingConnectionsRef.current.delete(targetSocketId);
    }
  }, [socket, getLocalStream, setupSpeakingDetection]);

  // Clean up a single peer connection
  const cleanupPeerConnection = useCallback((socketId) => {
    const pc = peerConnectionsRef.current.get(socketId);
    if (pc) {
      pc.close();
      peerConnectionsRef.current.delete(socketId);
    }
    remoteStreamsRef.current.delete(socketId);
    cleanupSpeakingDetection(socketId);
  }, [cleanupSpeakingDetection]);

  // Full cleanup
  const cleanup = useCallback(() => {
    // Close all peer connections
    peerConnectionsRef.current.forEach((pc, socketId) => {
      pc.close();
      cleanupSpeakingDetection(socketId);
    });
    peerConnectionsRef.current.clear();
    remoteStreamsRef.current.clear();

    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    roomIdRef.current = null;
    setRoomId(null);
    setCallId(null);
    setGroupCallState('idle');
    setParticipants([]);
    setIsMuted(false);
    setError(null);
    setIncomingGroupCall(null);
  }, [cleanupSpeakingDetection]);

  // Create a group call
  const createGroupCall = useCallback(async () => {
    if (!socket) return;
    try {
      setGroupCallState('creating');
      setError(null);
      await getLocalStream();

      // Set up speaking detection for self
      setupSpeakingDetection('self', localStreamRef.current);

      socket.emit('group_call_create');
    } catch (err) {
      setError('Failed to access microphone');
      setGroupCallState('idle');
    }
  }, [socket, getLocalStream, setupSpeakingDetection]);

  // Invite someone to the group call (admin by socketId, or restaurant by restaurantId)
  const inviteToGroupCall = useCallback((targetSocketId, targetName, targetRestaurantId = null) => {
    if (!socket || !roomIdRef.current) return;
    socket.emit('group_call_invite', {
      roomId: roomIdRef.current,
      targetSocketId: targetRestaurantId ? null : targetSocketId,
      targetName,
      targetRestaurantId,
    });
  }, [socket]);

  // Join a group call (accept invitation)
  const joinGroupCall = useCallback(async (targetRoomId) => {
    if (!socket) return;
    try {
      setGroupCallState('creating');
      setError(null);
      await getLocalStream();

      setupSpeakingDetection('self', localStreamRef.current);

      roomIdRef.current = targetRoomId;
      setRoomId(targetRoomId);
      setIncomingGroupCall(null);

      socket.emit('group_call_join', { roomId: targetRoomId });
    } catch (err) {
      setError('Failed to access microphone');
      setGroupCallState('idle');
    }
  }, [socket, getLocalStream, setupSpeakingDetection]);

  // Leave the group call
  const leaveGroupCall = useCallback(() => {
    if (socket && roomIdRef.current) {
      socket.emit('group_call_leave', { roomId: roomIdRef.current });
    }
    cleanup();
  }, [socket, cleanup]);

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

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    // Group call created successfully
    const handleCreated = (data) => {
      console.log('[GroupCall] Room created:', data.roomId);
      roomIdRef.current = data.roomId;
      selfSocketIdRef.current = socket.id;
      setRoomId(data.roomId);
      setCallId(data.callId);
      setGroupCallState('active');
      setParticipants(data.participants.map(p => ({
        ...p,
        stream: p.socketId === socket.id ? localStreamRef.current : null,
        isSelf: p.socketId === socket.id,
        isSpeaking: false,
        isMuted: false,
      })));
    };

    // Joined an existing group call
    const handleJoined = async (data) => {
      console.log('[GroupCall] Joined room, existing participants:', data.participants.length);
      setCallId(data.callId);
      setGroupCallState('active');

      // Determine participant type from user role
      const selfType = user?.role === 'superadmin' ? 'admin' : 'restaurant';

      // Set initial participants (self + existing)
      selfSocketIdRef.current = socket.id;
      const selfInfo = {
        id: user?.id,
        name: user?.name || user?.username || 'Moi',
        type: selfType,
        socketId: socket.id,
        stream: localStreamRef.current,
        isSelf: true,
        isSpeaking: false,
        isMuted: false,
      };

      const existingWithStreams = data.participants.map(p => ({
        ...p,
        stream: null,
        isSelf: false,
        isSpeaking: false,
        isMuted: false,
      }));

      setParticipants([selfInfo, ...existingWithStreams]);

      // Create peer connections to all existing participants (I'm the initiator)
      for (const participant of data.participants) {
        await createPeerConnection(participant.socketId, true);
      }
    };

    // New participant joined
    const handleParticipantJoined = (data) => {
      console.log('[GroupCall] New participant:', data.participant.name);
      setParticipants(prev => {
        // Prevent duplicate: check if participant already exists
        if (prev.some(p => p.socketId === data.participant.socketId)) {
          return prev;
        }
        return [
          ...prev,
          { ...data.participant, stream: null, isSelf: false, isSpeaking: false, isMuted: false },
        ];
      });
      // They will send us an offer, we wait for it
    };

    // Participant left
    const handleParticipantLeft = (data) => {
      console.log('[GroupCall] Participant left:', data.name);
      cleanupPeerConnection(data.socketId);
      setParticipants(prev => prev.filter(p => p.socketId !== data.socketId));
    };

    // WebRTC offer from a peer in the group
    const handleGroupOffer = async (data) => {
      try {
        const pc = await createPeerConnection(data.fromId, false);
        if (!pc) {
          console.warn('[GroupCall] Could not create PC for offer from:', data.fromId, '- retrying in 500ms');
          // Race guard blocked it, retry after a short delay
          await new Promise(resolve => setTimeout(resolve, 500));
          const retryPc = await createPeerConnection(data.fromId, false);
          if (!retryPc) {
            console.error('[GroupCall] Retry failed for offer from:', data.fromId);
            return;
          }
          await retryPc.setRemoteDescription(new RTCSessionDescription(data.offer));
          const answer = await retryPc.createAnswer();
          await retryPc.setLocalDescription(answer);
          socket.emit('group_call_answer', {
            targetId: data.fromId,
            answer,
            roomId: data.roomId,
          });
          return;
        }
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('group_call_answer', {
          targetId: data.fromId,
          answer,
          roomId: data.roomId,
        });
      } catch (err) {
        console.error('[GroupCall] Error handling offer:', err);
      }
    };

    // WebRTC answer from a peer
    const handleGroupAnswer = async (data) => {
      try {
        const pc = peerConnectionsRef.current.get(data.fromId);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        }
      } catch (err) {
        console.error('[GroupCall] Error handling answer:', err);
      }
    };

    // ICE candidate from a peer
    const handleGroupIce = async (data) => {
      try {
        const pc = peerConnectionsRef.current.get(data.fromId);
        if (pc && data.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      } catch (err) {
        console.error('[GroupCall] Error adding ICE:', err);
      }
    };

    // Incoming group call invitation
    const handleIncoming = (data) => {
      console.log('[GroupCall] Incoming invitation from:', data.inviter.name);
      setIncomingGroupCall({
        roomId: data.roomId,
        inviter: data.inviter,
        participantCount: data.participantCount,
      });
    };

    // Error
    const handleError = (data) => {
      setError(data.error);
      setTimeout(() => setError(null), 5000);
    };

    // Group call ended by server (e.g., last participant left)
    const handleGroupEnded = (data) => {
      console.log('[GroupCall] Call ended by server:', data?.reason);
      cleanup();
    };

    // Confirmation that we left the group call
    const handleGroupLeft = (data) => {
      console.log('[GroupCall] Confirmed left room:', data?.roomId);
      // cleanup() is already called in leaveGroupCall, this is just a server confirmation
    };

    // Handle upgrade from 1-on-1 call to group call
    const handleUpgradeToGroup = async (data) => {
      console.log('[GroupCall] Upgrading from 1-on-1 to group, room:', data.roomId);
      try {
        setGroupCallState('creating');
        setError(null);
        await getLocalStream();
        setupSpeakingDetection('self', localStreamRef.current);

        roomIdRef.current = data.roomId;
        setRoomId(data.roomId);
        setCallId(data.callId);
        setGroupCallState('active');

        // Determine type from user role
        const selfType = user?.role === 'superadmin' ? 'admin' : 'restaurant';

        // Set participants (self + others)
        selfSocketIdRef.current = socket.id;
        const selfInfo = {
          id: user?.id,
          name: user?.name || user?.username || 'Moi',
          type: selfType,
          socketId: socket.id,
          stream: localStreamRef.current,
          isSelf: true,
          isSpeaking: false,
          isMuted: false,
        };

        const others = data.participants
          .filter(p => p.socketId !== socket.id)
          .map(p => ({ ...p, stream: null, isSelf: false, isSpeaking: false, isMuted: false }));

        setParticipants([selfInfo, ...others]);

        // Create peer connections to other participants
        // The joiner (Admin 2) will initiate to us, so we wait (non-initiator) for them.
        // For connections between other upgrade participants, use socket ID polarity to avoid glare.
        for (const participant of others) {
          if (participant.socketId === data.joinerId) {
            // Joiner will send us an offer - create non-initiator PC ready to receive
            await createPeerConnection(participant.socketId, false);
          } else {
            // Other upgrade participant - use polarity: lower socketId initiates
            const shouldInitiate = socket.id < participant.socketId;
            await createPeerConnection(participant.socketId, shouldInitiate);
          }
        }
      } catch (err) {
        console.error('[GroupCall] Error upgrading to group:', err);
        setError('Failed to upgrade to group call');
        setGroupCallState('idle');
      }
    };

    socket.on('group_call_created', handleCreated);
    socket.on('group_call_joined', handleJoined);
    socket.on('group_call_participant_joined', handleParticipantJoined);
    socket.on('group_call_participant_left', handleParticipantLeft);
    socket.on('group_call_offer', handleGroupOffer);
    socket.on('group_call_answer', handleGroupAnswer);
    socket.on('group_call_ice_candidate', handleGroupIce);
    socket.on('group_call_incoming', handleIncoming);
    socket.on('group_call_error', handleError);
    socket.on('group_call_ended', handleGroupEnded);
    socket.on('group_call_left', handleGroupLeft);
    socket.on('voice_call_upgrade_to_group', handleUpgradeToGroup);

    return () => {
      socket.off('group_call_created', handleCreated);
      socket.off('group_call_joined', handleJoined);
      socket.off('group_call_participant_joined', handleParticipantJoined);
      socket.off('group_call_participant_left', handleParticipantLeft);
      socket.off('group_call_offer', handleGroupOffer);
      socket.off('group_call_answer', handleGroupAnswer);
      socket.off('group_call_ice_candidate', handleGroupIce);
      socket.off('group_call_incoming', handleIncoming);
      socket.off('group_call_error', handleError);
      socket.off('group_call_ended', handleGroupEnded);
      socket.off('group_call_left', handleGroupLeft);
      socket.off('voice_call_upgrade_to_group', handleUpgradeToGroup);
    };
  }, [socket, user, createPeerConnection, cleanupPeerConnection, getLocalStream, setupSpeakingDetection]);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  // Dismiss incoming group call notification without joining
  const dismissIncomingGroupCall = useCallback(() => {
    setIncomingGroupCall(null);
  }, []);

  return {
    groupCallState,
    roomId,
    callId,
    participants,
    isMuted,
    error,
    incomingGroupCall,
    createGroupCall,
    inviteToGroupCall,
    joinGroupCall,
    leaveGroupCall,
    dismissIncomingGroupCall,
    toggleMute,
  };
};
