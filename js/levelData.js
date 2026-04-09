/**
 * levelData.js – Complete level definitions
 * All trap positions, platforms, coins, checkpoints, and special zones
 * are deterministic and hand-placed.
 *
 * Coordinate system: x grows right, y grows down.
 * Tile size reference: 40px
 * Player size: 28w x 36h
 * Ground Y baseline: 520 (canvas height 600, minus some margin)
 */
const LevelData = (() => {
    const TILE = 40;
    const GROUND_Y = 520;
    const CANVAS_H = 600;
    const VOID_Y = CANVAS_H + 100; // Player dies if below this

    // ===================================================================
    // LEVEL 1: "Jump is Not Safe"
    // Theme: jump_trigger_trap + light invisible traps
    // Sections: teach → reinforce → betray
    // ===================================================================
    const level1 = {
        name: "Jump is Not Safe",
        theme: "jump_trap",
        bgColor: "#0d1117",
        bgAccent: "#1a1a2e",
        playerStart: { x: 80, y: GROUND_Y - 38 },

        // Platforms (solid ground and floating platforms)
        platforms: [
            // === Section 1: "Teach" – Normal safe jumps ===
            // Ground
            { x: 0, y: GROUND_Y, w: 600, h: TILE * 2, color: "#2d5a27" },
            // Simple platforms to teach jumping
            { x: 280, y: GROUND_Y - 80, w: 100, h: TILE / 2, color: "#3a7d32" },
            { x: 440, y: GROUND_Y - 140, w: 120, h: TILE / 2, color: "#3a7d32" },
            // Continue ground
            { x: 600, y: GROUND_Y, w: 400, h: TILE * 2, color: "#2d5a27" },

            // === Section 2: "Reinforce" – safe, safe, trap pattern ===
            { x: 1000, y: GROUND_Y, w: 200, h: TILE * 2, color: "#2d5a27" },
            // Gap – platform over gap
            { x: 1250, y: GROUND_Y - 60, w: 80, h: TILE / 2, color: "#3a7d32" },
            // safe ground
            { x: 1380, y: GROUND_Y, w: 200, h: TILE * 2, color: "#2d5a27" },
            // Another safe platform
            { x: 1630, y: GROUND_Y - 80, w: 80, h: TILE / 2, color: "#3a7d32" },
            // Safe ground
            { x: 1760, y: GROUND_Y, w: 200, h: TILE * 2, color: "#2d5a27" },
            // TRAP platform (section 2 trap – 3rd jump)
            { x: 2010, y: GROUND_Y - 70, w: 90, h: TILE / 2, color: "#3a7d32" },
            // Landing after trap zone
            { x: 2150, y: GROUND_Y, w: 300, h: TILE * 2, color: "#2d5a27" },

            // === Section 3: "Betray" – jump=death, walk=safe ===
            { x: 2500, y: GROUND_Y, w: 800, h: TILE * 2, color: "#2d5a27" },
            // Tempting elevated platforms (all trapped)
            { x: 2650, y: GROUND_Y - 100, w: 100, h: TILE / 2, color: "#3a7d32" },
            { x: 2850, y: GROUND_Y - 120, w: 100, h: TILE / 2, color: "#3a7d32" },
            { x: 3050, y: GROUND_Y - 90, w: 100, h: TILE / 2, color: "#3a7d32" },

            // Goal platform
            { x: 3400, y: GROUND_Y, w: 200, h: TILE * 2, color: "#2d5a27" },
        ],

        // Coins (decorative / score)
        coins: [
            { x: 310, y: GROUND_Y - 120, collected: false },
            { x: 480, y: GROUND_Y - 180, collected: false },
            { x: 1280, y: GROUND_Y - 100, collected: false },
            { x: 1660, y: GROUND_Y - 120, collected: false },
            { x: 2040, y: GROUND_Y - 110, collected: false },
            { x: 2700, y: GROUND_Y - 40, collected: false },
            { x: 2900, y: GROUND_Y - 40, collected: false },
            { x: 3100, y: GROUND_Y - 40, collected: false },
        ],

        // Jump-trigger traps: Kill ONLY when player presses jump inside zone
        jumpTraps: [
            // Section 2 – third jump is trapped
            { x: 2000, y: GROUND_Y - 200, w: 120, h: 200, activated: false },
        ],

        // Invisible traps: Kill on any contact, but are nearly invisible
        invisibleTraps: [
            // Section 3 – tiny spike at the start of section 3 if you rush
            { x: 2490, y: GROUND_Y - 10, w: 10, h: 10 },
        ],

        spikes: [
            // 1st Ground Section (0-1200) - Moving Towards
            { x: 500, y: GROUND_Y - 20, w: 60, h: 20, triggerDistance: 250, speed: 4.5, behavior: 'towards', maxDistance: 100 },
            
            // 2nd Ground Section (1380-1580) - Stationary
            { x: 1480, y: GROUND_Y - 20, w: 60, h: 20 },
            
            // 3rd Ground Section (1760-1960) - Moving Away
            { x: 1800, y: GROUND_Y - 20, w: 60, h: 20, triggerDistance: 150, speed: 3.5, behavior: 'away', maxDistance: 80 },
            
            // 4th Ground Section (2150-2450) - Moving Towards
            { x: 2300, y: GROUND_Y - 20, w: 60, h: 20, triggerDistance: 200, speed: 5, behavior: 'towards', maxDistance: 60 },
            
            // 5th Ground Section (2500-3300) - Moving Away
            { x: 2900, y: GROUND_Y - 20, w: 80, h: 20, triggerDistance: 180, speed: 4, behavior: 'away', maxDistance: 120 }
        ],

        // No hollow pipes in level 1
        pipes: [],

        // No reverse control zones in level 1
        reverseZones: [],

        // Normal goal flag
        flag: {
            x: 3530, y: GROUND_Y - 80, w: 20, h: 80,
            moving: false, completed: false
        },

        checkpoints: [],

        // Warning signs (decorative text rendered in-world)
        signs: [
            { x: 150, y: GROUND_Y - 60, text: "Jump for Safety!", color: "#06d6a0" },
            { x: 1050, y: GROUND_Y - 60, text: "The Floor is Lava!", color: "#ffd60a" },
            { x: 2520, y: GROUND_Y - 60, text: "No Traps Ahead", color: "#ff4d6d" },
        ],

        voidY: VOID_Y,
    };

    // ===================================================================
    // LEVEL 2: "Ground Betrays You"
    // Theme: hollow pipes + jump_trigger_trap
    // ===================================================================
    const level2 = {
        name: "Ground Betrays You",
        theme: "hollow_pipe",
        bgColor: "#0f1a0f",
        bgAccent: "#1a2e1a",
        playerStart: { x: 80, y: GROUND_Y - 38 },

        platforms: [
            // === Section 1: Teach safe pipes ===
            { x: 0, y: GROUND_Y, w: 420, h: TILE * 2, color: "#2d5a27" },
            // Pipe platform section
            { x: 480, y: GROUND_Y, w: 240, h: TILE * 2, color: "#2d5a27" },
            { x: 780, y: GROUND_Y, w: 320, h: TILE * 2, color: "#2d5a27" },

            // === Section 2: Hollow pipes introduced ===
            { x: 1200, y: GROUND_Y, w: 170, h: TILE * 2, color: "#2d5a27" },
            { x: 1430, y: GROUND_Y, w: 290, h: TILE * 2, color: "#2d5a27" },
            { x: 1780, y: GROUND_Y, w: 300, h: TILE * 2, color: "#2d5a27" },

            // === Section 3: Mixed safe and hollow ===
            { x: 2180, y: GROUND_Y, w: 340, h: TILE * 2, color: "#2d5a27" },
            { x: 2580, y: GROUND_Y, w: 20, h: TILE * 2, color: "#2d5a27" },
            { x: 2660, y: GROUND_Y, w: 260, h: TILE * 2, color: "#2d5a27" },
            { x: 2980, y: GROUND_Y, w: 20, h: TILE * 2, color: "#2d5a27" },
            { x: 3060, y: GROUND_Y, w: 260, h: TILE * 2, color: "#2d5a27" },
            { x: 3380, y: GROUND_Y, w: 20, h: TILE * 2, color: "#2d5a27" },
            // Goal area
            { x: 3460, y: GROUND_Y, w: 240, h: TILE * 2, color: "#2d5a27" },
        ],

        // Pipes – some solid, some hollow
        pipes: [
            // Section 1: ALL safe pipes (teach trust)
            { x: 420, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" },
            { x: 720, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" },

            // Section 2: walk=fall, edge_jump=safe
            { x: 1370, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#1b8a2e" },  // HOLLOW!
            { x: 1450, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" }, // Safe
            { x: 1720, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#1b8a2e" },  // HOLLOW!

            // Section 3: Guessing game
            { x: 2520, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" }, // Safe
            { x: 2600, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" }, // Safe (Jump trigger is the real trap here)
            { x: 2920, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#1b8a2e" },  // HOLLOW
            { x: 3000, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" }, // Safe
            { x: 3320, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#1b8a2e" }, // Safe
            { x: 3400, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#1b8a2e" },  // HOLLOW
        ],

        jumpTraps: [
            // Section 3 – jump trap spanning BOTH pipes
            { x: 2500, y: GROUND_Y - 200, w: 180, h: 200, activated: false },
        ],

        coins: [
            { x: 440, y: GROUND_Y - 100, collected: false },
            { x: 740, y: GROUND_Y - 100, collected: false },
            { x: 1390, y: GROUND_Y - 100, collected: false },
            { x: 2540, y: GROUND_Y - 100, collected: false },
            { x: 3020, y: GROUND_Y - 100, collected: false },
            { x: 3340, y: GROUND_Y - 100, collected: false },
        ],

        invisibleTraps: [],

        spikes: [],

        reverseZones: [],

        flag: {
            x: 3630, y: GROUND_Y - 80, w: 20, h: 80,
            moving: false, completed: false
        },

        checkpoints: [],

        signs: [
            { x: 100, y: GROUND_Y - 60, text: "Solid Steel Pipes", color: "#06d6a0" },
            { x: 1250, y: GROUND_Y - 60, text: "100% Guaranteed Soil", color: "#ffd60a" },
            { x: 2350, y: GROUND_Y - 60, text: "All Pipes are Safe", color: "#ff4d6d" },
        ],

        voidY: VOID_Y,
    };

    // ===================================================================
    // LEVEL 3: "You Can't Trust Yourself"
    // Theme: reverse controls + hollow pipes
    // ===================================================================
    const level3 = {
        name: "You Can't Trust Yourself",
        theme: "reverse_control",
        bgColor: "#1a0a1a",
        bgAccent: "#2e1a2e",
        playerStart: { x: 80, y: GROUND_Y - 38 },

        platforms: [
            // === Section 1: Teach reverse zone ===
            { x: 0, y: GROUND_Y, w: 500, h: TILE * 2, color: "#5a2d5a" },
            // Gap
            { x: 600, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a2d5a" },
            { x: 1000, y: GROUND_Y, w: 400, h: TILE * 2, color: "#5a2d5a" },

            // === Section 2: Reverse + jumping ===
            { x: 1500, y: GROUND_Y, w: 200, h: TILE * 2, color: "#5a2d5a" },
            { x: 1800, y: GROUND_Y - 80, w: 100, h: TILE / 2, color: "#7d327d" },
            { x: 2000, y: GROUND_Y - 160, w: 100, h: TILE / 2, color: "#7d327d" },
            { x: 2200, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a2d5a" },

            // === Section 3: Reverse + hollow pipes ===
            { x: 2600, y: GROUND_Y, w: 220, h: TILE * 2, color: "#5a2d5a" },
            { x: 2880, y: GROUND_Y, w: 290, h: TILE * 2, color: "#5a2d5a" },
            { x: 3230, y: GROUND_Y, w: 290, h: TILE * 2, color: "#5a2d5a" },
            { x: 3580, y: GROUND_Y, w: 20, h: TILE * 2, color: "#5a2d5a" },
            // Goal
            { x: 3660, y: GROUND_Y, w: 240, h: TILE * 2, color: "#5a2d5a" },
        ],

        pipes: [
            // Section 3: pipes during reverse zones
            { x: 2820, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#6b1b6b" },
            { x: 3170, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#6b1b6b" },
            { x: 3520, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#6b1b6b" },
            { x: 3600, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#6b1b6b" },
        ],

        // Reverse control zones – when player is inside, left/right are swapped
        reverseZones: [
            // Section 1: Short intro zone
            { x: 200, y: GROUND_Y - 200, w: 200, h: 200, color: "rgba(180, 0, 255, 0.12)" },

            // Section 2: Zones over the jumping section
            { x: 1700, y: GROUND_Y - 300, w: 500, h: 300, color: "rgba(180, 0, 255, 0.12)" },

            // Section 3: Larger zone covering pipe area
            { x: 2800, y: GROUND_Y - 300, w: 900, h: 300, color: "rgba(180, 0, 255, 0.12)" },
        ],

        jumpTraps: [],
        invisibleTraps: [],

        spikes: [],

        coins: [
            { x: 300, y: GROUND_Y - 60, collected: false },
            { x: 700, y: GROUND_Y - 60, collected: false },
            { x: 1830, y: GROUND_Y - 130, collected: false },
            { x: 2030, y: GROUND_Y - 200, collected: false },
            { x: 2850, y: GROUND_Y - 30, collected: false },
            { x: 3200, y: GROUND_Y - 30, collected: false },
            { x: 3550, y: GROUND_Y - 30, collected: false },
        ],

        flag: {
            x: 3830, y: GROUND_Y - 80, w: 20, h: 80,
            moving: false, completed: false
        },

        checkpoints: [],

        signs: [
            { x: 100, y: GROUND_Y - 60, text: "Perfectly Normal Controls", color: "#c084fc" },
            { x: 1550, y: GROUND_Y - 60, text: "Speedrun This Part", color: "#ffd60a" },
            { x: 2650, y: GROUND_Y - 60, text: "Trust the Purple Zones", color: "#ff4d6d" },
        ],

        voidY: VOID_Y,
    };

    // ===================================================================
    // LEVEL 4: "The Goal is a Lie"
    // Theme: moving flag + mixed traps
    // ===================================================================
    const level4 = {
        name: "The Goal is a Lie",
        theme: "moving_flag",
        bgColor: "#1a0f0a",
        bgAccent: "#2e1f1a",
        playerStart: { x: 80, y: GROUND_Y - 38 },

        platforms: [
            // === Section 1: Setup with mixed traps ===
            { x: 0, y: GROUND_Y, w: 520, h: TILE * 2, color: "#5a3d27" },
            { x: 580, y: GROUND_Y, w: 340, h: TILE * 2, color: "#5a3d27" },
            { x: 980, y: GROUND_Y, w: 420, h: TILE * 2, color: "#5a3d27" },

            // === Section 2: Flag area ===
            { x: 1500, y: GROUND_Y, w: 600, h: TILE * 2, color: "#5a3d27" },

            // === Section 3: Chase – flag moves forward, player must follow ===
            { x: 2200, y: GROUND_Y, w: 400, h: TILE * 2, color: "#5a3d27" },
            { x: 2700, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a3d27" },
            // Platforms over gaps
            { x: 2620, y: GROUND_Y - 70, w: 60, h: TILE / 2, color: "#7d5a32" },
            { x: 3100, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a3d27" },
            { x: 3020, y: GROUND_Y - 60, w: 60, h: TILE / 2, color: "#7d5a32" },
            { x: 3500, y: GROUND_Y, w: 400, h: TILE * 2, color: "#5a3d27" },
            // Invisible path across the first gap (still works)
            { x: 2600, y: GROUND_Y, w: 100, h: TILE * 2, hidden: true },
        ],

        pipes: [
            // Section 1: hollow pipe trap
            { x: 520, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#8a6b1b" },
            { x: 920, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#8a6b1b" },
        ],

        jumpTraps: [
            // Section 1: Above the "safe" pipe to punish skipping
            { x: 920, y: GROUND_Y - 200, w: 60, h: 200, activated: false },
            // Section 2: Punish jumping to catch the flag immediately
            { x: 1600, y: GROUND_Y - 200, w: 200, h: 200, activated: false },
            // Section 3: Punish high jumps in the middle of the chase
            { x: 2600, y: GROUND_Y - 200, w: 100, h: 200, activated: false },
        ],

        invisibleTraps: [
            // Tiny hidden spike in section 1
            { x: 1200, y: GROUND_Y - 8, w: 10, h: 8 },
        ],

        spikes: [
            // Section 1: Moving spike that chases the player
            { x: 400, y: GROUND_Y - 20, w: 60, h: 20, triggerDistance: 200, speed: 4.5, behavior: 'towards', maxDistance: 150 },
            
            // Section 2: Stationary spike before flag
            { x: 1950, y: GROUND_Y - 20, w: 40, h: 20 },
            
            // Section 3: Spikes on the "safety" platforms
            { x: 2620, y: GROUND_Y - 90, w: 60, h: 20 },
            { x: 3020, y: GROUND_Y - 80, w: 60, h: 20, safe: true },

            // Section 3: Chasers during the flag run
            { x: 2300, y: GROUND_Y - 20, w: 60, h: 20, triggerDistance: 150, speed: 4, behavior: 'away', maxDistance: 200 }
        ],

        reverseZones: [],

        coins: [
            { x: 300, y: GROUND_Y - 60, collected: false },
            { x: 650, y: GROUND_Y - 60, collected: false },
            { x: 1100, y: GROUND_Y - 60, collected: false },
            { x: 1700, y: GROUND_Y - 60, collected: false },
            { x: 2400, y: GROUND_Y - 60, collected: false },
            { x: 2800, y: GROUND_Y - 60, collected: false },
            { x: 3300, y: GROUND_Y - 60, collected: false },
        ],

        // MOVING FLAG: leaps over player and bounces left slowly!
        flag: {
            x: 3700, y: GROUND_Y - 80, w: 20, h: 80,
            moving: true,
            completed: false,
            retreating: false,
            vx: 0,
            vy: 0,
            escapeGrace: 0,
            groundY: GROUND_Y,
            minX: 80,             // Stops at player start if missed
            freezeUntilPast: true,// Freeze until it passes player
            freezeTimer: 60,      // Fallback
            speed: 2.5,           // Slightly slower than player max speed
            triggerDistance: 150, // Triggers when player is close
            escapeGraceTime: 60,  // Can't be caught immediately
        },

        checkpoints: [],

        signs: [
            { x: 100, y: GROUND_Y - 60, text: "Free Secret Path Below", color: "#ffa500" },
            { x: 2250, y: GROUND_Y - 60, text: "The Flag is Waiting", color: "#06d6a0" },
            { x: 3550, y: GROUND_Y - 60, text: "He won't run away", color: "#ff4d6d" },
        ],

        voidY: VOID_Y,
    };

    // ===================================================================
    // LEVEL 5: "Everything Hates You"
    // Theme: full combination of all mechanics
    // ===================================================================
    const level5 = {
        name: "Everything Hates You",
        theme: "full_combination",
        bgColor: "#1a0505",
        bgAccent: "#2e0a0a",
        playerStart: { x: 80, y: GROUND_Y - 38 },

        platforms: [
            // === Section 1: Chaos – all traps mashed together ===
            { x: 0, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a1a1a" },
            { x: 400, y: GROUND_Y, w: 210, h: TILE * 2, color: "#5a1a1a" },
            { x: 320, y: GROUND_Y - 70, w: 60, h: TILE / 2, color: "#7d2a2a" },
            { x: 670, y: GROUND_Y, w: 240, h: TILE * 2, color: "#5a1a1a" },
            { x: 970, y: GROUND_Y, w: 330, h: TILE * 2, color: "#5a1a1a" },
            { x: 1400, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a1a1a" },

            // === Section 2: Precision + all traps ===
            { x: 1800, y: GROUND_Y, w: 100, h: TILE * 2, color: "#5a1a1a" },
            { x: 2000, y: GROUND_Y - 80, w: 70, h: TILE / 2, color: "#7d2a2a" },
            { x: 2150, y: GROUND_Y - 150, w: 70, h: TILE / 2, color: "#7d2a2a" },
            { x: 2300, y: GROUND_Y - 80, w: 70, h: TILE / 2, color: "#7d2a2a" },
            { x: 2450, y: GROUND_Y, w: 210, h: TILE * 2, color: "#5a1a1a" },
            { x: 2720, y: GROUND_Y, w: 230, h: TILE * 2, color: "#5a1a1a" },

            // === Section 3: Finale with moving flag + INVERTED GRAVITY ===
            { x: 3050, y: GROUND_Y, w: 210, h: TILE * 2, color: "#5a1a1a" },
            // Floating platforms for inverted gravity (ceiling)
            { x: 3100, y: GROUND_Y - 300, w: 600, h: TILE, color: "#7d2a2a" },
            { x: 3800, y: GROUND_Y - 250, w: 400, h: TILE, color: "#7d2a2a" },

            // Bottom flooring (safety net just in case)
            { x: 3320, y: GROUND_Y, w: 240, h: TILE * 2, color: "#5a1a1a" },
            { x: 3620, y: GROUND_Y, w: 240, h: TILE * 2, color: "#5a1a1a" },
            { x: 3920, y: GROUND_Y, w: 230, h: TILE * 2, color: "#5a1a1a" },
            { x: 4250, y: GROUND_Y, w: 300, h: TILE * 2, color: "#5a1a1a" },
        ],

        pipes: [
            // Section 1: mixed
            { x: 610, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#8a1b1b" },
            { x: 910, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#8a1b1b" },

            // Section 2: pipes on narrow platforms
            { x: 2660, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#8a1b1b" },

            // Section 3: final gauntlet
            { x: 3260, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#8a1b1b" },
            { x: 3560, y: GROUND_Y - 60, w: 60, h: 60, hollow: true, color: "#8a1b1b" },
            { x: 3860, y: GROUND_Y - 60, w: 60, h: 60, hollow: false, color: "#8a1b1b" },
        ],

        reverseZones: [
            // Section 1: reverse zone starts at midpoint of first hanging block
            { x: 350, y: GROUND_Y - 250, w: 150, h: 250, color: "rgba(180, 0, 255, 0.12)" },

            // Section 2: reverse during precision jumping
            { x: 2000, y: GROUND_Y - 300, w: 450, h: 300, color: "rgba(180, 0, 255, 0.12)" },
        ],

        // Reverse gravity in final chase!
        gravityZones: [
            { x: 3050, y: GROUND_Y - 400, w: 1450, h: 400, hidden: true },
        ],

        jumpTraps: [
            // Section 1
            { x: 1000, y: GROUND_Y - 200, w: 200, h: 200, activated: false },
            // Section 2
            { x: 2700, y: GROUND_Y - 200, w: 150, h: 200, activated: false },
        ],

        invisibleTraps: [
            // Section 1: hidden spike
            { x: 1390, y: GROUND_Y - 8, w: 10, h: 8 },
            // Section 2
            { x: 2440, y: GROUND_Y - 8, w: 10, h: 8 },
        ],

        spikes: [],

        coins: [
            { x: 200, y: GROUND_Y - 60, collected: false },
            { x: 500, y: GROUND_Y - 60, collected: false },
            { x: 800, y: GROUND_Y - 60, collected: false },
            { x: 1200, y: GROUND_Y - 60, collected: false },
            { x: 1900, y: GROUND_Y - 60, collected: false },
            { x: 2180, y: GROUND_Y - 200, collected: false },
            { x: 2550, y: GROUND_Y - 60, collected: false },
            { x: 3150, y: GROUND_Y - 60, collected: false },
            { x: 3450, y: GROUND_Y - 60, collected: false },
            { x: 4350, y: GROUND_Y - 60, collected: false },
        ],

        // MOVING FLAG: escapes backward!
        flag: {
            x: 4400, y: GROUND_Y - 80, w: 20, h: 80,
            moving: true,
            completed: false,
            retreating: false,
            vx: 0,
            vy: 0,
            escapeGrace: 0,
            groundY: GROUND_Y,
            minX: 80,
            freezeUntilPast: true,
            freezeTimer: 60,
            speed: 3.0, // A little faster, requires tighter chase
            triggerDistance: 270, // Trigger at edge of previous platform
            escapeGraceTime: 90,  // Extended since distance is longer
        },

        checkpoints: [],

        signs: [
            { x: 60, y: GROUND_Y - 60, text: "Don't Worry, Be Happy", color: "#ff4d6d" },
            { x: 1850, y: GROUND_Y - 60, text: "Just Keep Running", color: "#ffd60a" },
            { x: 3100, y: GROUND_Y - 60, text: "You've Already Won", color: "#ff4d6d" },
        ],

        voidY: VOID_Y,
    };

    // All levels in order
    const levels = [level1, level2, level3, level4, level5];

    /**
     * Deep clone a level so each play-through starts fresh.
     */
    function getLevel(index) {
        return JSON.parse(JSON.stringify(levels[index]));
    }

    function getLevelCount() {
        return levels.length;
    }

    return { getLevel, getLevelCount, TILE, GROUND_Y, CANVAS_H, VOID_Y };
})();
