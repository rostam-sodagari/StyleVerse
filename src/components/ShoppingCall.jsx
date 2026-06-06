import React, { useState, useEffect, useRef, useCallback } from 'react';
import DailyIframe from '@daily-co/daily-js';
import { PRODUCTS, REACTIONS } from '../data/products';
import { getCameraStream, leaveRoom, sendAppData } from '../services/daily';
import { createLucyConnection, uploadGarmentImage } from '../services/fal';
import VideoPane from './VideoPane';
import OutfitShelf from './OutfitShelf';
import ChatPanel from './ChatPanel';
import BothLoveIt from './BothLoveIt';
import Countdown from './Countdown';
import './ShoppingCall.css';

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

// Lucy auto-disconnects after this many seconds of inactivity (saves fal credits)
const LUCY_IDLE_TIMEOUT = 120;

export default function ShoppingCall({ brand, sessionId, roomUrl, onEnd }) {
  const products = PRODUCTS[brand] || PRODUCTS['M&S'];
  const [selectedProduct, setSelectedProduct] = useState(products[0]);
  const [friendProduct, setFriendProduct] = useState(products[0]);
  const [youLove, setYouLove] = useState(false);
  const [friendLove, setFriendLove] = useState(false);
  const [bothLove, setBothLove] = useState(false);
  const [bothLoveVisible, setBothLoveVisible] = useState(false);
  const [showBuyNow, setShowBuyNow] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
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
  const [lucyState, setLucyState] = useState('idle'); // idle | connecting | active | error
  const [lucyTimer, setLucyTimer] = useState(null); // countdown to auto-disconnect

  const chatEndRef = useRef(null);
  const nextMsgId = useRef(3);
  const callObjectRef = useRef(null);
  const lucyConnectionRef = useRef(null);
  const lucyIdleTimerRef = useRef(null);

  const addMessage = useCallback((msg) => {
    setMessages(prev => [...prev, { ...msg, id: nextMsgId.current++ }]);
  }, []);

  // ============================================
  // LUCY ON-DEMAND: connect / disconnect / swap
  // ============================================

  // Disconnect Lucy and switch back to raw camera
  const disconnectLucy = useCallback(() => {
    if (lucyConnectionRef.current) {
      lucyConnectionRef.current.close();
      lucyConnectionRef.current = null;
    }
    setLucyStream(null);
    setLucyState('idle');
    setLucyTimer(null);

    // Switch Daily.co back to raw camera
    const co = callObjectRef.current;
    const camTrack = localStream && localStream.getVideoTracks()[0];
    if (co && camTrack) {
      co.setInputDevicesAsync({ videoSource: camTrack });
    }

    // Clear idle timer
    if (lucyIdleTimerRef.current) {
      clearTimeout(lucyIdleTimerRef.current);
      lucyIdleTimerRef.current = null;
    }

    addMessage({ type: 'system', text: 'Lucy AI disconnected — tap an outfit to reconnect' });
  }, [localStream, addMessage]);

  // Connect Lucy for a specific outfit
  const connectLucy = useCallback(async (product) => {
    if (!localStream) return;

    // If a Lucy connection already exists (connecting OR active), just swap the
    // outfit — never start a second connection.
    if (lucyConnectionRef.current) {
      addMessage({ type: 'system', text: 'Lucy is updating your outfit…' });
      const url = await uploadGarmentImage(product.garmentImage || '');
      if (url) {
        lucyConnectionRef.current.swapOutfit(product.lucyPrompt, url);
      }
      resetLucyIdleTimer();
      return;
    }

    // Otherwise, start a fresh Lucy connection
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

          // Swap Daily.co video source to Lucy output so the other person sees it too.
          // NOTE: setLocalVideo(bool) only toggles on/off — use setInputDevicesAsync to replace the track.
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
          // Show Lucy connection steps in the chat so we can debug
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

  // Reset the idle timer (call every time user interacts with Lucy)
  const resetLucyIdleTimer = useCallback(() => {
    // Clear existing timer
    if (lucyIdleTimerRef.current) {
      clearTimeout(lucyIdleTimerRef.current);
    }

    // Start new countdown
    setLucyTimer(LUCY_IDLE_TIMEOUT);
    lucyIdleTimerRef.current = setTimeout(() => {
      addMessage({ type: 'system', text: `Lucy idle for ${LUCY_IDLE_TIMEOUT}s — disconnecting to save costs` });
      disconnectLucy();
    }, LUCY_IDLE_TIMEOUT * 1000);
  }, [disconnectLucy, addMessage]);

  // Lucy idle countdown tick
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

  // ============================================
  // DAILY.CO VIDEO CALL
  // ============================================

  useEffect(() => {
    if (countdown || !roomUrl) return;

    let cancelled = false;

    async function initCall() {
      try {
        // Get raw camera stream (Lucy connects later, on-demand)
        const stream = await getCameraStream();
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        setLocalStream(stream);

        // Join Daily.co with raw camera — Lucy swaps in later when activated
        const co = DailyIframe.createCallObject();
        callObjectRef.current = co;

        await co.join({
          url: roomUrl,
          videoSource: stream.getVideoTracks()[0],
          audioSource: stream.getAudioTracks()[0],
        });

        if (cancelled) return;

        co.on('participant-joined', () => {
          setCallState('ready');
          addMessage({ type: 'system', text: 'Ross joined the call!' });
        });

        co.on('participant-left', () => {
          addMessage({ type: 'system', text: 'Ross left the call' });
          setRemoteStream(null);
        });

        co.on('app-message', (event) => {
          handleIncomingData(event.data);
        });

        co.on('track-started', (event) => {
          if (event.participant && !event.participant.local && event.track?.kind === 'video') {
            const remoteMediaStream = new MediaStream([event.track]);
            setRemoteStream(remoteMediaStream);
          }
        });

        co.on('track-stopped', (event) => {
          if (event.participant && !event.participant.local) {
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

  // Cleanup on unmount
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

  // Handle incoming data channel messages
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
    }
  }, [products]);

  // Countdown on call start
  useEffect(() => {
    const timer = setTimeout(() => setCountdown(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  // Call timer
  useEffect(() => {
    if (countdown) return;
    const interval = setInterval(() => setCallTime(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  // Simulated friend behavior (fallback when no real participant)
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

  // Friend auto-loves sometimes
  useEffect(() => {
    if (youLove && !friendLove && !bothLove) {
      const timer = setTimeout(() => {
        setFriendLove(true);
        addMessage({ type: 'system', text: 'Ross loves this one!' });
      }, 1500 + Math.random() * 2000);
      return () => clearTimeout(timer);
    }
  }, [youLove, friendLove, bothLove]);

  // Show buy now when either person loves it
  useEffect(() => {
    setShowBuyNow(youLove || friendLove);
  }, [youLove, friendLove]);

  // Check both love — triggers the celebration
  useEffect(() => {
    if (youLove && friendLove && !bothLove) {
      setBothLove(true);
      setTimeout(() => setBothLoveVisible(true), 100);
    }
  }, [youLove, friendLove, bothLove]);

  // Auto scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ============================================
  // USER ACTIONS
  // ============================================

  const handleSelectProduct = useCallback((product) => {
    setSelectedProduct(product);
    setYouLove(false);
    setFriendLove(false);
    setBothLove(false);
    setBothLoveVisible(false);
    setShowBuyNow(false);
    addMessage({ type: 'system', text: `You are trying on the ${product.name}` });

    // Connect or swap Lucy AI (on-demand!)
    connectLucy(product);

    // Notify friend
    if (callObjectRef.current) {
      sendAppData(callObjectRef.current, { type: 'outfit-notification', productName: product.name, productId: product.id });
    }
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

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Video for "You" pane: Lucy output if active, otherwise raw camera
  const yourVideoStream = camOn ? (lucyStream || localStream) : null;

  if (countdown) {
    return <Countdown brand={brand} onDone={() => setCountdown(false)} />;
  }

  return (
    <div className="call">
      {/* Floating reactions */}
      <div className="call-floating-reactions">
        {floatingReactions.map(r => (
          <span key={r.id} className="call-floating-reaction">{r.emoji}</span>
        ))}
      </div>

      {/* Top bar */}
      <div className="call-topbar">
        <div className="call-topbar-brand">
          <span className="call-topbar-brand-icon">
            {brand === 'M&S' ? '🧥' : brand === 'Zara' ? '✨' : '🔥'}
          </span>
          <span className="call-topbar-brand-name">{brand}</span>
        </div>
        <div className="call-topbar-lucy-status">
          {lucyState === 'active' && lucyTimer !== null && (
            <span className="lucy-badge lucy-badge--timer">Lucy live · {lucyTimer}s</span>
          )}
          {lucyState === 'active' && lucyTimer === null && (
            <span className="lucy-badge">Lucy live</span>
          )}
          {lucyState === 'connecting' && <span className="lucy-badge lucy-badge--connecting">Lucy loading…</span>}
          {lucyState === 'idle' && <span className="lucy-badge lucy-badge--idle">Lucy standby</span>}
          {lucyState === 'error' && <span className="lucy-badge lucy-badge--off">Lucy off</span>}
        </div>
        <div className="call-topbar-timer">{formatTime(callTime)}</div>
        <button className="call-topbar-end" onClick={handleEnd}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
          End
        </button>
      </div>

      {/* Video panes */}
      <div className="call-videos">
        <VideoPane
          name="You"
          product={selectedProduct}
          isYou={true}
          loveIt={youLove}
          onLoveIt={handleLoveIt}
          camOn={camOn}
          color="green"
          videoStream={yourVideoStream}
        />
        <VideoPane
          name="Ross"
          product={friendProduct}
          isYou={false}
          loveIt={friendLove}
          onLoveIt={() => {}}
          camOn={true}
          color="purple"
          videoStream={remoteStream}
        />
      </div>

      {/* Call controls */}
      <div className="call-controls">
        <button
          className={`call-control-btn ${micOn ? '' : 'call-control-btn--off'}`}
          onClick={handleToggleMic}
        >
          {micOn ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 1a4 4 0 00-4 4v7a4 4 0 008 0V5a4 4 0 00-4-4z" stroke="currentColor" strokeWidth="2"/>
              <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 1a4 4 0 00-4 4v7a4 4 0 008 0V5a4 4 0 00-4-4z" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
              <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          )}
        </button>
        <button
          className={`call-control-btn ${camOn ? '' : 'call-control-btn--off'}`}
          onClick={handleToggleCam}
        >
          {camOn ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M23 7l-7 5 7 5V7z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
              <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2" opacity="0.4"/>
              <line x1="2" y1="2" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          )}
        </button>
      </div>

      {/* Buy now bar — appears when either person loves it */}
      {showBuyNow && !bothLoveVisible && (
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

      {/* Both love it celebration overlay */}
      {bothLoveVisible && (
        <BothLoveIt
          product={selectedProduct}
          onBuy={() => window.open(selectedProduct.buyUrl, '_blank')}
          onDismiss={() => {
            setBothLoveVisible(false);
          }}
        />
      )}

      {/* Outfit shelf */}
      <OutfitShelf
        products={products}
        selectedId={selectedProduct.id}
        onSelect={handleSelectProduct}
      />

      {/* Chat panel */}
      <ChatPanel
        messages={messages}
        onSend={handleSendMessage}
        onReaction={handleReaction}
        chatEndRef={chatEndRef}
      />
    </div>
  );
}
