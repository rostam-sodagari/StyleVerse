import DailyIframe from '@daily-co/daily-js';

const DAILY_API_KEY = import.meta.env.VITE_DAILY_API_KEY;

// Use direct API URL in production; proxy only works in dev
const DAILY_API_BASE =
  import.meta.env.DEV
    ? '/api/daily'  // Vite dev proxy
    : 'https://api.daily.co';

/**
 * Create or get a Daily.co room via the REST API.
 * If the room already exists (friend created it first), fetch it instead.
 */
export async function createRoom(roomName) {
  const url = `${DAILY_API_BASE}/v1/rooms`;
  console.log('[Daily] Creating room at:', url);

  // Try creating the room first
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DAILY_API_KEY}`,
    },
    body: JSON.stringify({
      name: roomName,
      privacy: 'public',
      properties: {
        exp: Math.floor(Date.now() / 1000) + 1800, // 30 min expiry
        max_participants: 2,
        enable_chat: false,
        start_video_off: false,
        start_audio_off: false,
      },
    }),
  });

  if (res.ok) {
    const data = await res.json();
    return data;
  }

  // Room might already exist — fetch it instead
  const getUrl = `${DAILY_API_BASE}/v1/rooms/${roomName}`;
  const getRes = await fetch(getUrl, {
    headers: {
      'Authorization': `Bearer ${DAILY_API_KEY}`,
    },
  });

  if (getRes.ok) {
    const data = await getRes.json();
    return data;
  }

  // Both failed
  const errText = await res.text();
  console.error('[Daily] create room failed:', res.status, errText);
  throw new Error(`Failed to create/get room: ${errText || res.status}`);
}

/**
 * Create a Daily.co call object and join the room
 * @param {string} roomUrl - The Daily.co room URL
 * @param {MediaStreamTrack} [customVideoTrack] - Optional custom video track (e.g. Lucy AI output)
 * @returns {DailyCall} The call object
 */
export async function joinRoom(roomUrl, customVideoTrack) {
  const callObject = DailyIframe.createCallObject();

  const joinOptions = {
    url: roomUrl,
  };

  // If we have a custom video track (Lucy output), use it instead of raw camera
  if (customVideoTrack) {
    joinOptions.videoSource = customVideoTrack;
  }

  await callObject.join(joinOptions);
  return callObject;
}

/**
 * Get the local camera stream
 */
export async function getCameraStream() {
  // Try 1080p first, fallback to 720p if unavailable
  const constraints = {
    video: {
      width: { ideal: 1920, min: 1280 },
      height: { ideal: 1080, min: 720 },
      facingMode: 'user',
    },
    audio: true,
  };
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    const videoTrack = stream.getVideoTracks()[0];
    const settings = videoTrack.getSettings();
    console.log('[Camera] Resolution:', settings.width, 'x', settings.height);
    return stream;
  } catch (err) {
    console.warn('[Camera] 1080p failed, trying 720p:', err);
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720, facingMode: 'user' },
      audio: true,
    });
    return stream;
  }
}

/**
 * Leave the room and destroy the call object
 */
export async function leaveRoom(callObject) {
  if (callObject) {
    await callObject.leave();
    callObject.destroy();
  }
}

/**
 * Send app data through Daily.co's data channel (for outfit sync, love-it votes, etc.)
 */
export function sendAppData(callObject, data) {
  if (callObject) {
    callObject.sendAppMessage(data, '*');
  }
}
