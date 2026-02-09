// Shared WebRTC configuration for voice calls
export const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com:3478' },
  ],
};

export const AUDIO_CONSTRAINTS = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1,
  },
  video: false,
};

export const MAX_GROUP_PARTICIPANTS = 5;
export const SPEAKING_THRESHOLD = 30;
export const SPEAKING_POLL_INTERVAL = 100;
export const SPEAKING_DEBOUNCE = 500;
