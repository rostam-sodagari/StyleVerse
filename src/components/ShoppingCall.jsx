import React, { useState, useEffect, useRef, useCallback } from 'react';
import DailyIframe from '@daily-co/daily-js';
import { PRODUCTS, REACTIONS, BRAND_LOGOS } from '../data/products';
import { getCameraStream, leaveRoom, sendAppData } from '../services/daily';
import { createLucyConnection, uploadGarmentImage } from '../services/fal';
import VideoPane from './VideoPane';
import OutfitShelf from './OutfitShelf';
import ChatPanel from './ChatPanel';
import BothLoveIt from './BothLoveIt';
import Countdown from './Countdown';
import PhotoBooth from './PhotoBooth';
import './ShoppingCall.css';

// Draw a video frame into a rect, cropped to fill it (like object-fit: cover).
function drawCover(ctx, v, dx, dy, dw, dh) {
  const vw = v.videoWidth;
  const vh = v.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(dw / vw, dh / vh);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;
  ctx.drawImage(v, sx, sy, sw, sh, dx, dy, dw, dh);
}

// Capture the on-screen video panes (You + friend) into one image — as-is, no AI.
function captureScreenshot() {
  return new Promise((resolve, reject) => {
    const vids = Array.from(document.querySelectorAll('.call-videos video'))
      .filter((v) => v.videoWidth > 0 && v.readyState >= 2);
    if (vids.length === 0) {
      reject(new Error('Camera is off — turn it on to take a photo'));
      return;
    }
    const cols = Math.min(vids.length, 2);
    const cellW = 720;
    const H = 1280;
    const W = cellW * cols;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d0d0d';
    ctx.fillRect(0, 0, W, H);
    vids.slice(0, cols).forEach((v, i) => drawCover(ctx, v, i * cellW, 0, cellW, H));
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to capture photo'))),
      'image/jpeg',
      0.95
    );
  });
}

const FRIEND_MESSAGES = [
  'Omg this is so cute!',
  'Wait let me see that one 👀',
  'That looks amazing on you!',
  'Hmm not sure about that colour',
  'YES get that one!!',
  'Try the blazer next 🧥',
  'I love shopping like this 😍',
  'That outfit is giving ✨',
  'Okay I need everything',
  'The fit is perfect!'
];

const LUCY_IDLE_TIMEOUT = 120;

export default function ShoppingCall({ brand, sessionId, roomUrl, onEnd }) {
  const products = PRODUCTS[brand] || PRODUCTS['M&S'];
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [friendProduct, setFriendProduct] = useState(null);
  const [shelfExpanded, setShelfExpanded] = useState(false);
  const [youLove, setYouLove] = useState(false);
  const [friendLove, setFriendLove] = useState(false);
  const [bothLove, setBothLove] = useState(false);
  const [bothLoveVisible, setBothLoveVisible] = useState(false);
  const [showBuyNow, setShowBuyNow] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [countdown, setCountdown] = useState(true);
  const [callTime, setCallTime] = useState(0);
  const [messages, setMessages] = useState([
    { id: 1, type: 'system', text: `${brand} session started` },
    { id: 2, type: 'system', text: 'Connecting video call…' },
  ]);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [localStream, setLocalStream] = useState(null);
  const [lucyStream, setLucyStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callState, setCallState] = useState('connecting');
  const [lucyState, setLucyState] = useState('idle');
  const [lucyTimer, setLucyTimer] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showFlash, setShowFlash] = useState(false);
  const [showTransition, setShowTransition] = useState(false);
  const [polaroids, setPolaroids] = useState([]);
  const [sinkId, setSinkId] = useState('default');

  // Take Photo (Nano Banana "photo together")
  const [photoPhase, setPhotoPhase] = useState('idle'); // idle | countdown | composing | result
  const [photoCountdown, setPhotoCountdown] = useState(0);
  const [photoResultUrl, setPhotoResultUrl] = useState(null);
  const [photoError, setPhotoError] = useState(null);

  const chatEndRef = useRef(null);
  const nextMsgId = useRef(3);
  const callObjectRef = useRef(null);
  const lucyConnectionRef = useRef(null);
  const lucyIdleTimerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const polaroidTriggeredRef = useRef(false);
  const remoteAudioTrackRef = useRef(null);
  const remoteVideoTrackRef = useRef(null);

  // Photo refs (kept current so the data-channel handler reads fresh values)
  const photoPhaseRef = useRef('idle');
  const photoInitiatorRef = useRef(false);
  const photoBlobRef = useRef(null);
  const localStreamRef = useRef(null);
  const lucyStreamRef = useRef(null);
  const camOnRef = useRef(true);
  const isSoloRef = useRef(true);

  useEffect(() => { photoPhaseRef.current = photoPhase; }, [photoPhase]);
  useEffect(() => { localStreamRef.current = localStream; }, [localStream]);
  useEffect(() => { lucyStreamRef.current = lucyStream; }, [lucyStream]);
  useEffect(() => { camOnRef.current = camOn; }, [camOn]);
  useEffect(() => { isSoloRef.current = !remoteStream; }, [remoteStream]);

  const addMessage = useCallback((msg) => {
    setMessages(prev => [...prev, { ...msg, id: nextMsgId.current++ }]);
  }, []);

  const addPhotoMessage = useCallback((url) => {
    addMessage({ type: 'photo', image: url });
  }, [addMessage]);

  const disconnectLucy = useCallback(() => {
    if (lucyConnectionRef.current) {
      lucyConnectionRef.current.close();
      lucyConnectionRef.current = null;
    }
    setLucyStream(null);
    setLucyState('idle');
    setLucyTimer(null);

    const co = callObjectRef.current;
    const camTrack = localStream && localStream.getVideoTracks()[0];
    if (co && camTrack) {
      co.setInputDevicesAsync({ videoSource: camTrack });
    }

    if (lucyIdleTimerRef.current) {
      clearTimeout(lucyIdleTimerRef.current);
      lucyIdleTimerRef.current = null;
    }

    addMessage({ type: 'system', text: 'Lucy AI disconnected — tap an outfit to reconnect' });
  }, [localStream, addMessage]);

  const connectLucy = useCallback(async (product) => {
    if (!localStream) return;

    if (lucyConnectionRef.current) {
      addMessage({ type: 'system', text: 'Lucy is updating your outfit…' });
      const url = await uploadGarmentImage(product.garmentImage || '');
      if (url) {
        lucyConnectionRef.current.swapOutfit(product.lucyPrompt, url);
      }
      resetLucyIdleTimer();
      return;
    }

    setLucyState('connecting');
    addMessage({ type: 'system', text: 'Setting up Lucy AI try-on…' });

    try {
      addMessage({ type: 'system', text: 'Uploading outfit to Lucy…' });
      const garmentUrl = await uploadGarmentImage(product.garmentImage || '');
      if (!garmentUrl) {
        throw new Error('Failed to upload garment image');
      }
      addMessage({ type: 'system', text: 'Outfit uploaded — connecting Lucy…' });

      const lucyConn = createLucyConnection({
        cameraStream: localStream,
        outfitPrompt: product.lucyPrompt || '',
        garmentImageUrl: garmentUrl,
        onStream: (lucyMediaStream) => {
          console.log('Lucy transformed stream received');
          setLucyStream(lucyMediaStream);
          const co = callObjectRef.current;
          const lucyTrack = lucyMediaStream.getVideoTracks()[0];
          if (co && lucyTrack) {
            co.setInputDevicesAsync({ videoSource: lucyTrack });
          }
        },
        onStatusChange: (status) => {
          setLucyState(status);
        },
        onLog: (msg) => {
          addMessage({ type: 'system', text: '🔍 ' + msg });
        },
        onError: (error) => {
          console.warn('Lucy AI connection failed:', error);
          setLucyState('error');
          addMessage({ type: 'system', text: '❌ Lucy AI error — showing raw camera' });
        },
      });
      lucyConnectionRef.current = lucyConn;
      resetLucyIdleTimer();

    } catch (lucyErr) {
      console.warn('Lucy AI init failed:', lucyErr);
      setLucyState('error');
      addMessage({ type: 'system', text: 'Lucy AI unavailable — showing raw camera' });
    }
  }, [localStream, lucyState, addMessage]);

  const resetLucyIdleTimer = useCallback(() => {
    if (lucyIdleTimerRef.current) {
      clearTimeout(lucyIdleTimerRef.current);
    }

    setLucyTimer(LUCY_IDLE_TIMEOUT);
    lucyIdleTimerRef.current = setTimeout(() => {
      addMessage({ type: 'system', text: `Lucy idle for ${LUCY_IDLE_TIMEOUT}s — disconnecting to save costs` });
      disconnectLucy();
    }, LUCY_IDLE_TIMEOUT * 1000);
  }, [disconnectLucy, addMessage]);

  useEffect(() => {
    if (lucyTimer === null || lucyTimer <= 0) return;
    const interval = setInterval(() => {
      setLucyTimer(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lucyTimer]);

  useEffect(() => {
    if (countdown || !roomUrl) return;

    let cancelled = false;

    async function initCall() {
      try {
        const stream = await getCameraStream();
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        setLocalStream(stream);

        const co = DailyIframe.createCallObject();
        callObjectRef.current = co;

        await co.join({
          url: roomUrl,
          videoSource: stream.getVideoTracks()[0],
          audioSource: stream.getAudioTracks()[0],
        });

        if (cancelled) return;

        co.on('participant-joined', (event) => {
          setCallState('ready');
          addMessage({ type: 'system', text: 'Ross joined the call!' });
          console.log('[Remote] participant-joined:', event.participant?.session_id);
        });

        co.on('participant-left', () => {
          addMessage({ type: 'system', text: 'Ross left the call' });
          setRemoteStream(null);
          remoteAudioTrackRef.current = null;
          remoteVideoTrackRef.current = null;
        });

        co.on('participant-updated', (event) => {
          if (!event.participant || event.participant.local) return;
          const p = event.participant;
          console.log('[Remote] participant-updated — audio:', p.audio, 'video:', p.video, 'tracks:', Object.keys(p.tracks || {}).length);
        });

        co.on('app-message', (event) => {
          handleIncomingData(event.data);
        });

        co.on('track-started', (event) => {
          if (!event.participant || event.participant.local) return;
          const track = event.track;
          if (!track) return;

          console.log('[Remote] track-started:', track.kind, 'enabled:', track.enabled, 'label:', track.label);

          if (track.kind === 'video') {
            remoteVideoTrackRef.current = track;
            const tracks = [track];
            if (remoteAudioTrackRef.current) {
              tracks.push(remoteAudioTrackRef.current);
            }
            const remoteMediaStream = new MediaStream(tracks);
            setRemoteStream(remoteMediaStream);
            console.log('[Remote] Video track started, stream created with', tracks.length, 'tracks:', tracks.map(t => t.kind));
          } else if (track.kind === 'audio') {
            remoteAudioTrackRef.current = track;
            // If video already started, recreate stream with both tracks
            if (remoteVideoTrackRef.current) {
              const tracks = [remoteVideoTrackRef.current, track];
              const remoteMediaStream = new MediaStream(tracks);
              setRemoteStream(remoteMediaStream);
              console.log('[Remote] Audio track started, added to existing stream');
            } else {
              console.log('[Remote] Audio track started, waiting for video...');
            }
          }
        });

        co.on('track-stopped', (event) => {
          if (!event.participant || event.participant.local) return;
          const track = event.track;
          console.log('[Remote] track-stopped:', track?.kind, track?.label);
          if (track?.kind === 'video') {
            remoteVideoTrackRef.current = null;
          } else if (track?.kind === 'audio') {
            remoteAudioTrackRef.current = null;
          }
          // Only clear stream if both tracks are gone
          if (!remoteVideoTrackRef.current && !remoteAudioTrackRef.current) {
            setRemoteStream(null);
          }
        });

        setCallState('ready');
        addMessage({ type: 'system', text: 'Tap an outfit to start Lucy AI try-on' });
      } catch (err) {
        console.error('Failed to init call:', err);
        setCallState('error');
        addMessage({ type: 'system', text: 'Camera access failed — using demo mode' });
      }
    }

    initCall();

    return () => {
      cancelled = true;
    };
  }, [countdown, roomUrl]);

  useEffect(() => {
    return () => {
      if (lucyIdleTimerRef.current) {
        clearTimeout(lucyIdleTimerRef.current);
      }
      if (lucyConnectionRef.current) {
        lucyConnectionRef.current.close();
      }
      if (callObjectRef.current) {
        leaveRoom(callObjectRef.current);
      }
      if (localStream) {
        localStream.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const handleIncomingData = useCallback((data) => {
    if (!data || !data.type) return;
    switch (data.type) {
      case 'outfit-notification':
        addMessage({ type: 'system', text: `Ross is trying on the ${data.productName}` });
        if (data.productId) {
          const friendOutfit = products.find(p => p.id === data.productId);
          if (friendOutfit) setFriendProduct(friendOutfit);
        }
        break;
      case 'love-it':
        setFriendLove(data.loved);
        addMessage({ type: 'system', text: data.loved ? 'Ross loves this one!' : 'Ross changed their mind' });
        break;
      case 'chat':
        addMessage({ type: 'friend', text: data.text });
        break;
      case 'reaction':
        addMessage({ type: 'friend', text: data.emoji });
        break;
      case 'photo-start':
        // Friend started a photo — show the same countdown so you can pose.
        if (photoPhaseRef.current === 'idle') {
          photoInitiatorRef.current = false;
          setPhotoError(null);
          setPhotoCountdown(5);
          setPhotoPhase('countdown');
        }
        break;
    }
  }, [products, addMessage]);

  useEffect(() => {
    const timer = setTimeout(() => setCountdown(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (countdown) return;
    const interval = setInterval(() => setCallTime(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  useEffect(() => {
    if (countdown || callState === 'ready') return;
    const interval = setInterval(() => {
      const rand = Math.random();
      if (rand < 0.3) {
        const msg = FRIEND_MESSAGES[Math.floor(Math.random() * FRIEND_MESSAGES.length)];
        addMessage({ type: 'friend', text: msg });
      } else if (rand < 0.45) {
        const randomProduct = products[Math.floor(Math.random() * products.length)];
        setFriendProduct(randomProduct);
        addMessage({ type: 'system', text: `Ross is trying on the ${randomProduct.name}` });
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [countdown, callState, products]);

  useEffect(() => {
    setShowBuyNow((youLove && selectedProduct) || (friendLove && friendProduct));
  }, [youLove, friendLove, selectedProduct, friendProduct]);

  useEffect(() => {
    if ((youLove || friendLove) && !bothLove) {
      setBothLove(true);
      setTimeout(() => setBothLoveVisible(true), 100);
    }
  }, [youLove, friendLove, bothLove]);

  // Trigger Polaroid flash + add to wall when both love
  useEffect(() => {
    const product = youLove ? selectedProduct : friendProduct;
    if (bothLove && product && !polaroidTriggeredRef.current) {
      polaroidTriggeredRef.current = true;

      // Camera flash
      setShowFlash(true);
      setTimeout(() => setShowFlash(false), 250);

      // Add polaroid to wall after flash (only if not already on wall)
      setTimeout(() => {
        setPolaroids(prev => {
          // Skip if this product is already on the wall
          if (prev.some(p => p.product.id === product.id)) {
            return prev;
          }
          // Keep max 3 polaroids, remove oldest
          const next = [
            ...prev,
            {
              id: Date.now(),
              product: product,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              caption: `${brand} x ZYMIX`,
            }
          ];
          return next.slice(-3);
        });
      }, 400);
    }

    if (!bothLove) {
      polaroidTriggeredRef.current = false;
    }
  }, [bothLove, youLove, selectedProduct, friendProduct, brand]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-hide controls after inactivity
  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    setShowControls(true);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!showChat) {
        setShowControls(false);
      }
    }, 4000);
  }, [showChat]);

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [resetControlsTimeout]);

  const handleSelectProduct = useCallback((product) => {
    setSelectedProduct(product);
    setYouLove(false);
    setFriendLove(false);
    setBothLove(false);
    setBothLoveVisible(false);
    setShowBuyNow(false);
    addMessage({ type: 'system', text: `You are trying on the ${product.name}` });

    // Trigger outfit change transition
    setShowTransition(true);
    setTimeout(() => setShowTransition(false), 800);

    connectLucy(product);

    if (callObjectRef.current) {
      sendAppData(callObjectRef.current, { type: 'outfit-notification', productName: product.name, productId: product.id });
    }

    // Auto-collapse shelf after selection to give more room to video
    setTimeout(() => setShelfExpanded(false), 1500);
  }, [addMessage, connectLucy]);

  const handleLoveIt = useCallback(() => {
    if (!youLove) {
      setYouLove(true);
      addMessage({ type: 'system', text: 'You love this one!' });
      if (callObjectRef.current) {
        sendAppData(callObjectRef.current, { type: 'love-it', loved: true });
      }
    } else {
      setYouLove(false);
      setBothLove(false);
      setBothLoveVisible(false);
      if (callObjectRef.current) {
        sendAppData(callObjectRef.current, { type: 'love-it', loved: false });
      }
    }
  }, [youLove, addMessage]);

  const handleSendMessage = useCallback((text) => {
    addMessage({ type: 'you', text });
    if (callObjectRef.current) {
      sendAppData(callObjectRef.current, { type: 'chat', text });
    }
  }, [addMessage]);

  const handleReaction = useCallback((reaction) => {
    const id = Date.now();
    setFloatingReactions(prev => [...prev, { id, emoji: reaction.emoji }]);
    setTimeout(() => {
      setFloatingReactions(prev => prev.filter(r => r.id !== id));
    }, 1500);
    addMessage({ type: 'you', text: reaction.emoji });
    if (callObjectRef.current) {
      sendAppData(callObjectRef.current, { type: 'reaction', emoji: reaction.emoji });
    }
  }, [addMessage]);

  // ============================================
  // TAKE PHOTO (Nano Banana "photo together")
  // ============================================

  // One person taps -> both run a 5s countdown, both capture their own frame.
  const startPhoto = useCallback(() => {
    if (photoPhaseRef.current !== 'idle') return;
    photoInitiatorRef.current = true;
    photoBlobRef.current = null;
    setPhotoResultUrl(null);
    setPhotoError(null);
    if (!isSoloRef.current && callObjectRef.current) {
      sendAppData(callObjectRef.current, { type: 'photo-start' });
    }
    setPhotoCountdown(5);
    setPhotoPhase('countdown');
  }, []);

  // Countdown hit 0: the host snaps the on-screen photo; the friend was only posing.
  const doCapture = useCallback(async () => {
    if (!photoInitiatorRef.current) {
      setPhotoPhase('idle');
      return;
    }
    try {
      const blob = await captureScreenshot();
      // Stop Lucy now — the frame is captured, so halt the realtime charge.
      if (lucyConnectionRef.current) {
        disconnectLucy();
      }
      const url = URL.createObjectURL(blob);
      photoBlobRef.current = blob;
      setPhotoResultUrl(url);
      setPhotoPhase('result');
      addPhotoMessage(url);
    } catch (e) {
      console.error('[Photo] capture failed:', e);
      setPhotoError(e.message || 'Could not capture the photo');
      setPhotoPhase('result');
    }
  }, [disconnectLucy, addPhotoMessage]);

  // Countdown tick
  useEffect(() => {
    if (photoPhase !== 'countdown') return;
    if (photoCountdown <= 0) {
      doCapture();
      return;
    }
    const t = setTimeout(() => setPhotoCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [photoPhase, photoCountdown, doCapture]);

  const sharePhoto = useCallback(async () => {
    const blob = photoBlobRef.current;
    try {
      if (blob) {
        const file = new File([blob], 'styleverse.jpg', { type: blob.type || 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'StyleVerse', text: 'Our looks 💚 #StyleVerse' });
          return;
        }
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    // Fallback: open the image so it can be long-pressed / saved
    if (photoResultUrl) window.open(photoResultUrl, '_blank');
  }, [photoResultUrl]);

  const savePhoto = useCallback(() => {
    if (!photoResultUrl) return;
    const a = document.createElement('a');
    a.href = photoResultUrl;
    a.download = 'styleverse-photo.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [photoResultUrl]);

  const closePhoto = useCallback(() => {
    setPhotoPhase('idle');
    setPhotoError(null);
  }, []);

  const retakePhoto = useCallback(() => {
    setPhotoPhase('idle');
    setPhotoError(null);
    setTimeout(() => startPhoto(), 60);
  }, [startPhoto]);

  const handleEnd = useCallback(() => {
    if (lucyIdleTimerRef.current) {
      clearTimeout(lucyIdleTimerRef.current);
    }
    if (lucyConnectionRef.current) {
      lucyConnectionRef.current.close();
    }
    if (callObjectRef.current) {
      leaveRoom(callObjectRef.current);
    }
    if (localStream) {
      localStream.getTracks().forEach(t => t.stop());
    }
    onEnd();
  }, [onEnd, localStream]);

  const handleToggleMic = useCallback(() => {
    const co = callObjectRef.current;
    if (co) {
      co.setLocalAudio(!micOn);
    }
    setMicOn(!micOn);
  }, [micOn]);

  const handleToggleCam = useCallback(() => {
    const co = callObjectRef.current;
    if (co) {
      co.setLocalVideo(!camOn);
    }
    setCamOn(!camOn);
  }, [camOn]);

  const handleToggleSpeaker = useCallback(async () => {
    const nextSpeakerOn = !speakerOn;
    const newSinkId = nextSpeakerOn ? 'default' : '';
    console.log('[Speaker] Toggle clicked. nextSpeakerOn:', nextSpeakerOn, 'newSinkId:', newSinkId);

    setSinkId(newSinkId);
    setSpeakerOn(nextSpeakerOn);

    // Directly set volume on all video elements (reliable, works everywhere)
    const videoElements = document.querySelectorAll('video');
    for (const el of videoElements) {
      if (!el.muted) { // Only adjust unmuted videos (remote)
        el.volume = newSinkId === '' ? 0 : 1;
        console.log('[Speaker] Set video volume to', el.volume);
      }
    }
  }, [speakerOn]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const yourVideoStream = camOn ? (lucyStream || localStream) : null;
  const lovedProduct = youLove ? selectedProduct : friendProduct;
  const isSolo = !remoteStream;
  const selectedId = selectedProduct?.id || null;

  if (countdown) {
    return <Countdown brand={brand} onDone={() => setCountdown(false)} />;
  }

  return (
    <div className="call" onClick={resetControlsTimeout} onTouchStart={resetControlsTimeout}>
      {/* Camera flash overlay */}
      {showFlash && <div className="call-flash" />}

      {/* Outfit change transition overlay */}
      {showTransition && (
        <div className="call-transition">
          <div className="call-transition-ring" />
        </div>
      )}

      {/* Polaroid wall — floating on the right (hidden when BothLoveIt overlay is visible) */}
      {polaroids.length > 0 && !bothLoveVisible && (
        <div className="call-polaroid-wall">
          {polaroids.map((p, i) => (
            <div
              key={p.id}
              className="call-polaroid"
              style={{
                animationDelay: `${i * 0.1}s`,
                '--rotation': `${-3 + (i % 3) * 3}deg`,
                zIndex: polaroids.length - i,
              }}
            >
              <div className="call-polaroid-image">
                <img src={p.product.image} alt={p.product.name} loading="lazy" />
              </div>
              <div className="call-polaroid-meta">
                <span className="call-polaroid-caption">{p.caption}</span>
                <span className="call-polaroid-time">{p.timestamp}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating reactions */}
      <div className="call-floating-reactions">
        {floatingReactions.map(r => (
          <span key={r.id} className="call-floating-reaction">{r.emoji}</span>
        ))}
      </div>

      {/* Top bar — minimal, auto-hides */}
      <div className={`call-topbar ${showControls ? 'call-topbar--visible' : 'call-topbar--hidden'}`}>
        <div className="call-topbar-left">
          <div className="call-topbar-brand">
            <span className="call-topbar-brand-icon">
              <img src={BRAND_LOGOS[brand]} alt={brand} />
            </span>
            <span className="call-topbar-brand-name">{brand}</span>
          </div>
          {lucyState === 'active' && (
            <span className="call-topbar-lucy-dot" />
          )}
        </div>
        <div className="call-topbar-right">
          <div className="call-topbar-timer">{formatTime(callTime)}</div>
          <button className={`call-topbar-chat-toggle ${showChat ? 'call-topbar-chat-toggle--active' : ''}`} onClick={() => setShowChat(!showChat)} aria-label="Toggle chat">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.2 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.2-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="call-topbar-end" onClick={handleEnd} aria-label="End call">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Video panes — full width, edge to edge */}
      <div className={`call-videos ${isSolo ? 'call-videos--solo' : ''}`}>
        <VideoPane
          name="You"
          isYou={true}
          loveIt={false}
          camOn={camOn}
          color="green"
          videoStream={yourVideoStream}
          lucyActive={lucyState === 'active'}
          isSolo={isSolo}
          sinkId={sinkId}
        />
        {remoteStream && (
          <VideoPane
            name="Ross"
            isYou={false}
            loveIt={friendLove}
            camOn={true}
            color="purple"
            videoStream={remoteStream}
            lucyActive={false}
            isSolo={false}
            sinkId={sinkId}
          />
        )}
      </div>

      {/* Chat overlay — bottom panel, doesn't shrink video */}
      {showChat && (
        <div className="call-chat-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="call-chat-overlay-backdrop" onClick={() => setShowChat(false)} />
          <div className="call-chat-panel">
            <div className="call-chat-panel-header">
              <span className="call-chat-panel-title">Chat</span>
              <button className="call-chat-panel-close" onClick={() => setShowChat(false)} aria-label="Close chat">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <ChatPanel
              messages={messages}
              onSend={handleSendMessage}
              onReaction={handleReaction}
              chatEndRef={chatEndRef}
            />
          </div>
        </div>
      )}

      {/* Call controls — float over video, auto-hide */}
      <div className={`call-controls ${showControls ? 'call-controls--visible' : 'call-controls--hidden'}`}>
        <button
          className={`call-control-btn ${micOn ? '' : 'call-control-btn--off'}`}
          onClick={handleToggleMic}
          aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
        >
          {micOn ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 1a4 4 0 00-4 4v7a4 4 0 008 0V5a4 4 0 00-4-4z" stroke="currentColor" strokeWidth="2"/>
              <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 1a4 4 0 00-4 4v7a4 4 0 008 0V5a4 4 0 00-4-4z" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
              <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          )}
        </button>
        <button
          className={`call-control-btn ${camOn ? '' : 'call-control-btn--off'}`}
          onClick={handleToggleCam}
          aria-label={camOn ? 'Turn off camera' : 'Turn on camera'}
        >
          {camOn ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M23 7l-7 5 7 5V7z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
              <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
              <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          )}
        </button>
        <button
          className={`call-control-btn ${speakerOn ? '' : 'call-control-btn--off'}`}
          onClick={handleToggleSpeaker}
          aria-label={speakerOn ? 'Switch to earpiece' : 'Switch to speaker'}
        >
          {speakerOn ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M11 5L6 9H2v6h4l5 4V5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M11 5L6 9H2v6h4l5 4V5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M23 9l-6 6M17 9l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          )}
        </button>
        {/* Take photo — compose a shareable photo of both restyled looks */}
        <button
          className="call-control-btn call-control-btn--photo"
          onClick={startPhoto}
          disabled={photoPhase !== 'idle'}
          aria-label="Take photo"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
            <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button>
        {/* Love button — only show when an outfit is selected */}
        {selectedProduct && (
          <button
            className={`call-control-btn call-control-btn--love ${youLove ? 'call-control-btn--love-active' : ''}`}
            onClick={handleLoveIt}
            aria-label={youLove ? 'Unlove' : 'Love it'}
          >
            <span style={{ fontSize: 20 }}>{youLove ? '💚' : '🤍'}</span>
          </button>
        )}
      </div>

      {/* Buy now bar */}
      {showBuyNow && selectedProduct && !bothLoveVisible && (
        <div className="call-buy-now-bar">
          <div className="call-buy-now-info">
            <span className="call-buy-now-product">{selectedProduct.name}</span>
            <span className="call-buy-now-price">{selectedProduct.price}</span>
          </div>
          <button
            className="call-buy-now-btn"
            onClick={() => window.open(selectedProduct.buyUrl, '_blank')}
          >
            Buy now
          </button>
        </div>
      )}

      {/* Love-it celebration overlay */}
      {bothLoveVisible && lovedProduct && (
        <BothLoveIt
          product={lovedProduct}
          bothLoved={youLove && friendLove}
          onBuy={() => window.open(lovedProduct.buyUrl, '_blank')}
          onDismiss={() => {
            setBothLoveVisible(false);
          }}
        />
      )}

      {/* Outfit shelf */}
      <OutfitShelf
        products={products}
        selectedId={selectedId}
        onSelect={handleSelectProduct}
        expanded={shelfExpanded}
        onToggleExpand={setShelfExpanded}
      />

      {/* Take Photo overlay (countdown / composing / result) */}
      {photoPhase !== 'idle' && (
        <PhotoBooth
          phase={photoPhase}
          countdown={photoCountdown}
          resultUrl={photoResultUrl}
          error={photoError}
          solo={isSolo}
          onShare={sharePhoto}
          onSave={savePhoto}
          onClose={closePhoto}
          onRetake={retakePhoto}
        />
      )}
    </div>
  );
}
