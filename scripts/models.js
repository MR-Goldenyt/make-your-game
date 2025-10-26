export const playerModels = [
    {
        name: "Super Nova",
        poweredImg: '/assets/entities/player_models/super_nova/power.svg',
        noPowerImg: '/assets/entities/player_models/super_nova/nopower.svg',
        projectile: '/assets/entities/projectiles/laser.svg'
    },
    {
        name: "Blaze",
        poweredImg: '/assets/entities/player_models/blaze/power.png',
        noPowerImg: '/assets/entities/player_models/blaze/nopower.png',
        projectile: '/assets/entities/projectiles/pellet.png'
    }
];

export const enemyTypes = [
    {
        name: 'basic',
        img: './assets/entities/enemy_models/basic.svg',
        width: 40,
        height: 40,
        speed: 2,
        behavior: 'straight', // simple linear movement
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
        behavior: 'zigzag', // moves in a sine-wave pattern
    },
    {
        name: 'shooter',
        img: './assets/entities/enemy_models/shooter.svg',
        width: 45,
        height: 45,
        speed: 1.5,
        behavior: 'straight',
        ability: 'shoot', // shoots bullets at player
        shootCooldown: 2000,
    },
    {
        name: 'chaser',
        img: './assets/entities/enemy_models/chaser.svg',
        width: 40,
        height: 40,
        speed: 3,
        behavior: 'chase', // follows the player
    },
];

export const explosionImg = '/assets/entities/effects/explosion.gif'

export const waves = [
    { enemyCount: 20, types: ['shooter', 'fast'], speedMultiplier: 1.1 },
    { enemyCount: 12, types: ['basic', 'fast', 'zigzag'], speedMultiplier: 1.2 },
    { enemyCount: 11, types: ['basic', 'fast', 'zigzag', 'shooter'], speedMultiplier: 1.4 },
    { enemyCount: 10, types: ['basic', 'fast', 'shooter', 'zigzag', 'chaser'], speedMultiplier: 1.4 },
    { enemyCount: 15, types: ['basic', 'fast', 'shooter', 'zigzag', 'chaser'], speedMultiplier: 1.4 }
];