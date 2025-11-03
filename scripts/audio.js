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

// array to store references to all active sound clones
const playingSounds = [];

// This object will store the pre-loaded Audio objects
const loadedSounds = {};

// Rate-limiting for enemy shooting sound (shared state for rate limiting)
let lastEnemyShootSoundTime = 0;
const ENEMY_SHOOT_SOUND_RATE_LIMIT = 50; // in milliseconds

// Variable to hold the single, persistent BGM Audio object
let bgmAudioInstance = null;


/**
 * Function to load all sounds when the game starts.
 * Should be called once at game initialization.
 */
export function loadAllSounds() {
    for (const name in SOUND_PATHS) {
        if (SOUND_PATHS.hasOwnProperty(name)) {
            const audio = new Audio(SOUND_PATHS[name]);
            audio.load(); // Request the browser to load the file
            loadedSounds[name] = audio;
        }
    }
}

export function playSound(name, volume = 0.5, loop = false) {
    const audio = loadedSounds[name];

    if (!audio) {
        console.warn(`Sound '${name}' not found or not loaded.`);
        return;
    }

    // If it's BGM and it's already playing, do nothing, or if an instance exists, use it
    if (name === 'bgmMain' && bgmAudioInstance && !bgmAudioInstance.paused) {
        return;
    }

    // Clone: Create a new instance
    const soundClone = audio.cloneNode();

    // Set the loop property if requested
    soundClone.loop = loop;

    // If this is the BGM, store the reference to control it later
    if (loop && name === 'bgmMain') {
        bgmAudioInstance = soundClone;
    }
    // Adjust Volume
    soundClone.volume = volume;

    // We only track non-looping sounds for automatic cleanup.
    if (!loop) {
        soundClone.onended = () => {
            const index = playingSounds.indexOf(soundClone);
            if (index > -1) {
                playingSounds.splice(index, 1);
            }
        };
        playingSounds.push(soundClone);
    }


    // Play: Use .catch() to handle potential Autoplay Policy errors
    soundClone.play().catch(e => {
        // If play fails (e.g., policy error), remove it from tracking
        const index = playingSounds.indexOf(soundClone);
        if (index > -1 && !loop) { // Only remove from playingSounds if it's not looping BGM
            playingSounds.splice(index, 1);
        }
    });
}

export function stopBGM() {
    if (bgmAudioInstance) {
        bgmAudioInstance.pause();
        bgmAudioInstance.currentTime = 0; // Reset to start
        bgmAudioInstance = null; // Clear the reference
    }
}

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

export function resumeAllSounds() {
    if (bgmAudioInstance && bgmAudioInstance.paused) {
        bgmAudioInstance.play().catch(e => { });
    }
    // Resume sound effects
    playingSounds.forEach(audio => {
        audio.play().catch(e => {
            // Ignore or log error if play is blocked
        });
    });
}

export function playEnemyShootRateLimited(volume = 0.03) {
    const now = performance.now();
    if (now - lastEnemyShootSoundTime > ENEMY_SHOOT_SOUND_RATE_LIMIT) {
        playSound('enemyShoot', volume);
        lastEnemyShootSoundTime = now;
    }
}

// Call loadAllSounds immediately so audio files are ready when needed
loadAllSounds();