import React from 'react';
import Button from './Button';

interface MainMenuProps {
  onStart: () => void;
  onConfigs: () => void;
  highScore: number;
}

const MainMenu: React.FC<MainMenuProps> = ({ onStart, onConfigs, highScore }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[600px] space-y-4 animate-fade-in font-['VT323'] py-8">
      <h1 className="text-7xl md:text-9xl font-normal text-transparent bg-clip-text bg-gradient-to-b from-emerald-400 to-emerald-900 drop-shadow-[4px_4px_0_rgba(0,0,0,1)] tracking-widest text-center leading-tight">
        FOREST SURVIVOR
      </h1>
      
      <p className="text-slate-400 text-xl md:text-2xl tracking-widest uppercase drop-shadow-md">Survive the cursed woods</p>
      
      <div className="h-12 flex items-center justify-center">
        {highScore > 0 && (
          <div className="text-amber-400 text-2xl md:text-3xl tracking-widest drop-shadow-md">
            BEST SCORE: {highScore.toString().padStart(6, '0')}
          </div>
        )}
      </div>

      <div className="flex flex-col space-y-4 w-64 pt-4 pb-12">
        <Button onClick={onStart}>Start Game</Button>
        <Button variant="secondary" onClick={onConfigs}>Configs</Button>
      </div>
      
      <div className="absolute bottom-4 left-0 right-0 text-sm text-slate-500 uppercase tracking-widest text-center px-4">
        WASD/ARROWS to Jump | F/ENTER to Attack | P to Pause<br/>
        Web Audio & Procedural Sounds
      </div>
    </div>
  );
};

export default MainMenu;