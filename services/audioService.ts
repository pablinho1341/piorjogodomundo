import * as Tone from 'tone';
import { Enemy } from '../types';

class AudioService {
  private isMuted: boolean = false;
  private isMusicEnabled: boolean = false;
  private isPaused: boolean = false;
  private isInitialized: boolean = false;

  // Synths Reutilizáveis
  private polySynth: Tone.PolySynth | null = null;
  private musicPart: Tone.Part | null = null;
  private noiseSynth: Tone.NoiseSynth | null = null;
  private monoSynth: Tone.MonoSynth | null = null;
  private membraneSynth: Tone.MembraneSynth | null = null;
  private orbSynth: Tone.Synth | null = null;
  private breakSynth: Tone.NoiseSynth | null = null;

  // Ambientes
  private wind: Tone.Noise | null = null;
  private windFilter: Tone.Filter | null = null;

  // Gerenciamento de Inimigos (Usando Tone.js para tudo)
  private enemySynths: Map<string, { 
    osc: Tone.Oscillator, 
    filter: Tone.Filter, 
    panner: Tone.Panner, 
    gain: Tone.Gain 
  }> = new Map();

  async init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      await Tone.start();
      
      // 1. Configurar Efeitos Minecraft
      this.noiseSynth = new Tone.NoiseSynth({
        noise: { type: 'brown' },
        envelope: { attack: 0.1, decay: 0.3, sustain: 0.5 }
      }).toDestination();

      this.monoSynth = new Tone.MonoSynth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.1, decay: 0.3, sustain: 0.3 }
      }).toDestination();

      this.membraneSynth = new Tone.MembraneSynth().toDestination();

      this.orbSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.2, sustain: 0 }
      }).toDestination();

      this.breakSynth = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0 }
      }).toDestination();

      // 2. Configurar Música
      this.polySynth = new Tone.PolySynth(Tone.Synth).toDestination();
      this.musicPart = new Tone.Part((time, note) => {
        if (!this.isPaused && this.isMusicEnabled) {
          this.polySynth?.triggerAttackRelease(note.pitch, note.duration, time);
        }
      }, [
        { time: '0:0', pitch: ['C4', 'E4', 'G4'], duration: '2n' },
        { time: '0:2', pitch: ['D4', 'F4', 'A4'], duration: '2n' },
        { time: '1:0', pitch: ['E4', 'G4', 'B4'], duration: '2n' },
        { time: '1:2', pitch: ['C4', 'E4', 'G4'], duration: '2n' },
        { time: '2:0', pitch: ['A3', 'C4', 'E4'], duration: '2n' },
        { time: '2:2', pitch: ['G3', 'B3', 'D4'], duration: '2n' },
        { time: '3:0', pitch: ['F3', 'A3', 'C4'], duration: '2n' },
        { time: '3:2', pitch: ['C4', 'E4', 'G4'], duration: '1n' },
      ]);
      this.musicPart.loop = true;
      this.musicPart.loopEnd = '4m';

      // 3. Configurar Vento
      this.wind = new Tone.Noise('pink').start();
      this.windFilter = new Tone.Filter(400, 'lowpass');
      this.wind.connect(this.windFilter);
      this.windFilter.toDestination();
      this.windFilter.gain.value = 0; // Começa mudo

      // Volumes Iniciais
      this.applyVolumes();
      
      Tone.Transport.bpm.value = 60;
    } catch (e) {
      console.error("Tone.js init failed", e);
    }
  }

  private applyVolumes() {
    if (this.noiseSynth) this.noiseSynth.volume.value = -20;
    if (this.monoSynth) this.monoSynth.volume.value = -15;
    if (this.membraneSynth) this.membraneSynth.volume.value = -12;
    if (this.orbSynth) this.orbSynth.volume.value = -15;
    if (this.breakSynth) this.breakSynth.volume.value = -20;
    if (this.polySynth) this.polySynth.volume.value = -20;
    if (this.windFilter) this.windFilter.gain.value = this.isMuted ? -Infinity : -20;
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    Tone.Destination.mute = muted;
  }

  setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) {
      Tone.Transport.pause();
      this.clearAllEnemies();
    } else {
      if (this.isMusicEnabled) Tone.Transport.start();
    }
  }

  setMusic(enabled: boolean) {
    this.isMusicEnabled = enabled;
    if (enabled && !this.isPaused) {
      this.musicPart?.start(0);
      Tone.Transport.start();
    } else {
      this.musicPart?.stop();
    }
  }

  // --- SONS DE MINECRAFT ---
  playZombieGroan() { this.monoSynth?.triggerAttackRelease('C2', '0.5'); }
  playZombieHurt() { this.monoSynth?.triggerAttackRelease('E2', '0.2'); }
  playZombieDeath() { 
    const now = Tone.now();
    ['G2', 'F2', 'E2', 'D2', 'C2'].forEach((n, i) => this.monoSynth?.triggerAttackRelease(n, '0.2', now + i * 0.15));
  }
  playOrb() { this.orbSynth?.triggerAttackRelease('E5', '0.2'); }
  playExplosion() { 
    this.noiseSynth?.triggerAttackRelease('0.8');
    this.membraneSynth?.triggerAttackRelease('C1', '0.5');
  }
  playBlockBreak() { this.breakSynth?.triggerAttackRelease('0.15'); }

  // --- SONS DE JOGO ---
  playJump() { this.membraneSynth?.triggerAttackRelease('G2', '0.1'); }
  playAttack() { this.monoSynth?.triggerAttackRelease('A3', '0.1'); }
  playHit() { this.playZombieHurt(); }
  playEnemyDeath() { this.playZombieDeath(); }
  playHeal() { this.monoSynth?.triggerAttackRelease('C4', '0.2'); }
  playUpgrade() { this.playOrb(); }

  // --- AUDIO ESPACIAL ---
  updateEnemySpatialAudio(enemies: Enemy[], playerX: number) {
    if (!this.isInitialized || this.isPaused || this.isMuted) return;

    const currentIds = new Set(enemies.map(e => e.id));
    this.enemySynths.forEach((nodes, id) => {
      if (!currentIds.has(id)) {
        this.stopEnemyNode(id);
      }
    });

    enemies.forEach(enemy => {
      if (!this.enemySynths.has(enemy.id)) this.createEnemyNode(enemy.id);
      const nodes = this.enemySynths.get(enemy.id);
      if (nodes) {
        const pan = Math.max(-1, Math.min(1, (enemy.x - 400) / 400));
        const dist = Math.abs(enemy.x - playerX);
        const vol = Math.max(-60, Math.min(-15, -15 - (dist / 10)));
        nodes.panner.pan.rampTo(pan, 0.1);
        nodes.gain.gain.rampTo(Tone.dbToGain(vol), 0.1);
      }
    });
  }

  private createEnemyNode(id: string) {
    const osc = new Tone.Oscillator(60 + Math.random() * 20, 'sawtooth').start();
    const filter = new Tone.Filter(300, 'lowpass');
    const panner = new Tone.Panner(0);
    const gain = new Tone.Gain(0);

    osc.connect(filter);
    filter.connect(panner);
    panner.connect(gain);
    gain.toDestination();

    this.enemySynths.set(id, { osc, filter, panner, gain });
  }

  private stopEnemyNode(id: string) {
    const nodes = this.enemySynths.get(id);
    if (nodes) {
      nodes.gain.gain.rampTo(0, 0.1);
      nodes.osc.stop("+0.1");
      setTimeout(() => {
        nodes.osc.dispose();
        nodes.filter.dispose();
        nodes.panner.dispose();
        nodes.gain.dispose();
      }, 200);
      this.enemySynths.delete(id);
    }
  }

  private clearAllEnemies() {
    this.enemySynths.forEach((_, id) => this.stopEnemyNode(id));
    this.enemySynths.clear();
  }

  updateAmbience(pct: number) {
    if (this.windFilter) {
      const freq = 300 + (pct * 400);
      this.windFilter.frequency.rampTo(freq, 0.5);
    }
  }

  // Fallback para passos
  playFootstep(surface: string) {
    if (surface === 'grass') this.noiseSynth?.triggerAttackRelease('0.05');
    else this.membraneSynth?.triggerAttackRelease('C2', '0.05');
  }
}

export const audioService = new AudioService();