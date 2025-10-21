# 🎮 Make Your Game — *Space Invader Edition*

Welcome to **Make Your Game**, a project where we build our own version of **Space Invader** — a modern, browser-based take on the classic arcade shooter.

This project serves as both a **learning experience** and a **framework** for developing small HTML5/JS games that run directly in the browser.

---

## 🚀 Overview

**Title:** Space Invader  
**Genre:** Arcade / Shooter  
**Goal:** Defend Earth by shooting waves of incoming alien invaders. Survive as long as you can!

Players control a ship at the bottom of the screen and fire upward at alien enemies. If the aliens reach the bottom or hit the player, it’s game over.

---

## 🧩 Tech Stack

- **HTML5 Canvas** — rendering graphics  
- **JavaScript (ES6 modules)** — logic and animation  
- **CSS3** — layout and fullscreen design  
- *(Optional)* Vite / Webpack — development bundler  

---

## 🕹️ Features

- [ ] Player movement and shooting  
- [ ] Alien formations and waves  
- [ ] Bullet and collision detection  
- [ ] Score and life tracking  
- [ ] Game over and restart logic  
- [ ] Responsive fullscreen scaling  
- [ ] Sound effects and background music  
- [ ] Clean UI and simple animations  

---

## ✅ Development Checklist

### **Setup**
- [x] Initialize `index.html`, `style.css`, `main.js`
- [x] Create fullscreen canvas
- [x] Handle resize events (Wayland/Hyprland safe)
- [ ] Set up basic game loop (`update()` + `draw()`)

### **Core Mechanics**
- [ ] Implement player movement  
- [ ] Add shooting system  
- [ ] Create enemy waves  
- [ ] Detect collisions  
- [ ] Add win/lose conditions  

### **Visuals & Effects**
- [ ] Add background stars and parallax layers  
- [ ] Add explosion sprites and effects  
- [ ] Create UI for score/lives  
- [ ] Style start and game over screens  

### **Polish**
- [ ] Add sound and background music  
- [ ] Optimize canvas redraws  
- [ ] Add mobile/touch controls  
- [ ] Prepare for web release (GitHub Pages / itch.io)

---

## 🧠 Learning Goals

- Practice game loop structure and frame timing  
- Learn canvas rendering and asset management  
- Implement collision physics and entity updates  
- Improve modular JS and code organization  

---

## 💡 Tips

- Always clear and redraw the canvas each frame.  
- Use `requestAnimationFrame()` for smoother animations.  
- Keep game state organized — player, enemies, bullets, etc.  
- Match your background color with the canvas to prevent flicker when resizing.  

---

## 🪐 Credits

Inspired by the original **Space Invaders (1978)** by Tomohiro Nishikado.  
Built with ❤️ by the *Make Your Game* team.  

---

## 🧾 License

Released under the **MIT License**.  
Feel free to modify, share, or expand upon this project.


