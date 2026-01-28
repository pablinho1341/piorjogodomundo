import React from 'react';
import Button from './Button';

interface GameOverProps {
  score: number;
  highScore: number;
  onRestart: () => void;
  onMainMenu: () => void;
}

const GameOver: React.FC<GameOverProps> = ({ score, highScore, onRestart, onMainMenu }) => {
  const isNewRecord = score >= highScore && score > 0;

  return (
    <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50 animate-fade-in font-['VT323']">
      <h2 className="text-8xl font-normal text-red-600 mb-2 drop-shadow-[4px_4px_0_#3f0000]">
        GAME OVER
      </h2>
      
      <div className="text-center mb-12">
        <p className="text-4xl text-white">
          Final Score: <span className="text-emerald-400">{score}</span>
        </p>
        {isNewRecord ? (
          <p className="text-3xl text-amber-400 animate-pulse mt-2">NEW RECORD!</p>
        ) : (
          <p className="text-2xl text-slate-400 mt-2">Best: {highScore}</p>
        )}
      </div>
      
      <div className="flex flex-col space-y-4 w-64">
        <Button onClick={onRestart}>Try Again</Button>
        <Button variant="secondary" onClick={onMainMenu}>Main Menu</Button>
      </div>
    </div>
  );
};

export default GameOver;