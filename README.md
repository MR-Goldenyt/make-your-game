# 🚀 CosmoBlast

**A modern, feature-rich space shooter built with vanilla JavaScript and DOM manipulation.**

CosmoBlast is an arcade-style space shooter where players defend against waves of increasingly challenging alien invaders. Featuring multiple playable ships, diverse enemy types, power-ups, and polished visual effects, this game demonstrates advanced web game development techniques using pure DOM rendering.

---

## 🎮 Game Features

### Core Gameplay
- **🛸 Three Playable Ships**: Nova, Blaze, and Blink — each with unique visuals and projectile styles
- **👾 Five Enemy Types**: 
  - Basic: Standard straight-moving enemies
  - Fast: Quick-moving threats
  - Zigzag: Enemies that move in sine-wave patterns
  - Shooter: Enemies that fire back at the player
  - Chaser: Intelligent enemies that track player movement
- **🌊 Progressive Wave System**: 5 waves with escalating difficulty and enemy variety
- **⚡ Power-Up System**: Collect power-ups for temporary firing rate boosts (5x faster for 10 seconds)
- **💥 Visual Effects**: Explosion animations and dash cooldown indicators
- **🎯 Scoring System**: Track your performance and survive as long as possible
- **❤️ Health System**: Three lives with visual indicators

### Technical Features
- **Responsive Fullscreen Layout**: Scales perfectly to any screen size
- **DOM-Based Rendering**: All game elements rendered as HTML image elements with CSS transforms
- **Optimized Performance**: 
  - Object pooling for bullets to reduce garbage collection
  - FPS cap system for consistent performance
  - Delta-time based movement for smooth animation
  - Debounced resize handling
  - Efficient DOM manipulation and positioning
- **Modular Architecture**: Clean ES6 module structure for maintainability
- **Collision Detection**: Efficient AABB collision system
- **Audio System**: Sound effects and background music with play/pause controls
- **Menu System**: Main menu, options menu, player selection, pause overlay, and end game screens
- **Input Handling**: Keyboard controls with boost/dash mechanics

---

## 🛠️ Tech Stack

- **HTML5 & DOM API** — Dynamic element creation and manipulation
- **JavaScript (ES6+ Modules)** — Modern, modular architecture
- **CSS3** — Transforms, positioning, responsive layout and animations
- **SVG Graphics** — Scalable vector assets for crisp visuals

---

## 📁 Project Structure

```
make-your-game/
├── index.html                 # Main HTML entry point
├── style.css                  # Global styles and game layout
├── README.md                  # Project documentation
├── assets/
│   ├── elements/              # UI element graphics
│   └── entities/
│       ├── effects/           # Explosion and particle effects
│       ├── enemy_models/      # Enemy ship sprites (5 types)
│       ├── player_models/     # Player ship variants
│       │   ├── blaze/         # Blaze ship assets
│       │   ├── blink/         # Blink ship assets
│       │   └── nova/          # Nova ship assets
│       └── projectiles/       # Bullet and laser sprites
└── scripts/
    ├── main.js                # Application entry and lifecycle management
    ├── game.js                # Core game loop and state management
    ├── models.js              # Ship and enemy configurations
    ├── input.js               # Keyboard input handling
    ├── audio.js               # Sound effect and music system
    ├── utils.js               # Helper functions (AABB, FPS counter, etc.)
    ├── mainMenu.js            # Main menu screen
    ├── playerSelect.js        # Ship selection interface
    ├── optionsMenu.js         # Settings and options
    └── endGameMenu.js         # Game over and victory screens
```

---

## 🎯 How to Play

### Controls
- **Arrow Keys / WASD**: Move your ship
- **Space**: Fire projectiles
- **Shift**: Activate dash boost (cooldown applies)
- **Escape**: Pause game

### Objective
Survive waves of alien invaders by shooting them down while dodging their attacks. Collect power-ups to enhance your firepower temporarily. The game ends when you lose all three lives or complete all waves.

---

## 🎨 Game Architecture

### Main Game Loop
The game uses `requestAnimationFrame` for smooth 60 FPS rendering with delta-time interpolation:
1. **Update**: Process input, update entity positions, check collisions, manage waves
2. **Render**: Update DOM element positions using CSS transforms
3. **Repeat**: Continue loop until game ends

### Enemy Behaviors
- **Straight**: Move directly downward at constant speed
- **Zigzag**: Oscillate horizontally while moving down
- **Chase**: Track player X position and move toward them
- **Shoot**: Fire projectiles at intervals while advancing

### Wave System
Waves progressively introduce new enemy types and increase difficulty through:
- Higher enemy counts
- Speed multipliers (1.1x → 1.4x)
- More complex enemy combinations

### Power-Up Mechanics
- Spawn randomly at intervals (20-40 seconds)
- Boost shooting rate from 200ms cooldown to 40ms (5x faster)
- Duration: 10 seconds
- Visual indicator when active

---

## 🧰 Key Technologies & Patterns

- **ES6 Modules**: Clean separation of concerns
- **DOM-Based Rendering**: Dynamic HTML element creation and CSS transform positioning
- **Object Pooling**: Reuse bullet objects to minimize GC pauses
- **Delta-Time Animation**: Frame-rate independent movement
- **AABB Collision**: Axis-aligned bounding box detection
- **CSS Transforms**: Hardware-accelerated positioning and scaling
- **Event Delegation**: Efficient DOM event handling
- **Debouncing**: Optimized resize event processing

---

## 🎓 Learning Outcomes

This project demonstrates:
- ✅ Advanced game loop architecture with fixed timestep
- ✅ Entity-component patterns for game objects
- ✅ Performance optimization techniques (pooling, capping, delta-time)
- ✅ Collision detection algorithms
- ✅ State management for complex applications
- ✅ Modular JavaScript design patterns
- ✅ DOM manipulation and CSS transform techniques
- ✅ Asset loading and management
- ✅ Audio integration
- ✅ Responsive UI design

---

## 👥 Team

Built with ❤️ by:
- **Yousif Muhammad** ([@ymuhamma](https://github.com/ymuhamma))
- **Ahmed Alsafseef** ([@aalsafse](https://github.com/aalsafse))
- **Mahmood Mohsen** ([@mamohsen](https://github.com/mamohsen))

---

## 🌟 Inspiration

Inspired by the classic **Space Invaders (1978)** by Tomohiro Nishikado, reimagined with modern web technologies and expanded gameplay mechanics.



