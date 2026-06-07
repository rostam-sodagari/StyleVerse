import { fal } from '@fal-ai/client';

const FAL_KEY = import.meta.env.VITE_FAL_KEY;

fal.config({
  credentials: FAL_KEY,
});

const LUCY_ENDPOINT = 'decart/lucy2-vton/realtime';

// Nano Banana (Gemini 2.5 Flash Image edit) — composes the shareable "photo together"
const LUCY_PHOTO_ENDPOINT = 'fal-ai/nano-banana/edit';

const DEFAULT_PROMPT =
  'Substitute the current top with the outfit from the reference image, matching its color, material, and fit';

// Use direct API URL in production; proxy only works in dev
const FAL_API_BASE =
  import.meta.env.DEV
    ? '/api/fal'  // Vite dev proxy
    : 'https://rest.fal.ai';

/**
 * Get a temporary auth token from fal.ai for realtime WebSocket connections.
 */
async function getFalToken(appId) {
  // appId arrives as a full endpoint path e.g. "decart/lucy2-vton/realtime".
  // fal's /tokens/ endpoint wants the app alias ("lucy2-vton") in allowed_apps.
  const parts = appId.split('/');
  const alias = parts.length >= 2 ? parts[1] : appId;

  const url = `${FAL_API_BASE}/tokens/`;
  console.log('[fal] Getting token from:', url);

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Key ${FAL_KEY}`,
    },
    body: JSON.stringify({
      allowed_apps: [alias],
      token_expiration: 120,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('[fal] Token request failed:', res.status, errText);
    throw new Error(`Failed to get fal token: ${res.status} ${errText}`);
  }

  // The endpoint returns the token as a bare JSON string (older proxies wrap it in { detail }).
  const data = await res.json();
  if (typeof data === 'string') return data;
  return data.token || data.key || data.detail;
}

/**
 * Upload a local image file to fal.ai storage and return a public URL.
 * Lucy needs publicly accessible URLs — localhost paths won't work.
 */
export async function uploadGarmentImage(path) {
  // If already a full URL (http/https), return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  if (!path) return null;

  try {
    console.log('[Lucy] Fetching local image:', path);
    // ngrok-skip-browser-warning bypasses ngrok free-tier's HTML interstitial,
    // which otherwise replaces the image with a warning page (ERR_NGROK_6024).
    const response = await fetch(path, {
      headers: { 'ngrok-skip-browser-warning': 'true' },
    });
    if (!response.ok) throw new Error(`Failed to fetch ${path}: ${response.status}`);

    const blob = await response.blob();
    console.log('[Lucy] Image fetched:', blob.size, 'bytes, type:', blob.type);

    // Guard: if we got HTML back (e.g. an interstitial/proxy page), don't upload it
    // as a fake garment image — fail loudly so it doesn't silently use Lucy's default.
    if (blob.type && !blob.type.startsWith('image/')) {
      throw new Error(`Expected an image at ${path} but got "${blob.type}" (${blob.size} bytes)`);
    }

    const file = new File([blob], 'garment.png', { type: blob.type || 'image/png' });

    console.log('[Lucy] Uploading to fal.ai storage...');
    const url = await fal.storage.upload(file);
    console.log('[Lucy] Upload complete:', url);
    return url;
  } catch (err) {
    console.error('[Lucy] Upload FAILED:', err);
    return null;
  }
}

/**
 * Inject bandwidth hint into SDP to request higher bitrate from Lucy.
 * Adds b=AS:2500 (2.5 Mbps) to the video m-line.
 */
function injectBandwidthHint(sdp, kbps = 2500) {
  const lines = sdp.split('\n');
  let inVideo = false;
  let result = [];
  for (const line of lines) {
    if (line.startsWith('m=video')) inVideo = true;
    if (line.startsWith('m=audio')) inVideo = false;
    result.push(line);
    // Insert bandwidth line right after the m-line
    if (inVideo && line.startsWith('m=video')) {
      result.push(`b=AS:${kbps}`);
    }
  }
  return result.join('\n');
}

/**
 * Upload an in-memory image blob (e.g. a captured video frame) to fal storage,
 * returning a public URL usable as a model input.
 */
export async function uploadImageBlob(blob, name = 'frame.jpg') {
  const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
  return await fal.storage.upload(file);
}

/**
 * Compose a shareable "photo together" from one or two restyled frames using
 * Nano Banana (Gemini 2.5 Flash Image edit). Returns the result image URL.
 *
 * @param {string[]} imageUrls - 1 (solo) or 2 (both people) public image URLs
 * @param {{ solo?: boolean }} opts
 */
export async function composeStylePhoto(imageUrls, { solo = false } = {}) {
  const prompt = solo
    ? 'Create a polished, editorial full-body fashion photo of the person in the reference image, wearing the exact same outfit. Place them against a stylish, photogenic background with flattering, cohesive lighting. Keep their face, hairstyle and outfit identical to the reference. Sharp, high-quality, magazine look.'
    : 'Create a polished, editorial full-body fashion photo of the two people from the reference images standing side by side as friends, each wearing the exact same outfit they have on. Place them together against a single stylish, photogenic background with cohesive, flattering lighting. Keep each person\'s face, hairstyle and outfit identical to their reference image. Sharp, high-quality, magazine lookbook style.';

  const result = await fal.subscribe(LUCY_PHOTO_ENDPOINT, {
    input: {
      prompt,
      image_urls: imageUrls,
      num_images: 1,
      output_format: 'jpeg',
    },
    logs: false,
  });

  const data = (result && result.data) ? result.data : result;
  const url =
    data?.images?.[0]?.url ||
    data?.image?.url ||
    (typeof data?.images?.[0] === 'string' ? data.images[0] : null);
  if (!url) throw new Error('Nano Banana returned no image');
  return url;
}

/**
 * Wait until ICE candidate gathering finishes, so we can send ONE offer that
 * already contains all candidates (non-trickle). The fal realtime channel only
 * keeps the latest enqueued message, so sending candidates separately is unreliable.
 */
function waitForIceGathering(pc, timeoutMs = 1500) {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }
    const check = () => {
      if (pc.iceGatheringState === 'complete') {
        pc.removeEventListener('icegatheringstatechange', check);
        resolve();
      }
    };
    pc.addEventListener('icegatheringstatechange', check);
    // Safety net: don't wait forever for a slow/blocked TURN candidate
    setTimeout(resolve, timeoutMs);
  });
}

/**
 * Connect to Lucy AI for real-time WebRTC virtual try-on.
 *
 * Protocol (confirmed from the live server's first message `{ type: 'iceservers' }`):
 *   1. Open the realtime channel — the FIRST send() is what opens the socket, so we
 *      send a small kick; the server then replies with `{ type: 'iceservers' }`.
 *   2. Build an RTCPeerConnection with those ICE servers, add the camera tracks.
 *   3. Create an SDP offer, wait for ICE gathering, and send ONE offer message
 *      (with the prompt + garment reference) — non-trickle, since this channel
 *      only delivers the latest enqueued message.
 *   4. Receive the SDP answer, set it as the remote description.
 *   5. Lucy's transformed video arrives via pc.ontrack -> onStream().
 *   6. Changing outfit = send a control message with a new reference_image_url.
 */
export function createLucyConnection({ cameraStream, outfitPrompt, garmentImageUrl, onStream, onError, onStatusChange, onLog }) {
  let peerConnection = null;
  let falConnection = null;
  let currentGarmentUrl = garmentImageUrl;
  let currentPrompt = outfitPrompt;
  let active = false;
  let offerSent = false;
  let closed = false;

  const setStatus = (status) => { if (onStatusChange) onStatusChange(status); };
  const log = (msg) => { console.log('[Lucy]', msg); if (onLog) onLog(msg); };

  // The offer is pure WebRTC signaling — the prompt + garment must be sent as a
  // SEPARATE application message. (extra="allow" lets both share the channel.)
  const sendOutfitParams = () => {
    if (!falConnection) return;
    falConnection.send({
      prompt: currentPrompt || DEFAULT_PROMPT,
      reference_image_url: currentGarmentUrl || '',
      enhance_prompt: true,
    });
    log('Outfit params sent → ' + (currentGarmentUrl ? currentGarmentUrl.slice(0, 60) + '…' : 'none'));
  };

  setStatus('connecting');
  log('Opening realtime connection to Lucy…');

  async function setupPeerConnection(iceServers) {
    if (peerConnection || closed) return; // only build once
    try {
      peerConnection = new RTCPeerConnection({ iceServers });
      log('Peer connection created');

      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => {
          const sender = peerConnection.addTrack(track, cameraStream);
          // Prefer quality over frame rate for video
          if (track.kind === 'video' && sender.setParameters) {
            const params = sender.getParameters();
            if (params.degradationPreference !== undefined) {
              params.degradationPreference = 'maintain-quality';
              sender.setParameters(params).catch(() => {});
            }
          }
          log(`Added ${track.kind} track`);
        });
      } else {
        log('⚠️ No camera stream available');
      }

      // Lucy's transformed video
      peerConnection.ontrack = (event) => {
        const stream = event.streams[0];
        log(`🎯 ontrack fired (kind=${event.track.kind})`);
        if (stream) {
          const wasActive = active;
          active = true;
          setStatus('active');
          log('Lucy stream is LIVE ✅');
          if (onStream) onStream(stream);
          // Now that media is flowing, push the selected garment + prompt.
          if (!wasActive) sendOutfitParams();
        }
      };

      peerConnection.onconnectionstatechange = () => {
        log('Connection state: ' + peerConnection.connectionState);
        if (peerConnection.connectionState === 'connected') {
          active = true;
          setStatus('active');
        } else if (
          peerConnection.connectionState === 'failed' ||
          peerConnection.connectionState === 'disconnected'
        ) {
          setStatus('error');
          log('❌ Connection ' + peerConnection.connectionState);
        }
      };

      // Non-trickle: gather all candidates, then send a single offer
      log('Creating SDP offer…');
      const offer = await peerConnection.createOffer({
        offerToReceiveVideo: true,
        offerToReceiveAudio: false,
      });
      // Inject bandwidth hint for higher quality
      offer.sdp = injectBandwidthHint(offer.sdp, 2500);
      await peerConnection.setLocalDescription(offer);
      await waitForIceGathering(peerConnection);

      if (closed || !falConnection || offerSent) return;
      offerSent = true;
      falConnection.send({
        type: 'offer',
        sdp: peerConnection.localDescription.sdp,
        prompt: currentPrompt || DEFAULT_PROMPT,
        reference_image_url: currentGarmentUrl || '',
        enhance_prompt: true,
      });
      log('Offer sent → waiting for answer…');
    } catch (err) {
      console.error('[Lucy] Peer setup failed:', err);
      setStatus('error');
      log('❌ Peer setup failed: ' + err.message);
      if (onError) onError(err);
    }
  }

  falConnection = fal.realtime.connect(LUCY_ENDPOINT, {
    connectionKey: 'lucy-vton-' + Date.now(),
    throttleInterval: 128,
    maxBuffering: 2,

    tokenProvider: async (appId) => {
      try {
        log('Fetching auth token…');
        const token = await getFalToken(appId);
        log('Auth token received ✅');
        return token;
      } catch (err) {
        log('❌ Auth token failed: ' + err.message);
        throw err;
      }
    },

    onResult: async (result) => {
      if (!result) return;

      // Step 1 response: ICE servers -> build the peer connection
      if (result.type === 'iceservers') {
        const iceServers = result.iceservers || [{ urls: 'stun:stun.l.google.com:19302' }];
        log('ICE servers received → building WebRTC peer');
        await setupPeerConnection(iceServers);
        return;
      }

      // SDP answer
      const answerSdp = result.sdp || result.answer;
      if ((result.type === 'answer' || result.sdp) && answerSdp && peerConnection) {
        try {
          await peerConnection.setRemoteDescription(
            new RTCSessionDescription({ type: 'answer', sdp: answerSdp })
          );
          log('Answer applied — remote description set ✅');
        } catch (err) {
          console.error('[Lucy] setRemoteDescription failed:', err);
          setStatus('error');
          log('❌ Answer failed: ' + err.message);
          if (onError) onError(err);
        }
        return;
      }

      // Remote ICE candidate (server -> client receive is reliable)
      if (result.candidate && peerConnection) {
        try {
          await peerConnection.addIceCandidate(new RTCIceCandidate(result.candidate));
        } catch (err) {
          console.warn('[Lucy] addIceCandidate failed:', err);
        }
        return;
      }

      console.log('[Lucy] Other result:', result.type, Object.keys(result).join(','));
    },

    onError: (error) => {
      console.error('[Lucy] realtime error:', error);
      setStatus('error');
      log('❌ Realtime error: ' + (error?.message || 'connection failed'));
      if (onError) onError(error);
    },
  });

  // Kick the socket open AND prime the garment reference up front, so Lucy's very
  // first transformed frame already uses the user's outfit instead of its default.
  // (The server replies with `iceservers` regardless of the payload we send first.)
  log('Requesting WebRTC config + priming outfit…');
  sendOutfitParams();

  return {
    /**
     * Swap outfit. Updates the desired outfit immediately (so a pending offer
     * carries it) and, once media is live, sends a control message to change it.
     */
    swapOutfit(prompt, garmentImageUrl) {
      currentPrompt = prompt || currentPrompt;
      currentGarmentUrl = garmentImageUrl;
      if (active) {
        sendOutfitParams();
      } else {
        // Not live yet — ontrack will push the latest values once media flows.
        log('Outfit queued — will apply once Lucy connects');
      }
    },

    close() {
      closed = true;
      if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
      }
      if (falConnection) {
        falConnection.close();
        falConnection = null;
      }
      setStatus('idle');
    },
  };
}
