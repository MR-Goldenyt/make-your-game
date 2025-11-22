import { getIntInRange } from "./utils.js";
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

export let masterVolume = getIntInRange('volumeGeneral', 100, 0, 100) / 100;
export let sfxVolume = getIntInRange('volumeEffects', 100, 0, 100) / 100;
export let bgmVolume = getIntInRange('volumeBGM', 100, 0, 100) / 100;

const playingSounds = [];

const loadedSounds = {};

let bgmAudioInstance = null;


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

    if (name === 'bgmMain' && bgmAudioInstance && !bgmAudioInstance.paused) {
        return;
    }

    const soundClone = audio.cloneNode();

    soundClone.loop = loop;

    const finalVolume = volume * masterVolume * (name === 'bgmMain' ? bgmVolume : sfxVolume);
    soundClone.volume = finalVolume;

    if (loop && name === 'bgmMain') {
        bgmAudioInstance = soundClone;
    }
    soundClone.volume = finalVolume;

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

export function stopBGM() {
    if (bgmAudioInstance) {
        bgmAudioInstance.pause();
        bgmAudioInstance.currentTime = 0;
        bgmAudioInstance = null;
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
    playingSounds.forEach(audio => {
        audio.play().catch(e => {
        });
    });
}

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

loadAllSounds();