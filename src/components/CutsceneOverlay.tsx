import React from 'react';
import { EndingType, HUDState } from '../game/types';

interface CutsceneOverlayProps {
  hud: HUDState;
  onRetry: () => void;
  onMenu: () => void;
}

const ENDING_COPY: Record<EndingType, { title: string; subtitle: string; desc: string }> = {
  main_door: {
    title: 'ESCAPED',
    subtitle: 'Main Door Escape',
    desc: 'You unlocked the front door and sprinted down the dark driveway. Looking back, Granny stands silently in the doorway, watching you vanish into the trees.',
  },
  secret_teddy: {
    title: 'THE SECRET ENDING',
    subtitle: 'Teddy Returned to the Crib',
    desc: 'With Teddy resting in the nursery crib, Slendrina appeared one last time at the threshold while Granny sat quietly beside the porch holding her bear.',
  },
  car: {
    title: 'ESCAPED BY CAR',
    subtitle: 'Garage Wall Smashed',
    desc: 'You tore through the brick wall in a cloud of dust and headlights. Granny stumbled out of the ruined garage as you sped away into the night.',
  },
  escape_pipe: {
    title: 'ESCAPED THROUGH THE SEWER PIPE',
    subtitle: 'Spider Cellar Escape',
    desc: 'You crawled through the rusted drainage pipe into the forest below. Inside the cellar, Granny and Spider Mom peer helplessly into the empty tunnel.',
  },
  practice: {
    title: 'PRACTICE COMPLETE',
    subtitle: 'House Explored',
    desc: 'You successfully unlocked the escape route in Practice mode. Try Easy or Normal next with Granny patrolling the house.',
  },
};

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({ hud, onRetry, onMenu }) => {
  if (hud.phase === 'day_intro') {
    return (
      <div className="fixed inset-0 z-40 bg-[#040404] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-horror text-5xl md:text-6xl text-stone-100 tracking-[0.2em]">
          {hud.day === hud.maxDays ? 'LAST DAY' : `DAY ${hud.day}`}
        </h1>
        {hud.day === 6 && (
          <p className="mt-3 text-sm text-amber-300">Bonus Day Unlocked</p>
        )}
      </div>
    );
  }

  if (hud.phase === 'caught_cutscene') {
    return (
      <div className="fixed inset-0 z-40 bg-[#1a0303]/95 flex flex-col items-center justify-center p-6 text-center">
        <h2 className="font-horror text-4xl md:text-5xl text-red-500 tracking-widest mb-2">
          CAUGHT
        </h2>
        <p className="text-sm text-stone-300">
          {hud.caughtReason === 'Spider Mom'
            ? 'Spider Mom caught you in the cellar...'
            : hud.caughtReason === 'Chest Trap'
            ? 'You opened the wrong numbered chest...'
            : hud.caughtReason === 'Unstable Floor Fall'
            ? 'The rotten boards gave way beneath your feet...'
            : 'Granny struck you down...'}
        </p>
      </div>
    );
  }

  if (hud.phase === 'gameover') {
    return (
      <div className="fixed inset-0 z-40 bg-[#080202] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-xs tracking-[0.25em] text-red-500 uppercase mb-2">Day {hud.day} Ended</p>
        <h1 className="font-horror text-5xl md:text-6xl text-stone-100 tracking-widest mb-4">
          GAME OVER
        </h1>
        <p className="max-w-md text-sm text-stone-400 mb-8 leading-relaxed">
          You ran out of days. Granny drags you toward the basement stairs — or the shed guillotine awaits in the dark.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[46px] px-6 py-2.5 bg-[#7a1616] hover:bg-[#911c1c] text-stone-100 font-semibold rounded-md cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[46px] px-6 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium rounded-md cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    );
  }

  if (hud.phase === 'ending_cutscene' && hud.endingType) {
    const info = ENDING_COPY[hud.endingType];
    return (
      <div className="fixed inset-0 z-40 bg-[#050506] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-xs tracking-[0.22em] text-amber-400/90 uppercase mb-2">{info.subtitle}</p>
        <h1 className="font-horror text-4xl md:text-5xl text-stone-100 tracking-wider mb-4">
          {info.title}
        </h1>
        <p className="max-w-lg text-sm text-stone-300 leading-relaxed mb-8">{info.desc}</p>
        <p className="text-xs text-stone-500 mb-6 font-mono-tabular">
          Completed on Day {hud.day} · Preset #{hud.presetId}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[46px] px-6 py-2.5 bg-[#7a1616] hover:bg-[#911c1c] text-stone-100 font-semibold rounded-md cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[46px] px-6 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium rounded-md cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    );
  }

  return null;
};
