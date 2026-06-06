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

export default function App() {
  const [screen, setScreen] = useState(SCREENS.HOME);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [roomUrl, setRoomUrl] = useState(null);
  const [isJoining, setIsJoining] = useState(false); // true if joining via shared link

  // On mount, check URL for ?s= and ?brand= params (shared session link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('s');
    const b = params.get('brand');

    if (s && b) {
      // Friend is joining via shared link — skip home/brand picker, go to lobby
      setSessionId(s);
      setSelectedBrand(b);
      setIsJoining(true);
      setScreen(SCREENS.LOBBY);

      // Clean the URL so refreshing doesn't re-trigger
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleShopWithFriend = useCallback(() => {
    setScreen(SCREENS.BRAND);
  }, []);

  const handleBrandSelect = useCallback((brand) => {
    setSelectedBrand(brand);
    const id = 'sv-' + Math.random().toString(36).substring(2, 8);
    setSessionId(id);
    setIsJoining(false);
    setScreen(SCREENS.LOBBY);
  }, []);

  const handleCallStart = useCallback((dailyRoomUrl) => {
    setRoomUrl(dailyRoomUrl);
    setScreen(SCREENS.CALL);
  }, []);

  const handleEndCall = useCallback(() => {
    setScreen(SCREENS.HOME);
    setSelectedBrand(null);
    setSessionId(null);
    setRoomUrl(null);
    setIsJoining(false);
  }, []);

  return (
    <div className="app">
      {screen === SCREENS.HOME && (
        <HomeScreen onShopWithFriend={handleShopWithFriend} />
      )}
      {screen === SCREENS.BRAND && (
        <BrandPicker onSelect={handleBrandSelect} onBack={() => setScreen(SCREENS.HOME)} />
      )}
      {screen === SCREENS.LOBBY && (
        <SessionLobby
          brand={selectedBrand}
          sessionId={sessionId}
          isJoining={isJoining}
          onStart={handleCallStart}
          onBack={() => { setScreen(SCREENS.HOME); setIsJoining(false); }}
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
  );
}
