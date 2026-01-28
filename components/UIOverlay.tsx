import React from 'react';
import Button from './Button';

interface UIOverlayProps {
  isPaused: boolean;
  onPauseToggle: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ isPaused, onPauseToggle, onResume, onRestart, onMainMenu }) => {

  const triggerAction = (action: 'jump' | 'attack') => {
    // Dispatch event to GameEngine
    const event = new CustomEvent('game-action', { detail: { action } });
    window.dispatchEvent(event);
  };

  return (
    <>
      {/* Pause Button */}
      <button 
        onClick={onPauseToggle}
        className="absolute top-4 right-4 w-12 h-12 bg-slate-800 border-2 border-slate-400 text-white font-bold hover:bg-slate-700 flex items-center justify-center z-10 shadow-[4px_4px_0_rgba(0,0,0,1)] active:translate-y-1 active:shadow-none font-['VT323'] text-2xl"
      >
        {isPaused ? '▶' : 'II'}
      </button>

      {/* Pause Menu Overlay */}
      {isPaused && (
        <div className="absolute inset-0 bg-black/90 z-20 flex flex-col items-center justify-center font-['VT323']">
          <h2 className="text-6xl text-white font-bold mb-8 drop-shadow-[4px_4px_0_#000]">PAUSED</h2>
          <div className="flex flex-col space-y-4 w-64">
            <Button onClick={onResume}>Resume</Button>
            <Button variant="secondary" onClick={onRestart}>Restart</Button>
            <Button variant="danger" onClick={onMainMenu}>Main Menu</Button>
          </div>
        </div>
      )}

      {/* Touch/Mouse Controls (Always Visible if not paused) */}
      {!isPaused && (
        <div className="absolute bottom-4 right-4 flex gap-4 z-10 select-none font-['VT323']">
          <button 
            onMouseDown={() => triggerAction('attack')}
            className="w-24 h-24 bg-red-800 border-4 border-red-500 text-red-100 font-bold text-3xl active:scale-95 active:bg-red-700 shadow-[6px_6px_0_#000] flex items-center justify-center rounded-sm"
          >
            ATTACK
          </button>
          <button 
            onMouseDown={() => triggerAction('jump')}
            className="w-24 h-24 bg-blue-800 border-4 border-blue-500 text-blue-100 font-bold text-3xl active:scale-95 active:bg-blue-700 shadow-[6px_6px_0_#000] flex items-center justify-center rounded-sm"
          >
            JUMP
          </button>
        </div>
      )}
    </>
  );
};

export default UIOverlay;