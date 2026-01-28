import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameConfig, Difficulty, Player, Enemy, Rect, Particle, EnemyType, Potion, UpgradeItem, AmbientParticle } from '../types';
import { 
  CANVAS_WIDTH, CANVAS_HEIGHT, GRAVITY, JUMP_FORCE, GROUND_HEIGHT, COLORS, MOVE_SPEED, 
  ATTACK_DURATION, ENEMY_STATS, POTION_SIZE, POTION_HEAL_AMOUNT, UPGRADE_SIZE, WEAPON_STATS,
  CYCLE_DURATION, CYCLE_STOPS 
} from '../constants';
import { audioService } from '../services/audioService';
import { SpriteLibrary } from '../utils/pixelArt';

interface GameEngineProps {
  config: GameConfig;
  onGameOver: (score: number) => void;
  isPaused: boolean;
}

const GameEngine: React.FC<GameEngineProps> = ({ config, onGameOver, isPaused }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  
  // Game State Refs
  const scoreRef = useRef(0);
  const frameRef = useRef(0);
  const worldXRef = useRef(0); 
  const timeRef = useRef(0); // For Day/Night Cycle (0 to CYCLE_DURATION)
  const wasGroundedRef = useRef(true);
  const footstepTimerRef = useRef(0);
  const shakeRef = useRef(0);
  
  const playerRef = useRef<Player>({
    id: 'player',
    x: 100,
    y: CANVAS_HEIGHT - GROUND_HEIGHT - 60,
    w: 30, // Physics width
    h: 50, // Physics height
    vx: 0,
    vy: 0,
    color: COLORS.player,
    isDead: false,
    isGrounded: true,
    isAttacking: false,
    attackTimer: 0,
    hp: 3,
    maxHp: 3,
    invincibilityTimer: 0,
    weaponLevel: 1
  });

  const enemiesRef = useRef<Enemy[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const ambientParticlesRef = useRef<AmbientParticle[]>([]);
  const platformsRef = useRef<Rect[]>([]); 
  const potionsRef = useRef<Potion[]>([]);
  const upgradesRef = useRef<UpgradeItem[]>([]);
  
  // Pattern cache
  const groundPatternRef = useRef<CanvasPattern | null>(null);

  // React State for HUD
  const [hudLives, setHudLives] = useState(3);
  const [hudScore, setHudScore] = useState(0);

  // Initialize Patterns
  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx && SpriteLibrary.ground) {
      groundPatternRef.current = ctx.createPattern(SpriteLibrary.ground, 'repeat');
    }
  }, []);

  const spawnPotion = useCallback((x: number, y: number) => {
    potionsRef.current.push({
      x,
      y,
      w: POTION_SIZE,
      h: POTION_SIZE,
      vx: -MOVE_SPEED, 
      isConsumed: false,
      bobOffset: Math.random() * Math.PI * 2
    });
  }, []);

  const spawnUpgrade = useCallback((x: number, y: number) => {
    upgradesRef.current.push({
      x,
      y,
      w: UPGRADE_SIZE,
      h: UPGRADE_SIZE,
      vx: -MOVE_SPEED,
      isConsumed: false,
      bobOffset: Math.random() * Math.PI * 2,
      level: 1
    });
  }, []);

  // Cycle Helper
  const getCycleData = () => {
    const t = timeRef.current % CYCLE_DURATION;
    const pct = t / CYCLE_DURATION;
    
    // Update Audio Ambience
    audioService.updateAmbience(pct);
    
    // Find interpolation interval
    let startStop = CYCLE_STOPS[0];
    let endStop = CYCLE_STOPS[CYCLE_STOPS.length - 1];
    
    for (let i = 0; i < CYCLE_STOPS.length - 1; i++) {
      if (pct >= CYCLE_STOPS[i].percent && pct < CYCLE_STOPS[i+1].percent) {
        startStop = CYCLE_STOPS[i];
        endStop = CYCLE_STOPS[i+1];
        break;
      }
    }

    const range = endStop.percent - startStop.percent;
    const localPct = (pct - startStop.percent) / range;
    
    // Lerp colors
    const r = Math.round(startStop.color[0] + (endStop.color[0] - startStop.color[0]) * localPct);
    const g = Math.round(startStop.color[1] + (endStop.color[1] - startStop.color[1]) * localPct);
    const b = Math.round(startStop.color[2] + (endStop.color[2] - startStop.color[2]) * localPct);
    const a = startStop.color[3] + (endStop.color[3] - startStop.color[3]) * localPct;

    return {
      colorString: `rgba(${r},${g},${b},${a})`,
      phaseName: startStop.name
    };
  };

  const spawnAmbient = useCallback(() => {
    const { phaseName } = getCycleData();
    
    // Fireflies at Night
    if (phaseName === 'NIGHT' || phaseName === 'SUNSET') {
      if (Math.random() < 0.05) { // 5% chance per frame
        ambientParticlesRef.current.push({
          x: Math.random() * CANVAS_WIDTH,
          y: Math.random() * (CANVAS_HEIGHT - GROUND_HEIGHT),
          vx: (Math.random() - 0.5) * 0.5, // Slow drift
          vy: (Math.random() - 0.5) * 0.5,
          life: 0, // Age up
          maxLife: 100 + Math.random() * 100,
          type: 'firefly',
          size: 2
        });
      }
    }

    // Mist at Dawn
    if (phaseName === 'DAWN') {
      if (Math.random() < 0.02) {
        ambientParticlesRef.current.push({
          x: CANVAS_WIDTH + 50,
          y: CANVAS_HEIGHT - GROUND_HEIGHT - Math.random() * 50,
          vx: -MOVE_SPEED * 1.5, // Faster than world scroll slightly
          vy: 0,
          life: 0,
          maxLife: 300,
          type: 'mist',
          size: 40 + Math.random() * 40
        });
      }
    }
  }, []);

  const spawnEnemy = useCallback(() => {
    let spawnRate = config.difficulty === Difficulty.HARD ? 0.03 : config.difficulty === Difficulty.NORMAL ? 0.02 : 0.015;
    
    // Night Logic: Increase spawn rate
    const { phaseName } = getCycleData();
    if (phaseName === 'NIGHT') {
      spawnRate *= 1.5;
    }

    if (Math.random() < spawnRate) {
      let type: EnemyType = 'zombie';
      const r = Math.random();

      // Weighted random spawns based on difficulty
      if (config.difficulty === Difficulty.EASY) {
        // Easy: Mostly Zombies, rare Fast
        if (r > 0.9) type = 'fast';
        else type = 'zombie';
      } else if (config.difficulty === Difficulty.NORMAL) {
        // Normal: Zombie, Fast, Bat
        if (r > 0.85) type = 'bat';
        else if (r > 0.7) type = 'fast';
        else type = 'zombie';
      } else {
        // Hard: All types including Tank and Armored
        if (r > 0.90) type = 'tank';
        else if (r > 0.80) type = 'bat';
        else if (r > 0.70) type = 'armored';
        else if (r > 0.55) type = 'fast';
        else type = 'zombie';
      }

      const stats = ENEMY_STATS[type];
      const speedVar = Math.random() * 0.5;

      let startY = CANVAS_HEIGHT - GROUND_HEIGHT - stats.h;
      // Bats spawn in the air
      if (type === 'bat') {
        startY = CANVAS_HEIGHT - GROUND_HEIGHT - 120 - Math.random() * 150;
      }

      enemiesRef.current.push({
        id: Math.random().toString(36).substr(2, 9), // Unique ID for audio
        x: CANVAS_WIDTH + Math.random() * 100,
        y: startY,
        w: stats.w,
        h: stats.h,
        vx: -(stats.speed + speedVar),
        vy: 0,
        color: stats.color,
        isDead: false,
        type: type,
        hp: stats.hp,
        maxHp: stats.hp,
        scoreValue: stats.score
      });
    }
  }, [config.difficulty]);

  const spawnPlatform = useCallback(() => {
    if (frameRef.current % 180 === 0) {
      const height = 100 + Math.random() * 100;
      const platformW = 80;
      const platformX = CANVAS_WIDTH + 100;
      const platformY = CANVAS_HEIGHT - GROUND_HEIGHT - height;

      platformsRef.current.push({
        x: platformX,
        y: platformY,
        w: platformW,
        h: 20
      });

      const roll = Math.random();
      if (roll < 0.05) {
        spawnUpgrade(platformX + platformW / 2 - UPGRADE_SIZE / 2, platformY - UPGRADE_SIZE - 10);
      } else {
         const potionChance = config.difficulty === Difficulty.HARD ? 0.3 : config.difficulty === Difficulty.NORMAL ? 0.2 : 0.1;
         if (Math.random() < potionChance) {
           spawnPotion(platformX + platformW / 2 - POTION_SIZE / 2, platformY - POTION_SIZE - 5);
         }
      }
    }
  }, [config.difficulty, spawnPotion, spawnUpgrade]);

  const createParticles = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        life: 30 + Math.random() * 20,
        color,
        size: 2 + Math.random() * 3
      });
    }
  };

  const handleInput = useCallback((action: 'jump' | 'attack') => {
    if (isPaused || playerRef.current.isDead) return;

    if (action === 'jump' && playerRef.current.isGrounded) {
      playerRef.current.vy = JUMP_FORCE;
      playerRef.current.isGrounded = false;
      audioService.playJump();
    }

    if (action === 'attack' && !playerRef.current.isAttacking) {
      playerRef.current.isAttacking = true;
      playerRef.current.attackTimer = ATTACK_DURATION;
      audioService.playAttack();
    }
  }, [isPaused]);

  useEffect(() => {
    const onGameAction = (e: CustomEvent) => {
      handleInput(e.detail.action);
    };
    
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        handleInput('jump');
      }
      if (e.code === 'KeyF' || e.code === 'Enter' || e.code === 'KeyE') {
        handleInput('attack');
      }
    };

    window.addEventListener('game-action' as any, onGameAction);
    window.addEventListener('keydown', onKeyDown);
    
    return () => {
      window.removeEventListener('game-action' as any, onGameAction);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleInput]);


  const update = useCallback(() => {
    if (isPaused || playerRef.current.isDead) return;

    frameRef.current++;
    timeRef.current++; // Cycle progress
    worldXRef.current += MOVE_SPEED;

    if (shakeRef.current > 0) shakeRef.current *= 0.9;
    if (shakeRef.current < 0.1) shakeRef.current = 0;

    // --- Player Physics ---
    const p = playerRef.current;
    p.vy += GRAVITY;
    p.y += p.vy;
    
    // Store grounded state for audio trigger
    const wasGrounded = wasGroundedRef.current;

    // Ground Collision
    let onGround = false;
    let onPlatform = false;

    if (p.y + p.h >= CANVAS_HEIGHT - GROUND_HEIGHT) {
      p.y = CANVAS_HEIGHT - GROUND_HEIGHT - p.h;
      p.vy = 0;
      p.isGrounded = true;
      onGround = true;
    }

    // Platform Collision
    const prevY = p.y - p.vy; 
    
    platformsRef.current.forEach(plat => {
      plat.x -= MOVE_SPEED;
      
      if (
        p.vy >= 0 &&
        p.x + p.w > plat.x &&
        p.x < plat.x + plat.w &&
        p.y + p.h >= plat.y &&
        p.y + p.h <= plat.y + 15 &&
        prevY + p.h <= plat.y
      ) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.isGrounded = true;
        onPlatform = true;
      }
    });

    // FOOTSTEP AUDIO LOGIC
    if (!wasGrounded && p.isGrounded) {
      const surface = onPlatform ? 'wood' : 'grass';
      audioService.playFootstep(surface);
      footstepTimerRef.current = 0;
    }
    
    if (p.isGrounded) {
       footstepTimerRef.current++;
       if (footstepTimerRef.current > 18) {
          const surface = onPlatform ? 'wood' : 'grass';
          audioService.playFootstep(surface);
          footstepTimerRef.current = 0;
       }
    } else {
       footstepTimerRef.current = 10;
    }

    wasGroundedRef.current = p.isGrounded;

    // --- Random Item Spawns ---
    if (Math.random() < 0.001) {
       spawnUpgrade(CANVAS_WIDTH + 50, CANVAS_HEIGHT - GROUND_HEIGHT - UPGRADE_SIZE - 5);
    } else if (Math.random() < (config.difficulty === Difficulty.HARD ? 0.003 : 0.001)) {
       spawnPotion(CANVAS_WIDTH + 50, CANVAS_HEIGHT - GROUND_HEIGHT - POTION_SIZE - 5);
    }

    // --- Items ---
    potionsRef.current.forEach(pot => {
      pot.x += pot.vx;
      if (!pot.isConsumed) {
         if (p.x < pot.x + pot.w && p.x + p.w > pot.x && p.y < pot.y + pot.h && p.y + p.h > pot.y) {
           if (p.hp < p.maxHp) {
             p.hp = Math.min(p.hp + POTION_HEAL_AMOUNT, p.maxHp);
             setHudLives(p.hp);
             audioService.playHeal();
             createParticles(pot.x + pot.w/2, pot.y + pot.h/2, '#ef4444', 15);
             pot.isConsumed = true;
             audioService.playBlockBreak();
           }
         }
      }
    });

    upgradesRef.current.forEach(item => {
      item.x += item.vx;
      if (!item.isConsumed) {
         if (p.x < item.x + item.w && p.x + p.w > item.x && p.y < item.y + item.h && p.y + p.h > item.y) {
           if (p.weaponLevel < 3) {
             p.weaponLevel++;
             audioService.playUpgrade();
             createParticles(item.x + item.w/2, item.y + item.h/2, COLORS.upgrade, 20);
             item.isConsumed = true;
           } else {
             scoreRef.current += 500;
             setHudScore(scoreRef.current);
             audioService.playUpgrade();
             createParticles(item.x + item.w/2, item.y + item.h/2, COLORS.upgrade, 10);
             item.isConsumed = true;
           }
         }
      }
    });

    if (p.isAttacking) {
      p.attackTimer--;
      if (p.attackTimer <= 0) {
        p.isAttacking = false;
      }
    }

    if (p.invincibilityTimer > 0) p.invincibilityTimer--;

    spawnEnemy();
    spawnPlatform();
    spawnAmbient();

    // --- Enemies ---
    for (const enemy of enemiesRef.current) {
      if (p.isDead) break;
      
      enemy.x += enemy.vx;
      
      // Random Groans
      if (!enemy.isDead && Math.random() < 0.002) {
        audioService.playZombieGroan();
      }
      
      if (enemy.type === 'bat') {
        enemy.y += Math.sin(frameRef.current * 0.1) * 1.5;
      }
      
      // PLAYER COLLISION
      if (!enemy.isDead && p.invincibilityTimer === 0) {
        if (
          p.x < enemy.x + enemy.w &&
          p.x + p.w > enemy.x &&
          p.y < enemy.y + enemy.h &&
          p.y + p.h > enemy.y
        ) {
          p.hp--;
          p.invincibilityTimer = 60;
          setHudLives(p.hp);
          audioService.playHit();
          createParticles(p.x + p.w/2, p.y + p.h/2, COLORS.playerAttack, 10);
          shakeRef.current = 10;
          
          if (p.hp <= 0) {
            p.isDead = true;
            audioService.playExplosion();
            onGameOver(scoreRef.current);
            break; // Stop processing collisions
          }
        }
      }

      // ATTACK COLLISION
      if (!enemy.isDead && p.isAttacking) {
        const wStats = WEAPON_STATS[p.weaponLevel];
        const attackBox = { x: p.x + p.w, y: p.y, w: wStats.range, h: p.h };

        if (
          attackBox.x < enemy.x + enemy.w &&
          attackBox.x + attackBox.w > enemy.x &&
          attackBox.y < enemy.y + enemy.h &&
          attackBox.y + attackBox.h > enemy.y
        ) {
          const lastHit = enemy.lastHitFrame || 0;
          if (frameRef.current > lastHit + 10) {
            enemy.hp -= wStats.damage;
            enemy.lastHitFrame = frameRef.current;
            createParticles(enemy.x, enemy.y, '#fff', 5);
            
            if (enemy.hp <= 0) {
              enemy.isDead = true;
              scoreRef.current += enemy.scoreValue;
              setHudScore(scoreRef.current);
              audioService.playEnemyDeath();
              createParticles(enemy.x + enemy.w/2, enemy.y + enemy.h/2, enemy.color, 15);
              
              if (enemy.type === 'tank') shakeRef.current = 15;
              else shakeRef.current = 5;

              const roll = Math.random();
              const upgradeDropChance = 0.05;
              const potionDropChance = config.difficulty === Difficulty.HARD ? 0.25 : 0.15;

              if (roll < upgradeDropChance) {
                 spawnUpgrade(enemy.x, enemy.y + enemy.h - UPGRADE_SIZE);
              } else if (roll < upgradeDropChance + potionDropChance) {
                 spawnPotion(enemy.x, enemy.y + enemy.h - POTION_SIZE);
              }
            } else {
               if (enemy.type !== 'tank') {
                 enemy.x += 30;
               } else {
                 enemy.x += 10;
               }
               audioService.playHit();
            }
          }
        }
      }
    }

    enemiesRef.current = enemiesRef.current.filter(e => e.x > -100 && !e.isDead);
    
    // ATUALIZAÇÃO CRÍTICA: Chama mesmo se estiver morto para limpar os nós
    audioService.updateEnemySpatialAudio(enemiesRef.current, p.x);

    platformsRef.current = platformsRef.current.filter(p => p.x > -100);
    potionsRef.current = potionsRef.current.filter(p => p.x > -100 && !p.isConsumed);
    upgradesRef.current = upgradesRef.current.filter(u => u.x > -100 && !u.isConsumed);

    particlesRef.current.forEach(pt => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      pt.vy += 0.2;
    });
    particlesRef.current = particlesRef.current.filter(pt => pt.life > 0);

    ambientParticlesRef.current.forEach(pt => {
       pt.life++;
       if (pt.type === 'firefly') {
         pt.x += Math.sin(frameRef.current * 0.05 + pt.life) * 0.5;
         pt.y += Math.cos(frameRef.current * 0.05) * 0.5;
         pt.x -= 0.5; 
       } else if (pt.type === 'mist') {
         pt.x += pt.vx;
       }
    });
    ambientParticlesRef.current = ambientParticlesRef.current.filter(pt => {
      if (pt.type === 'firefly') return pt.life < pt.maxLife && pt.x > -50;
      if (pt.type === 'mist') return pt.x > -100;
      return false;
    });

  }, [isPaused, onGameOver, spawnEnemy, spawnPlatform, spawnPotion, spawnUpgrade, spawnAmbient, config.difficulty]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    if (shakeRef.current > 0) {
      const sx = (Math.random() - 0.5) * shakeRef.current;
      const sy = (Math.random() - 0.5) * shakeRef.current;
      ctx.translate(sx, sy);
    }

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = '#020617'; 
    for (let i = 0; i < CANVAS_WIDTH + 1000; i += 1000) {
      const x = (i - worldXRef.current * 0.05) % (CANVAS_WIDTH + 1000);
      const drawX = x < -200 ? x + CANVAS_WIDTH + 1000 : x;
      
      const baseY = CANVAS_HEIGHT - 100;
      ctx.fillRect(drawX + 100, baseY - 150, 100, 150);
      ctx.fillRect(drawX + 50, baseY - 100, 50, 100);
      ctx.fillRect(drawX + 200, baseY - 100, 50, 100);
      
      ctx.fillRect(drawX + 110, baseY - 160, 20, 10);
      ctx.fillRect(drawX + 140, baseY - 160, 20, 10);
      ctx.fillRect(drawX + 170, baseY - 160, 20, 10);
      
      ctx.fillStyle = COLORS.bg; 
      ctx.globalAlpha = 0.3;
      ctx.fillRect(drawX + 130, baseY - 100, 10, 20);
      ctx.fillRect(drawX + 160, baseY - 100, 10, 20);
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = '#020617'; 
      
      ctx.fillRect(drawX + 400, baseY - 50, 30, 50);
      ctx.fillRect(drawX + 430, baseY - 30, 40, 30);
      ctx.fillRect(drawX + 480, baseY - 70, 20, 70);
    }

    ctx.fillStyle = '#0f172a'; 
    for (let i = 0; i < CANVAS_WIDTH + 200; i+= 200) {
      const x = (i - worldXRef.current * 0.1) % (CANVAS_WIDTH + 200);
      const drawX = x < -100 ? x + CANVAS_WIDTH + 200 : x;
      ctx.fillRect(drawX + 30, CANVAS_HEIGHT - 300, 40, 300); 
      ctx.beginPath(); 
      ctx.moveTo(drawX + 50, CANVAS_HEIGHT - 450);
      ctx.lineTo(drawX + 100, CANVAS_HEIGHT - 300);
      ctx.lineTo(drawX, CANVAS_HEIGHT - 300);
      ctx.fill();
    }
    
    ctx.fillStyle = '#1e293b'; 
    for (let i = 0; i < CANVAS_WIDTH + 300; i+= 250) {
      const x = (i - worldXRef.current * 0.3) % (CANVAS_WIDTH + 300);
      const drawX = x < -100 ? x + CANVAS_WIDTH + 300 : x;
      ctx.fillRect(drawX + 40, CANVAS_HEIGHT - 200, 30, 200); 
      ctx.beginPath();
      ctx.moveTo(drawX + 55, CANVAS_HEIGHT - 350);
      ctx.lineTo(drawX + 90, CANVAS_HEIGHT - 200);
      ctx.lineTo(drawX + 20, CANVAS_HEIGHT - 200);
      ctx.fill();
    }

    if (groundPatternRef.current && SpriteLibrary.ground) {
      ctx.fillStyle = groundPatternRef.current;
      ctx.save();
      ctx.translate(-worldXRef.current, 0); 
      ctx.fillRect(worldXRef.current, CANVAS_HEIGHT - GROUND_HEIGHT, CANVAS_WIDTH, GROUND_HEIGHT);
      ctx.restore();
    } else {
      ctx.fillStyle = COLORS.ground;
      ctx.fillRect(0, CANVAS_HEIGHT - GROUND_HEIGHT, CANVAS_WIDTH, GROUND_HEIGHT);
    }
    
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, CANVAS_HEIGHT - GROUND_HEIGHT, CANVAS_WIDTH, 4);

    platformsRef.current.forEach(plat => {
      ctx.fillStyle = '#451a03'; 
      ctx.fillRect(plat.x + plat.w/2 - 12, plat.y, 24, CANVAS_HEIGHT - GROUND_HEIGHT - plat.y);
      ctx.fillStyle = '#14532d'; 
      ctx.fillRect(plat.x, plat.y, plat.w, 20);
      ctx.fillStyle = '#166534'; 
      ctx.fillRect(plat.x, plat.y, plat.w, 5);
    });

    potionsRef.current.forEach(pot => {
       const bobY = Math.sin(frameRef.current * 0.1 + pot.bobOffset) * 4;
       ctx.drawImage(SpriteLibrary.potion, pot.x, pot.y + bobY);
    });

    upgradesRef.current.forEach(item => {
      const bobY = Math.sin(frameRef.current * 0.15 + item.bobOffset) * 6;
      ctx.drawImage(SpriteLibrary.upgrade, item.x, item.y + bobY);
    });

    const p = playerRef.current;
    if (p.invincibilityTimer % 10 < 5) {
      const spriteY = p.y + (Math.sin(frameRef.current * 0.2) * (p.isGrounded && Math.abs(p.vx) > 0 ? 2 : 0)); 
      const breathe = p.isGrounded ? Math.sin(frameRef.current * 0.1) * 1 : 0;
      
      ctx.drawImage(SpriteLibrary.player, p.x, p.y + breathe);

      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      
      let rot = 0;
      if (p.isAttacking) {
        const progress = 1 - (p.attackTimer / ATTACK_DURATION);
        rot = progress * Math.PI; 
      }
      
      ctx.rotate(rot);
      
      const swordSprite = p.weaponLevel === 3 ? SpriteLibrary.sword3 : p.weaponLevel === 2 ? SpriteLibrary.sword2 : SpriteLibrary.sword1;
      ctx.drawImage(swordSprite, 0, -swordSprite.height/2);
      
      if (p.isAttacking) {
        ctx.fillStyle = p.weaponLevel === 3 ? 'rgba(253, 224, 71, 0.5)' : 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        const arcSize = 50 + (p.weaponLevel * 10);
        ctx.arc(0, 0, arcSize, -Math.PI/3, Math.PI/3);
        ctx.fill();
      }
      ctx.restore();
    }

    enemiesRef.current.forEach(e => {
      let sprite = SpriteLibrary.zombie;
      if (e.type === 'fast') sprite = SpriteLibrary.fast;
      if (e.type === 'tank') sprite = SpriteLibrary.tank;
      if (e.type === 'bat') sprite = SpriteLibrary.bat;
      if (e.type === 'armored') sprite = SpriteLibrary.armored;

      const bob = Math.sin(frameRef.current * 0.2 + e.x) * 2;
      ctx.drawImage(sprite, e.x, e.y + bob);

      if ((e.type === 'tank' || e.type === 'armored') && e.hp < e.maxHp) {
        const hpPct = e.hp / e.maxHp;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x, e.y - 12, e.w, 4);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(e.x, e.y - 12, e.w * hpPct, 4);
      }
    });

    particlesRef.current.forEach(pt => {
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size); 
    });

    ambientParticlesRef.current.forEach(pt => {
      if (pt.type === 'firefly') {
        const alpha = Math.abs(Math.sin(frameRef.current * 0.1 + pt.life));
        ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      } else if (pt.type === 'mist') {
        ctx.fillStyle = `rgba(200, 200, 200, 0.1)`;
        ctx.fillRect(pt.x, pt.y, pt.size * 2, pt.size);
      }
    });

    const { colorString } = getCycleData();
    ctx.fillStyle = colorString;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.restore();
  }, []);

  const tick = useCallback(() => {
    update();
    draw();
    requestRef.current = requestAnimationFrame(tick);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(tick);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      audioService.setPaused(true); // Silencia tudo ao desmontar o componente
    };
  }, [tick]);

  return (
    <div className="relative w-full max-w-[800px] aspect-video mx-auto border-4 border-slate-700 rounded-none shadow-[0_0_20px_rgba(0,0,0,0.5)] overflow-hidden bg-black pixel-text">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full h-full block"
      />
      
      <div className="absolute top-4 left-4 flex flex-col gap-2 select-none z-10">
        <div className="flex gap-4 text-3xl font-bold text-white drop-shadow-[2px_2px_0_rgba(0,0,0,1)]">
          <div className="text-red-500 flex gap-1">
             {Array.from({length: hudLives}).map((_, i) => <span key={i}>♥</span>)}
          </div>
          <div className="text-emerald-400">
             {hudScore.toString().padStart(6, '0')}
          </div>
        </div>
        
        <div className="flex items-center gap-2 mt-1">
           <span className="text-slate-300 font-bold text-xl drop-shadow-[1px_1px_0_#000]">SWORD</span>
           <div className="flex gap-1">
             {[1, 2, 3].map(lvl => {
               const isLit = playerRef.current.weaponLevel >= lvl; 
               return (
                 <div key={lvl} className={`w-3 h-3 border-2 border-slate-900 ${isLit ? (lvl===3 ? 'bg-amber-400' : lvl===2 ? 'bg-blue-400' : 'bg-slate-300') : 'bg-slate-800'}`} />
               )
             })}
           </div>
        </div>
      </div>
    </div>
  );
};

export default GameEngine;