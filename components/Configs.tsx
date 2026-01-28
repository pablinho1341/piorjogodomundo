import React, { useState } from 'react';
import { GameConfig, Difficulty } from '../types';
import Button from './Button';

interface ConfigsProps {
  currentConfig: GameConfig;
  onSave: (config: GameConfig) => void;
  onBack: () => void;
}

const Configs: React.FC<ConfigsProps> = ({ currentConfig, onSave, onBack }) => {
  const [config, setConfig] = useState<GameConfig>(currentConfig);

  const toggleMusic = () => setConfig({ ...config, music: !config.music });
  const toggleSfx = () => setConfig({ ...config, sfx: !config.sfx });
  
  const setDiff = (d: Difficulty) => setConfig({ ...config, difficulty: d });

  const handleSave = () => {
    onSave(config);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md bg-slate-800/95 p-8 border-4 border-slate-600 shadow-[8px_8px_0_rgba(0,0,0,0.5)] font-['VT323']">
      <h2 className="text-6xl text-emerald-400 mb-8 border-b-4 border-emerald-500/30 pb-2 w-full text-center drop-shadow-[2px_2px_0_#000]">
        CONFIGURATION
      </h2>

      <div className="w-full space-y-6 mb-8 text-2xl">
        
        {/* Audio Settings */}
        <div className="flex justify-between items-center">
          <span className="text-slate-200">Music</span>
          <button 
            onClick={toggleMusic}
            className={`w-16 h-8 border-2 border-black transition-colors ${config.music ? 'bg-emerald-600' : 'bg-slate-600'} relative shadow-[2px_2px_0_#000] active:translate-y-1 active:shadow-none`}
          >
            <div className={`absolute top-1 w-5 h-5 bg-white border border-black transition-all ${config.music ? 'left-9' : 'left-1'}`} />
          </button>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-200">Sound Effects</span>
          <button 
            onClick={toggleSfx}
            className={`w-16 h-8 border-2 border-black transition-colors ${config.sfx ? 'bg-emerald-600' : 'bg-slate-600'} relative shadow-[2px_2px_0_#000] active:translate-y-1 active:shadow-none`}
          >
             <div className={`absolute top-1 w-5 h-5 bg-white border border-black transition-all ${config.sfx ? 'left-9' : 'left-1'}`} />
          </button>
        </div>

        {/* Difficulty */}
        <div className="space-y-2">
           <span className="text-slate-200 block mb-2">Difficulty</span>
           <div className="flex gap-2 text-xl">
             {[Difficulty.EASY, Difficulty.NORMAL, Difficulty.HARD].map((diff) => (
               <button
                 key={diff}
                 onClick={() => setDiff(diff)}
                 className={`flex-1 py-2 font-bold border-2 border-black shadow-[2px_2px_0_#000] active:translate-y-1 active:shadow-none transition-all ${config.difficulty === diff ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}`}
               >
                 {diff}
               </button>
             ))}
           </div>
        </div>

      </div>

      <div className="flex gap-4 w-full">
        <Button variant="secondary" onClick={onBack} className="flex-1">Cancel</Button>
        <Button onClick={handleSave} className="flex-1">Save</Button>
      </div>
    </div>
  );
};

export default Configs;