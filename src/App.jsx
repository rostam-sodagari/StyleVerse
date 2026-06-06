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
  const [isJoining, setIsJoining] = useState(false);
  const [transitionDirection, setTransitionDirection] = useState('forward');

  // On mount, check URL for ?s= and ?brand= params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('s');
    const b = params.get('brand');

    if (s && b) {
      setSessionId(s);
      setSelectedBrand(b);
      setIsJoining(true);
      setScreen(SCREENS.LOBBY);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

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
