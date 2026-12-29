import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GhatRunnerEngine } from './game/engine';
import { HudSnapshot, OutfitId, QualityLevel } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  bestScore: 0,
  isNewBest: false,
  distance: 0,
  parcels: 0,
  bankParcels: 0,
  streak: 0,
  bestStreak: 0,
  multiplier: 1,
  streakProgress: 0,
  speedKmh: 0,
  roomKind: 'living',
  roomLabel: 'বসার ঘর',
  deathReason: null,
  muted: false,
  activePowerUps: [],
  pickupBanner: null,
  pickupBannerKey: 0,
  tutorialPrompt: null,
  missions: [],
  completedInRun: 0,
  unlockedOutfits: ['saffron'],
  equippedOutfit: 'saffron',
  speechBubble: null,
  ammuClose: false,
  ammuDangerPct: 0,
  sandalWarningLane: null,
  quality: 'high',
  activeQuality: 'high',
  autoQuality: true,
  webglError: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GhatRunnerEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const engine = new GhatRunnerEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleGoToTitle = useCallback(() => {
    engineRef.current?.goToTitle();
  }, []);

  const handleBuyOrEquipOutfit = useCallback((id: OutfitId) => {
    engineRef.current?.buyOrEquipOutfit(id);
  }, []);

  const handleSetQuality = useCallback((q: QualityLevel) => {
    engineRef.current?.setQuality(q);
  }, []);

  const handleSetAutoQuality = useCallback((enabled: boolean) => {
    engineRef.current?.setAutoQuality(enabled);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#1e1510]">
      {/* Isolated WebGL mount container so HUD updates never re-create the canvas */}
      <div ref={mountRef} className="game-canvas-mount" />
      <GameHud
        hud={hud}
        onStart={handleStart}
        onTogglePause={handleTogglePause}
        onToggleMute={handleToggleMute}
        onGoToTitle={handleGoToTitle}
        onBuyOrEquipOutfit={handleBuyOrEquipOutfit}
        onSetQuality={handleSetQuality}
        onSetAutoQuality={handleSetAutoQuality}
      />
    </main>
  );
}
