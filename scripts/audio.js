import { getIntInRange } from "./utils.js";

// Sound effect and music file paths
const SOUND_PATHS = {
    enemyDeath: '/assets/entities/effects/explosion_sound.mp3',
    playerShoot: '/assets/entities/effects/laser_sound.mp3',
    playerDash: '/assets/entities/effects/dash_sound.mp3',
    playerHit: '/assets/entities/effects/hit_sound.mp3',
    gameOver: '/assets/entities/effects/GameOver_sound.mp3',
    victory: '/assets/entities/effects/victory_sound.mp3',
    enemyShoot: '/assets/entities/effects/enemyLaser_sound.mp3',
    numberTick1: '/assets/entities/effects/race1_sound.mp3',
    numberTick2: '/assets/entities/effects/race2_sound.mp3',
    bgmMain: '/assets/entities/effects/background_music.mp3',
};

// Volume settings retrieved from localStorage (0.0 to 1.0)
export let masterVolume = getIntInRange('volumeGeneral', 100, 0, 100) / 100;
export let sfxVolume = getIntInRange('volumeEffects', 100, 0, 100) / 100;
export let bgmVolume = getIntInRange('volumeBGM', 100, 0, 100) / 100;

// Track currently playing sound effects for pause/resume functionality
const playingSounds = [];

// Cache for preloaded audio elements
const loadedSounds = {};

// Reference to the background music instance
let bgmAudioInstance = null;

// Preload all sound effects and music for instant playback
export function loadAllSounds() {
    for (const name in SOUND_PATHS) {
        if (SOUND_PATHS.hasOwnProperty(name)) {
            const audio = new Audio(SOUND_PATHS[name]);
            audio.load(); 
            loadedSounds[name] = audio;
        }
    }
}

// Play a sound effect or music with volume control and optional looping
export function playSound(name, volume = 0.5, loop = false) {
  const audio = loadedSounds[name];

  if (!audio) {
    console.warn(`Sound '${name}' not found or not loaded.`);
    return;
  }

  // Prevent multiple instances of background music
  if (name === 'bgmMain' && bgmAudioInstance && !bgmAudioInstance.paused) {
    return;
  }

  // Clone the audio element to allow overlapping sound effects
  const soundClone = audio.cloneNode();

  soundClone.loop = loop;

  // Calculate final volume based on master volume and category-specific volume
  const finalVolume = volume * masterVolume * (name === 'bgmMain' ? bgmVolume : sfxVolume);
  soundClone.volume = finalVolume;
  
  if (loop && name === 'bgmMain') {
    bgmAudioInstance = soundClone;
  }
  soundClone.volume = finalVolume;

  // Track non-looping sounds for cleanup
  if (!loop) {
    soundClone.onended = () => {
      const index = playingSounds.indexOf(soundClone);
      if (index > -1) {
        playingSounds.splice(index, 1);
      }
    };
    playingSounds.push(soundClone);
  }

    soundClone.play().catch(e => {
        const index = playingSounds.indexOf(soundClone);
        if (index > -1 && !loop) {
            playingSounds.splice(index, 1);
        }
    });
}

// Stop and reset background music
export function stopBGM() {
    if (bgmAudioInstance) {
        bgmAudioInstance.pause();
        bgmAudioInstance.currentTime = 0;
        bgmAudioInstance = null;
    }
}

// Pause all currently playing sounds and background music
export function pauseAllSounds() {
    playingSounds.forEach(audio => {
        if (!audio.paused) {
            audio.pause();
        }
    });
    if (bgmAudioInstance && !bgmAudioInstance.paused) {
        bgmAudioInstance.pause();
    }
}

// Resume all paused sounds and background music
export function resumeAllSounds() {
    if (bgmAudioInstance && bgmAudioInstance.paused) {
        bgmAudioInstance.play().catch(e => { });
    }
    playingSounds.forEach(audio => {
        audio.play().catch(e => {
        });
    });
}

// Listen for volume changes from settings menu and apply them
window.addEventListener('settings:volumeGeneral', e => {
    masterVolume = e.detail.value / 100;
    if (bgmAudioInstance) bgmAudioInstance.volume = bgmVolume * masterVolume;
    playingSounds.forEach(audio => audio.volume = sfxVolume * masterVolume);
});

window.addEventListener('settings:volumeEffects', e => {
    sfxVolume = e.detail.value / 100;
    playingSounds.forEach(audio => audio.volume = sfxVolume * masterVolume);
});

window.addEventListener('settings:volumeBGM', e => {
    bgmVolume = e.detail.value / 100;
    if (bgmAudioInstance) bgmAudioInstance.volume = bgmVolume * masterVolume;
});

// Initialize audio system by preloading all sounds
loadAllSounds();