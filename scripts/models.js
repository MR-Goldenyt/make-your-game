// Player ship models with their visual assets and projectile types
export const playerModels = [
    {
        name: "Nova",
        poweredImg: '/assets/entities/player_models/nova/power.svg',
        noPowerImg: '/assets/entities/player_models/nova/nopower.svg',
        projectile: '/assets/entities/projectiles/laser.svg'
    },
    {
        name: "Blaze",
        poweredImg: '/assets/entities/player_models/blaze/power.svg',
        noPowerImg: '/assets/entities/player_models/blaze/nopower.svg',
        projectile: '/assets/entities/projectiles/blaze_laser.svg'
    },
    {
        name: "Blink",
        poweredImg: '/assets/entities/player_models/blink/power.svg',
        noPowerImg: '/assets/entities/player_models/blink/nopower.svg',
        projectile: '/assets/entities/projectiles/blink_laser.svg'
    }
];

// Enemy type definitions with their properties and behaviors
export const enemyTypes = [
    {
        name: 'basic',
        img: './assets/entities/enemy_models/basic.svg',
        width: 40,
        height: 40,
        speed: 2,
        behavior: 'straight', 
    },
    {
        name: 'fast',
        img: './assets/entities/enemy_models/fast.svg',
        width: 35,
        height: 35,
        speed: 4,
        behavior: 'straight',
    },
    {
        name: 'zigzag',
        img: './assets/entities/enemy_models/zigzag.svg',
        width: 40,
        height: 40,
        speed: 2,
        behavior: 'zigzag', // Moves in a sine-wave pattern
    },
    {
        name: 'shooter',
        img: './assets/entities/enemy_models/shooter.svg',
        width: 45,
        height: 45,
        speed: 1.5,
        behavior: 'straight',
        ability: 'shoot',
        shootCooldown: 2000,
    },
    {
        name: 'chaser',
        img: './assets/entities/enemy_models/chaser.svg',
        width: 40,
        height: 40,
        speed: 3,
        behavior: 'chase', // Follows the player
    },
];

// Explosion effect image
export const explosionImg = '/assets/entities/effects/explosion.gif'

// Wave configurations defining enemy composition and difficulty progression
export const waves = [
    { enemyCount: 10, types: ['basic', 'fast'], speedMultiplier: 1.1 },
    { enemyCount: 12, types: ['basic', 'fast', 'zigzag'], speedMultiplier: 1.2 },
    { enemyCount: 11, types: ['basic', 'fast', 'zigzag', 'shooter'], speedMultiplier: 1.4 },
    { enemyCount: 10, types: ['basic', 'fast', 'shooter', 'zigzag', 'chaser'], speedMultiplier: 1.4 },
    { enemyCount: 15, types: ['basic', 'fast', 'shooter', 'zigzag', 'chaser'], speedMultiplier: 1.4 }
];