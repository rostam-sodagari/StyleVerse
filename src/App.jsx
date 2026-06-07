import React, { useState, useCallback, useEffect } from 'react';
import HomeScreen from './components/HomeScreen';
import BrandPicker from './components/BrandPicker';
import SessionLobby from './components/SessionLobby';
import ShoppingCall from './components/ShoppingCall';
import './App.css';

const SCREENS = {
  HOME: 'home',
  BRAND: 'brand',
  LOBBY: 'lobby',
  CALL: 'call'
};

const STORAGE_KEY = 'sv-session-state';
const SESSION_TTL_MS = 30 * 60 * 1000; // Daily rooms expire after 30 min

// Computed once at startup: restore an in-progress session (or a shared link) so
// that leaving the app to share the link and returning doesn't drop you to Home.
function loadInitialSession() {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('s');
    const b = params.get('brand');
    if (s && b) {
      return { screen: SCREENS.LOBBY, brand: b, sessionId: s, isJoining: true };
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && saved.sessionId && saved.brand && Date.now() - (saved.ts || 0) < SESSION_TTL_MS) {
        // A live call can't be resumed (the call object is gone) — return to the lobby.
        const screen = saved.screen === SCREENS.CALL ? SCREENS.LOBBY : (saved.screen || SCREENS.LOBBY);
        return { screen, brand: saved.brand, sessionId: saved.sessionId, isJoining: !!saved.isJoining };
      }
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

export default function App() {
  const restored = useState(loadInitialSession)[0]; // run once
  const [screen, setScreen] = useState(restored?.screen || SCREENS.HOME);
  const [selectedBrand, setSelectedBrand] = useState(restored?.brand || null);
  const [sessionId, setSessionId] = useState(restored?.sessionId || null);
  const [roomUrl, setRoomUrl] = useState(null);
  const [isJoining, setIsJoining] = useState(restored?.isJoining || false);
  const [transitionDirection, setTransitionDirection] = useState('forward');

  // Strip shared-link params from the URL (state was already applied at startup)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('s') && params.get('brand')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Persist the in-progress session so returning to the app (e.g. after switching
  // out to share the link, which can reload the page) restores you to the lobby
  // with the same session id — instead of dropping you back to the start page.
  useEffect(() => {
    try {
      if (screen === SCREENS.HOME || !sessionId) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ screen, brand: selectedBrand, sessionId, isJoining, ts: Date.now() })
        );
      }
    } catch (e) {
      /* ignore */
    }
  }, [screen, selectedBrand, sessionId, isJoining]);

  const navigateTo = useCallback((targetScreen, direction = 'forward') => {
    setTransitionDirection(direction);
    setScreen(targetScreen);
  }, []);

  const handleShopWithFriend = useCallback(() => {
    navigateTo(SCREENS.BRAND, 'forward');
  }, [navigateTo]);

  const handleBrandSelect = useCallback((brand) => {
    setSelectedBrand(brand);
    const id = 'sv-' + Math.random().toString(36).substring(2, 8);
    setSessionId(id);
    setIsJoining(false);
    navigateTo(SCREENS.LOBBY, 'forward');
  }, [navigateTo]);

  const handleCallStart = useCallback((dailyRoomUrl) => {
    setRoomUrl(dailyRoomUrl);
    navigateTo(SCREENS.CALL, 'forward');
  }, [navigateTo]);

  const handleEndCall = useCallback(() => {
    setScreen(SCREENS.HOME);
    setSelectedBrand(null);
    setSessionId(null);
    setRoomUrl(null);
    setIsJoining(false);
    setTransitionDirection('back');
  }, []);

  const handleBack = useCallback(() => {
    if (screen === SCREENS.BRAND) {
      navigateTo(SCREENS.HOME, 'back');
    } else if (screen === SCREENS.LOBBY) {
      navigateTo(SCREENS.HOME, 'back');
      setIsJoining(false);
    }
  }, [screen, navigateTo]);

  const transitionClass = transitionDirection === 'forward' ? 'screen-enter' : 'screen-enter-back';

  return (
    <div className="app">
      <div className={`screen-wrapper ${transitionClass}`} key={screen}>
        {screen === SCREENS.HOME && (
          <HomeScreen onShopWithFriend={handleShopWithFriend} />
        )}
        {screen === SCREENS.BRAND && (
          <BrandPicker onSelect={handleBrandSelect} onBack={handleBack} />
        )}
        {screen === SCREENS.LOBBY && (
          <SessionLobby
            brand={selectedBrand}
            sessionId={sessionId}
            isJoining={isJoining}
            onStart={handleCallStart}
            onBack={handleBack}
          />
        )}
        {screen === SCREENS.CALL && (
          <ShoppingCall
            brand={selectedBrand}
            sessionId={sessionId}
            roomUrl={roomUrl}
            onEnd={handleEndCall}
          />
        )}
      </div>
    </div>
  );
}
