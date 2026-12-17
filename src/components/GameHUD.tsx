import React, { useRef, useState } from 'react';
import { Hand, ArrowDownToLine, Pause, LogOut, Crosshair, RotateCw } from 'lucide-react';
import { HUDState } from '../game/types';

interface GameHUDProps {
  hud: HUDState;
  onJoystickMove: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onInteract: () => void;
  onFireWeapon: () => void;
  onDrop: () => void;
  onToggleCrouch: () => void;
  onExitHide: () => void;
  onTrapHold: (holding: boolean) => void;
  onPause: () => void;
  onResume: () => void;
  onQuitMenu: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  onJoystickMove,
  onLookDelta,
  onInteract,
  onFireWeapon,
  onDrop,
  onToggleCrouch,
  onExitHide,
  onTrapHold,
  onPause,
  onResume,
  onQuitMenu,
}) => {
  // Multi-touch pointer ID tracking
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lookPrev = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setKnobPos({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const updateJoy = (cx: number, cy: number) => {
    const maxR = 46;
    let dx = cx - joyOrigin.current.x;
    let dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobPos({ x: dx, y: dy });
    onJoystickMove(dx / maxR, -dy / maxR);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    lookPrev.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lookPrev.current.x;
    const dy = e.clientY - lookPrev.current.y;
    lookPrev.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  // Blood vignette intensity by Day 3..5
  const bloodAlpha =
    hud.day >= 5 ? 0.48 : hud.day === 4 ? 0.3 : hud.day === 3 ? 0.16 : 0;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Progressive Blood Vignette (Day 3-5) */}
      {bloodAlpha > 0 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at center, rgba(0,0,0,0) 52%, rgba(110, 8, 8, ${bloodAlpha}) 100%)`,
          }}
        />
      )}

      {/* Landscape Rotation Prompt on Portrait Touch Screens */}
      {hud.needsLandscapeWarning && (
        <div className="fixed inset-0 z-50 bg-[#050505]/95 flex flex-col items-center justify-center p-6 text-center pointer-events-auto">
          <RotateCw className="w-10 h-10 text-stone-300 mb-3" />
          <p className="font-horror text-xl text-stone-100 mb-1">Rotate Device to Landscape</p>
          <p className="text-xs text-stone-400">
            GRANNY requires horizontal orientation for dual-thumb controls.
          </p>
        </div>
      )}

      {/* Right Look Touch Surface (55% right side) */}
      <div
        className="fixed top-0 right-0 bottom-0 w-[58%] pointer-events-auto"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {/* Top Bar (Minimal: Pause Left + Held Item / Day Info Right) */}
      <div className="fixed top-3 left-3 right-3 flex items-start justify-between pointer-events-none">
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause Game"
          className="pointer-events-auto w-11 h-11 flex items-center justify-center rounded-md bg-black/55 border border-stone-700/70 text-stone-200 active:scale-95 cursor-pointer"
        >
          <Pause className="w-5 h-5" />
        </button>

        <div className="text-right text-xs text-stone-300/90 space-y-0.5 bg-black/45 px-3 py-1.5 rounded border border-stone-800/70">
          <div className="font-semibold">
            Day {hud.day} / {hud.maxDays}
            {hud.grannyStunRemaining > 0 && ` · Stun ${hud.grannyStunRemaining}s`}
          </div>
          {hud.heldItem && (
            <div className="text-amber-300/95">
              {hud.heldItem.name}
              {typeof hud.heldItem.ammo === 'number' ? ` (${hud.heldItem.ammo})` : ''}
            </div>
          )}
        </div>
      </div>

      {/* Center Crosshair & Interaction Prompt */}
      {!hud.isHiding && !hud.inCar && (
        <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div
            className={`rounded-full bg-white transition-transform duration-100 ${
              hud.promptText ? 'w-2.5 h-2.5 opacity-95 scale-125' : 'w-1.5 h-1.5 opacity-55'
            }`}
          />
          {hud.promptText && (
            <div className="mt-4 px-3 py-1 bg-black/70 border border-stone-700/70 rounded text-xs font-medium text-stone-100">
              {hud.promptText}
            </div>
          )}
        </div>
      )}

      {/* Subtitles / Monologues */}
      {hud.subtitleText && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 max-w-md px-4 py-1.5 bg-black/75 border border-stone-800 rounded text-center text-sm text-stone-100">
          {hud.subtitleText}
        </div>
      )}

      {/* Left Virtual Joystick */}
      {!hud.isHiding && !hud.trappedInBearTrap && (
        <div
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className="fixed bottom-6 left-7 w-[124px] h-[124px] rounded-full bg-black/35 border-2 border-stone-500/50 flex items-center justify-center pointer-events-auto touch-none"
        >
          <div
            className="w-[52px] h-[52px] rounded-full bg-stone-200/40 border border-stone-200/70"
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
            }}
          />
        </div>
      )}

      {/* Bear Trap Hold Escape Button */}
      {hud.trappedInBearTrap && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto">
          <div className="w-48 h-2.5 bg-stone-900 border border-stone-700 rounded overflow-hidden">
            <div
              className="h-full bg-[#9b2222]"
              style={{ width: `${Math.round(hud.trapEscapeProgress * 100)}%` }}
            />
          </div>
          <button
            type="button"
            onPointerDown={() => onTrapHold(true)}
            onPointerUp={() => onTrapHold(false)}
            onPointerLeave={() => onTrapHold(false)}
            onPointerCancel={() => onTrapHold(false)}
            className="min-h-[52px] px-6 py-3 bg-[#7a1616] text-stone-100 font-semibold text-sm rounded-md border border-stone-400/50 active:scale-95 cursor-pointer"
          >
            Hold to Remove Bear Trap
          </button>
        </div>
      )}

      {/* Exit Hide / Exit Car Button */}
      {(hud.isHiding || hud.inCar) && (
        <button
          type="button"
          onClick={onExitHide}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 min-h-[48px] px-5 py-2.5 bg-black/75 border border-stone-500 text-stone-100 text-sm font-semibold rounded-md flex items-center gap-2 pointer-events-auto active:scale-95 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{hud.inCar ? `Exit Car (Wall ${hud.carWallHits}/3)` : 'Exit Hiding'}</span>
        </button>
      )}

      {/* Right Bottom Action Cluster: Drop, Interact / Fire, Crouch */}
      <div className="fixed bottom-6 right-6 flex items-end gap-3 pointer-events-auto">
        {hud.heldItem && !hud.isHiding && !hud.inCar && (
          <button
            type="button"
            onClick={onDrop}
            aria-label="Drop Item"
            className="w-14 h-14 rounded-full bg-black/60 border border-stone-500/70 text-stone-100 flex flex-col items-center justify-center active:scale-95 cursor-pointer"
          >
            <ArrowDownToLine className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Drop</span>
          </button>
        )}

        {(hud.promptText || hud.canFireHeldWeapon) && !hud.isHiding && !hud.inCar && (
          <button
            type="button"
            onClick={hud.promptText ? onInteract : onFireWeapon}
            aria-label="Interact or Use"
            className="w-16 h-16 rounded-full bg-[#7a1616]/85 border-2 border-stone-300/75 text-stone-100 flex flex-col items-center justify-center active:scale-95 cursor-pointer"
          >
            {hud.canFireHeldWeapon && !hud.promptText ? (
              <>
                <Crosshair className="w-6 h-6" />
                <span className="text-[10px] mt-0.5">Fire</span>
              </>
            ) : (
              <>
                <Hand className="w-6 h-6" />
                <span className="text-[10px] mt-0.5">Use</span>
              </>
            )}
          </button>
        )}

        {!hud.isHiding && !hud.inCar && (
          <button
            type="button"
            onClick={onToggleCrouch}
            aria-label="Crouch"
            className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center active:scale-95 cursor-pointer ${
              hud.isCrouching
                ? 'bg-stone-700/85 border-stone-300 text-white'
                : 'bg-black/60 border-stone-500/70 text-stone-200'
            }`}
          >
            <span className="text-xs font-bold">{hud.isCrouching ? 'LOW' : 'STD'}</span>
            <span className="text-[10px]">Crouch</span>
          </button>
        )}
      </div>

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-sm bg-[#110f0e] border border-stone-700 rounded-lg p-6 text-center space-y-4">
            <h2 className="font-horror text-2xl text-stone-100 tracking-wider">PAUSED</h2>
            <div className="text-xs text-stone-400 space-y-1 border-y border-stone-800 py-3 text-left">
              <div className="flex justify-between">
                <span>Main Door Locks Left</span>
                <span className="font-mono-tabular text-stone-200">{hud.escapeProgress.mainDoorLocksLeft}</span>
              </div>
              <div className="flex justify-between">
                <span>Car Repairs</span>
                <span className="font-mono-tabular text-stone-200">{hud.escapeProgress.carPartsInstalled} / 5</span>
              </div>
              <div className="flex justify-between">
                <span>Spider Pipe Locks Left</span>
                <span className="font-mono-tabular text-stone-200">{hud.escapeProgress.pipeLocksLeft}</span>
              </div>
              <div className="flex justify-between">
                <span>Preset Seed</span>
                <span className="font-mono-tabular text-stone-200">#{hud.presetId}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onResume}
              className="w-full min-h-[46px] bg-[#7a1616] hover:bg-[#911c1c] text-stone-100 font-semibold rounded-md cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onQuitMenu}
              className="w-full min-h-[44px] bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium rounded-md cursor-pointer"
            >
              Quit to Main Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
