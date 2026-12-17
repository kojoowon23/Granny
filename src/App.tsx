/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { GrannyEngine } from './game/GrannyEngine';
import { GameOptions, HUDState } from './game/types';
import { MainMenu } from './components/MainMenu';
import { GameHUD } from './components/GameHUD';
import { CutsceneOverlay } from './components/CutsceneOverlay';

const OPTIONS_STORAGE_KEY = 'granny_mobile_options_v1';

const DEFAULT_OPTIONS: GameOptions = {
  difficulty: 'normal',
  darker: false,
  extraLocks: false,
  nightmare: false,
  quality: 'medium',
  musicVolume: 0.75,
  sensitivity: 1.0,
};

function loadSavedOptions(): GameOptions {
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_OPTIONS;
    return { ...DEFAULT_OPTIONS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

const INITIAL_HUD: HUDState = {
  phase: 'menu',
  day: 1,
  maxDays: 5,
  bonusDayUnlocked: false,
  heldItem: null,
  promptText: null,
  subtitleText: null,
  isCrouching: false,
  isHiding: false,
  trappedInBearTrap: false,
  trapEscapeProgress: 0,
  inCar: false,
  carStarted: false,
  carWallHits: 0,
  grannyStunRemaining: 0,
  grannyRage: false,
  isChased: false,
  endingType: null,
  caughtReason: null,
  canFireHeldWeapon: false,
  needsLandscapeWarning: false,
  presetId: 1,
  safeChestNumber: 1,
  escapeProgress: {
    mainDoorLocksLeft: 6,
    carPartsInstalled: 0,
    pipeLocksLeft: 3,
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GrannyEngine | null>(null);

  const [options, setOptions] = useState<GameOptions>(loadSavedOptions);
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new GrannyEngine(container, options, (nextHud) => {
      setHud(nextHud);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initialize WebGL canvas once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangeOptions = (next: GameOptions) => {
    setOptions(next);
    try {
      localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    engineRef.current?.updateOptions(next);
  };

  const handleStartGame = () => {
    // Attempt mobile landscape lock when supported
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    orientation?.lock?.('landscape').catch(() => {});
    engineRef.current?.startNewGame(options);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050505]">
      {/* Isolated WebGL Mount Container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {hud.phase === 'menu' && (
        <MainMenu
          options={options}
          onChangeOptions={handleChangeOptions}
          onStart={handleStartGame}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHUD
          hud={hud}
          onJoystickMove={(x, y) => {
            if (engineRef.current) engineRef.current.joyMove = { x, y };
          }}
          onLookDelta={(dx, dy) => engineRef.current?.addLookDelta(dx, dy)}
          onInteract={() => engineRef.current?.triggerInteract()}
          onFireWeapon={() => engineRef.current?.fireHeldWeapon()}
          onDrop={() => engineRef.current?.dropHeldItem()}
          onToggleCrouch={() => engineRef.current?.toggleCrouch()}
          onExitHide={() => engineRef.current?.exitHideOrCar()}
          onTrapHold={(holding) => engineRef.current?.setTrapHold(holding)}
          onPause={() => engineRef.current?.pauseGame()}
          onResume={() => engineRef.current?.resumeGame()}
          onQuitMenu={() => engineRef.current?.returnToMenu()}
        />
      )}

      <CutsceneOverlay
        hud={hud}
        onRetry={handleStartGame}
        onMenu={() => engineRef.current?.returnToMenu()}
      />
    </div>
  );
}
