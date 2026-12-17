import React from 'react';
import { Volume2, SlidersHorizontal, Play } from 'lucide-react';
import { DIFFICULTY_SPECS, Difficulty, GameOptions, QualityLevel } from '../game/types';

interface MainMenuProps {
  options: GameOptions;
  onChangeOptions: (next: GameOptions) => void;
  onStart: () => void;
}

const DIFFICULTIES: Difficulty[] = ['practice', 'easy', 'normal', 'hard', 'extreme'];
const QUALITIES: QualityLevel[] = ['low', 'medium', 'high'];

export const MainMenu: React.FC<MainMenuProps> = ({ options, onChangeOptions, onStart }) => {
  const currentSpec = DIFFICULTY_SPECS[options.difficulty];

  const update = <K extends keyof GameOptions>(key: K, value: GameOptions[K]) => {
    onChangeOptions({ ...options, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060505] text-stone-100 p-4 overflow-y-auto">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(90, 14, 14, 0.22) 0%, rgba(5, 5, 5, 0.96) 72%)',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        {/* Left Brand & Primary Start */}
        <div className="md:col-span-5 flex flex-col justify-between bg-[#100e0d] border border-stone-800/80 p-6 rounded-lg">
          <div>
            <p className="text-xs tracking-[0.22em] text-stone-400 uppercase mb-2">
              5 Days to Escape
            </p>
            <h1 className="font-horror text-5xl md:text-6xl font-bold tracking-wider text-stone-100 mb-3">
              GRANNY
            </h1>
            <p className="text-sm text-stone-400 leading-relaxed mb-6">
              She hears everything. Unlock the Main Door, repair the Car in the Garage, or escape through the Spider Cellar Pipe before Day 5 ends.
            </p>

            <div className="border-t border-stone-800/80 pt-4 text-xs text-stone-400 space-y-1.5">
              <div className="flex justify-between">
                <span>Selected Mode</span>
                <span className="text-stone-200 font-semibold">{currentSpec.label}</span>
              </div>
              <div className="flex justify-between">
                <span>Granny Speed</span>
                <span className="font-mono-tabular text-stone-200">
                  {currentSpec.grannySpeed === 0 ? 'Disabled' : `${currentSpec.grannySpeed.toFixed(1)} u/s`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Stun Duration</span>
                <span className="font-mono-tabular text-stone-200">
                  {currentSpec.basicStunSec}s / {currentSpec.extendedStunSec}s
                </span>
              </div>
              <div className="flex justify-between">
                <span>Creaking Floors</span>
                <span className="text-stone-200">{currentSpec.creakingFloors ? 'Active' : 'Off'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="mt-6 w-full min-h-[52px] flex items-center justify-center gap-2.5 bg-[#7a1616] hover:bg-[#911c1c] active:scale-[0.98] text-stone-100 font-semibold tracking-wide text-base rounded-md transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play Game</span>
          </button>
        </div>

        {/* Right Options & Difficulty */}
        <div className="md:col-span-7 bg-[#100e0d] border border-stone-800/80 p-6 rounded-lg flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-stone-200 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-stone-400" />
                <span>Difficulty</span>
              </h2>
              <span className="text-xs text-stone-400">{currentSpec.desc}</span>
            </div>

            <div className="grid grid-cols-5 gap-1.5 bg-[#090808] p-1 rounded-md border border-stone-800/70">
              {DIFFICULTIES.map((diff) => {
                const active = options.difficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => update('difficulty', diff)}
                    className={`min-h-[40px] px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate cursor-pointer ${
                      active
                        ? 'bg-[#7a1616] text-stone-100'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-stone-900'
                    }`}
                  >
                    {DIFFICULTY_SPECS[diff].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modifiers */}
          <div>
            <h3 className="text-xs font-semibold text-stone-300 mb-2.5">Game Modifiers</h3>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => update('darker', !options.darker)}
                className={`min-h-[44px] px-3 py-2 text-xs font-medium rounded border text-left transition-colors cursor-pointer ${
                  options.darker || options.difficulty === 'extreme'
                    ? 'bg-stone-900 border-stone-500 text-stone-100'
                    : 'bg-[#0b0a09] border-stone-800 text-stone-400 hover:border-stone-700'
                }`}
              >
                <div>Darker</div>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  {options.difficulty === 'extreme' ? 'Forced' : options.darker ? 'On' : 'Off'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => update('extraLocks', !options.extraLocks)}
                className={`min-h-[44px] px-3 py-2 text-xs font-medium rounded border text-left transition-colors cursor-pointer ${
                  options.extraLocks || options.difficulty === 'extreme'
                    ? 'bg-stone-900 border-stone-500 text-stone-100'
                    : 'bg-[#0b0a09] border-stone-800 text-stone-400 hover:border-stone-700'
                }`}
              >
                <div>Extra Locks</div>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  {options.extraLocks || options.difficulty === 'extreme' ? 'All 7 Locks' : 'Standard'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => update('nightmare', !options.nightmare)}
                className={`min-h-[44px] px-3 py-2 text-xs font-medium rounded border text-left transition-colors cursor-pointer ${
                  options.nightmare
                    ? 'bg-[#2a0c0c] border-[#7a1616] text-stone-100'
                    : 'bg-[#0b0a09] border-stone-800 text-stone-400 hover:border-stone-700'
                }`}
              >
                <div>Nightmare</div>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  {options.nightmare ? 'Blood & Rats' : 'Normal'}
                </div>
              </button>
            </div>
          </div>

          {/* Quality, Volume & Sensitivity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-800/80">
            <div>
              <label className="block text-xs text-stone-400 mb-1.5">
                Graphics Quality
              </label>
              <div className="grid grid-cols-3 gap-1 bg-[#090808] p-1 rounded border border-stone-800/70">
                {QUALITIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => update('quality', q)}
                    className={`min-h-[36px] text-xs capitalize rounded transition-colors cursor-pointer ${
                      options.quality === q
                        ? 'bg-stone-700 text-stone-100 font-semibold'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-stone-400 mb-1">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5" /> Volume
                  </span>
                  <span className="font-mono-tabular">{Math.round(options.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={options.musicVolume}
                  onChange={(e) => update('musicVolume', parseFloat(e.target.value))}
                  className="w-full accent-[#8f1d1d] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-stone-400 mb-1">
                  <span>Touch / Look Sensitivity</span>
                  <span className="font-mono-tabular">{options.sensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.4}
                  step={0.1}
                  value={options.sensitivity}
                  onChange={(e) => update('sensitivity', parseFloat(e.target.value))}
                  className="w-full accent-[#8f1d1d] cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="text-[11px] text-stone-500 flex flex-wrap justify-between gap-2 pt-2 border-t border-stone-800/60">
            <span>Mobile: Left Stick Move · Right Drag Look · Hand Interact</span>
            <span>PC: WASD Move · Mouse Click Look · E Interact · G Drop · C Crouch</span>
          </div>
        </div>
      </div>
    </div>
  );
};
