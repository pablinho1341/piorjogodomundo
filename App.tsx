import React, { useState, useEffect } from 'react';
import { ViewState, GameConfig, Difficulty } from './types';
import { DEFAULT_CONFIG } from './constants';
import { audioService } from './services/audioService';

import MainMenu from './components/MainMenu';
import Configs from './components/Configs';
import GameEngine from './components/GameEngine';
import UIOverlay from './components/UIOverlay';
import GameOver from './components/GameOver';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>(ViewState.MENU);
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [isPaused, setIsPaused] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('forest-survivor-highscore');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Initialize Audio logic on interaction
  useEffect(() => {
    const initAudio = () => audioService.init();
    window.addEventListener('click', initAudio, { once: true });
    window.addEventListener('keydown', initAudio, { once: true });
    return () => {
      window.removeEventListener('click', initAudio);
      window.removeEventListener('keydown', initAudio);
    };
  }, []);

  // Keyboard Pause Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (view === ViewState.GAME && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
        setIsPaused(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view]);

  // Sync Audio Service with Config State
  useEffect(() => {
    audioService.setMute(!config.sfx);
    audioService.setPaused(isPaused || view !== ViewState.GAME);
    // Logic for music is handled by view changes usually, 
    // but we update the flag here.
    audioService.setMusic(config.music && view === ViewState.GAME);
  }, [config, view, isPaused]);

  const startGame = () => {
    setView(ViewState.GAME);
    setIsPaused(false);
  };

  const openConfigs = () => {
    setView(ViewState.CONFIGS);
  };

  const saveConfigs = (newConfig: GameConfig) => {
    setConfig(newConfig);
    setView(ViewState.MENU);
  };

  const handleGameOver = (score: number) => {
    setFinalScore(score);
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('forest-survivor-highscore', score.toString());
    }
    setView(ViewState.GAME_OVER);
  };

  const handleRestart = () => {
    setView(ViewState.GAME);
    setIsPaused(false);
  };

  const goToMainMenu = () => {
    setIsPaused(false);
    setView(ViewState.MENU);
    audioService.setPaused(false); // Garante que o áudio não fique preso em mute
  };

  const bgImage = (view === ViewState.MENU || view === ViewState.CONFIGS) 
    ? "url('/palaiddddddd.webp')" 
    : "url('/mezin.jpg')";

  return (
    <div 
      className="w-full h-screen bg-slate-900 flex items-center justify-center font-sans overflow-hidden bg-cover bg-center transition-all duration-700"
      style={{ backgroundImage: bgImage }}
    >
      <div className="absolute inset-0 bg-black/40" /> {/* Dynamic overlay transparency */}
      
      <div className="relative z-10 w-full max-w-5xl p-4">
        
        {view === ViewState.MENU && (
          <MainMenu onStart={startGame} onConfigs={openConfigs} highScore={highScore} />
        )}

        {view === ViewState.CONFIGS && (
          <Configs currentConfig={config} onSave={saveConfigs} onBack={goToMainMenu} />
        )}

        {view === ViewState.GAME && (
          <div className="relative">
            <GameEngine 
              config={config} 
              onGameOver={handleGameOver} 
              isPaused={isPaused}
            />
            <UIOverlay 
              isPaused={isPaused} 
              onPauseToggle={() => setIsPaused(!isPaused)} 
              onResume={() => setIsPaused(false)}
              onRestart={handleRestart}
              onMainMenu={goToMainMenu}
            />
          </div>
        )}

        {view === ViewState.GAME_OVER && (
          <GameOver 
            score={finalScore} 
            highScore={highScore}
            onRestart={handleRestart} 
            onMainMenu={goToMainMenu} 
          />
        )}
      </div>
    </div>
  );
};

export default App;