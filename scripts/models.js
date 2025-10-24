export const enemyTypes = [
    {
        name: 'basic',
        img: './assets/entities/basic.svg',
        width: 40,
        height: 40,
        speed: 2,
        behavior: 'straight', // simple linear movement
    },
    {
        name: 'fast',
        img: './assets/entities/fast.svg',
        width: 35,
        height: 35,
        speed: 4,
        behavior: 'straight',
    },
    {
        name: 'zigzag',
        img: './assets/entities/zigzag.svg',
        width: 40,
        height: 40,
        speed: 2,
        behavior: 'zigzag', // moves in a sine-wave pattern
    },
    {
        name: 'shooter',
        img: './assets/entities/shooter.svg',
        width: 45,
        height: 45,
        speed: 1.5,
        behavior: 'straight',
        ability: 'shoot', // shoots bullets at player
        shootCooldown: 2000,
    },
    {
        name: 'chaser',
        img: './assets/entities/chaser.svg',
        width: 40,
        height: 40,
        speed: 3,
        behavior: 'chase', // follows the player
    },
];

export const waves = [
    { enemyCount: 5, types: ['basic'], speedMultiplier: 1 },
    { enemyCount: 8, types: ['basic', 'fast'], speedMultiplier: 1.1 },
    { enemyCount: 10, types: ['basic', 'fast', 'zigzag'], speedMultiplier: 1.2 },
    { enemyCount: 12, types: ['basic', 'fast', 'zigzag', 'shooter'], speedMultiplier: 1.4 },
    { enemyCount: 15, types: ['basic', 'fast', 'shooter', 'zigzag', 'chaser'], speedMultiplier: 1.5 }
];