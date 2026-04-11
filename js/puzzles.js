/**
 * puzzles.js – Level end mini-game system refined
 * Upgraded to support mouse interaction and improved logic.
 */
const PuzzleSys = (() => {
    let active = false;
    let type = '';
    let state = null;
    let completed = false;
    let onFinish = null;
    let levelIndex = 0;

    function init(index, callback) {
        active = true;
        levelIndex = index;
        onFinish = callback;
        completed = false;
        const puzzles = ['maze', 'sudoku', 'pattern', 'memory', 'minesweeper'];
        type = puzzles[index] || 'maze';
        setupState();
    }

    function setupState() {
        switch (type) {
            case 'maze':
                state = {
                    grid: [
                        [0, 1, 0, 0, 0],
                        [0, 1, 0, 1, 0],
                        [0, 0, 0, 1, 0],
                        [1, 1, 0, 1, 0],
                        [0, 0, 0, 0, 0]
                    ],
                    px: 0, py: 0, tx: 4, ty: 4
                };
                break;
            case 'sudoku':
                // A valid 2x3 Sudoku: every cell filled 1-3. 
                // Rows must be unique {1,2,3}, columns must have unique {R1, R2}.
                state = {
                    initial: [
                        [1, 0, 0],
                        [0, 3, 1]
                    ],
                    grid: [
                        [1, 0, 0],
                        [0, 3, 1]
                    ],
                    solution: [
                        [1, 2, 3],
                        [2, 3, 1]
                    ],
                    cursorX: 1, cursorY: 0
                };
                break;
            case 'pattern':
                state = {
                    colors: ['#ff4d6d', '#4cc9f0', '#ffd60a', '#b5179e'],
                    sequence: [0, 1, 2, 3].sort(() => Math.random() - 0.5),
                    playerSeq: [],
                    showing: true,
                    showTimer: 120,
                    showIndex: 0,
                    inputDelay: 0,
                    lastClickedIndex: -1,
                    lastClickedTimer: 0
                };
                break;
            case 'memory':
                const symbols = ['★', '♥', '♦'];
                const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
                state = {
                    cards: deck.map(s => ({ symbol: s, flipped: false, matched: false })),
                    flippedIndices: [],
                    matches: 0
                };
                break;
            case 'minesweeper':
                state = {
                    grid: [],
                    size: 4,
                    mines: 3,
                    revealed: 0,
                    bossMode: false
                };
                for(let r=0; r<4; r++) {
                    state.grid[r] = [];
                    for(let c=0; c<4; c++) state.grid[r][c] = { mine: false, revealed: false, neighbors: 0 };
                }
                let placed = 0;
                while(placed < 3) {
                    let r = Math.floor(Math.random()*4), c = Math.floor(Math.random()*4);
                    if(!state.grid[r][c].mine) {
                        state.grid[r][c].mine = true;
                        placed++;
                    }
                }
                // Calculate neighbor counts
                for(let r=0; r<4; r++) {
                    for(let c=0; c<4; c++) {
                        if(state.grid[r][c].mine) continue;
                        let count = 0;
                        for(let dr=-1; dr<=1; dr++) {
                            for(let dc=-1; dc<=1; dc++) {
                                let nr = r+dr, nc = c+dc;
                                if(nr>=0 && nr<4 && nc>=0 && nc<4 && state.grid[nr][nc].mine) count++;
                            }
                        }
                        state.grid[r][c].neighbors = count;
                    }
                }
                break;
        }
    }

    function update() {
        if (!active || completed) return;
        const mouse = Input.getMouse();

        switch (type) {
            case 'maze': updateMaze(); break;
            case 'sudoku': updateSudoku(mouse); break;
            case 'pattern': updatePattern(mouse); break;
            case 'memory': updateMemory(mouse); break;
            case 'minesweeper': updateMinesweeper(mouse); break;
        }
    }

    function updateMaze() {
        if (Input.justPressed('ArrowUp') && state.py > 0 && state.grid[state.py-1][state.px] === 0) state.py--;
        if (Input.justPressed('ArrowDown') && state.py < 4 && state.grid[state.py+1][state.px] === 0) state.py++;
        if (Input.justPressed('ArrowLeft') && state.px > 0 && state.grid[state.py][state.px-1] === 0) state.px--;
        if (Input.justPressed('ArrowRight') && state.px < 4 && state.grid[state.py][state.px+1] === 0) state.px++;
        if (state.px === state.tx && state.py === state.ty) finish();
    }

    function updateSudoku(mouse) {
        // Keyboard controls remain as fallback
        if (Input.justPressed('ArrowLeft')) state.cursorX = (state.cursorX + 2) % 3;
        if (Input.justPressed('ArrowRight')) state.cursorX = (state.cursorX + 1) % 3;
        if (Input.justPressed('ArrowUp') || Input.justPressed('ArrowDown')) state.cursorY = 1 - state.cursorY;
        
        const changeValue = () => {
            if (state.initial[state.cursorY][state.cursorX] === 0) {
                state.grid[state.cursorY][state.cursorX] = (state.grid[state.cursorY][state.cursorX] % 3) + 1;
            }
        };

        if (Input.justPressed(' ') || Input.justPressed('Enter')) changeValue();

        // Mouse click support
        if (mouse.justClicked) {
            const isMobile = window.innerWidth < 600;
            const size = isMobile ? 50 : 60;
            const cx = window.innerWidth / 2, cy = (window.innerHeight - 48) / 2;
            const offsetW = (3 * size) / 2, offsetH = (2 * size) / 2;
            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 3; c++) {
                    const bx = cx - offsetW + c * size, by = cy - offsetH + r * size;
                    if (mouse.x >= bx && mouse.x <= bx + size && mouse.y >= by && mouse.y <= by + size) {
                        state.cursorX = c; state.cursorY = r;
                        changeValue();
                    }
                }
            }
        }

        let win = true;
        for(let r=0; r<2; r++) for(let c=0; c<3; c++) if(state.grid[r][c] !== state.solution[r][c]) win = false;
        if(win) finish();
    }

    function updatePattern(mouse) {
        if (state.showing) {
            state.showTimer--;
            if (state.showTimer <= 0) {
                state.showTimer = 40;
                state.showIndex++;
                if (state.showIndex >= state.sequence.length) { 
                    state.showing = false; 
                    state.showIndex = -1; 
                    state.inputDelay = 20; // 20 frame delay before clicking allowed
                }
            }
            return;
        }

        if (state.inputDelay > 0) {
            state.inputDelay--;
            return;
        }

        if (state.lastClickedTimer > 0) state.lastClickedTimer--;

        if (mouse.justClicked) {
            const spacing = 100, size = 80;
            const cx = window.innerWidth / 2, cy = (window.innerHeight - 48) / 2;
            for (let i = 0; i < 4; i++) {
                const bx = cx - 2 * spacing + i * spacing, by = cy - 40;
                if (mouse.x >= bx && mouse.x <= bx + size && mouse.y >= by && mouse.y <= by + size) {
                    state.lastClickedIndex = i;
                    state.lastClickedTimer = 15;
                    checkPattern(i);
                }
            }
        }
        
        // Keyboard mapping 1-4
        ['1','2','3','4'].forEach((k, i) => { if(Input.justPressed(k)) checkPattern(i); });
    }

    function checkPattern(idx) {
        state.playerSeq.push(idx);
        if (idx !== state.sequence[state.playerSeq.length - 1]) {
            state.playerSeq = []; state.showing = true; state.showIndex = 0; state.showTimer = 60;
            AudioSys.death();
        } else if (state.playerSeq.length === state.sequence.length) finish();
    }

    function updateMemory(mouse) {
        if (state.flippedIndices.length === 2) {
            if (Input.anyKeyJustPressed() || mouse.justClicked) {
                const [i1, i2] = state.flippedIndices;
                if (state.cards[i1].symbol !== state.cards[i2].symbol) {
                    state.cards[i1].flipped = false; state.cards[i2].flipped = false;
                } else {
                    state.cards[i1].matched = true; state.cards[i2].matched = true;
                    state.matches++;
                }
                state.flippedIndices = [];
                if (state.matches === 3) finish();
            }
            return;
        }

        if (mouse.justClicked) {
            const isMobile = window.innerWidth < 600;
            const spacing = isMobile ? 50 : 80;
            const size = isMobile ? 40 : 60;
            const cx = window.innerWidth / 2, cy = (window.innerHeight - 48) / 2;
            for (let i = 0; i < 6; i++) {
                // Adjust position for mobile to fit on screen
                const bx = isMobile ? (cx - 3 * spacing + i * spacing + 25) : (cx - 3 * spacing + i * spacing + 40);
                const by = cy - 30;
                if (mouse.x >= bx && mouse.x <= bx + size && mouse.y >= by && mouse.y <= by + size) {
                    if (!state.cards[i].flipped && !state.cards[i].matched) {
                        state.cards[i].flipped = true; state.flippedIndices.push(i);
                    }
                }
            }
        }
    }

    function updateMinesweeper(mouse) {
        if (state.bossMode) { updateBoss(); return; }

        if (mouse.justClicked) {
            const size = 40, offset = (4 * size) / 2;
            const cx = window.innerWidth / 2, cy = (window.innerHeight - 48) / 2;
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 4; c++) {
                    const bx = cx - offset + c * size, by = cy - offset + r * size;
                    if (mouse.x >= bx && mouse.x <= bx + size && mouse.y >= by && mouse.y <= by + size) {
                        const cell = state.grid[r][c];
                        if (!cell.revealed) {
                            cell.revealed = true;
                            if (cell.mine) { AudioSys.death(); setupState(); }
                            else { state.revealed++; if (state.revealed === 13) startBoss(); }
                        }
                    }
                }
            }
        }
    }

    function startBoss() {
        state.bossMode = true; state.bossY = 0; state.bossTimer = 0; state.bossPhase = 'intro';
        state.hp = 300; state.maxHp = 300; state.hurtTimer = 0;
        state.dodgeGoal = 6; state.dodges = 0;
        state.laserX = 1000; state.laserSpeed = 8;
        state.playerX = 0; // Player horizontal position
        state.playerY = 0; state.playerVY = 0; state.isJumping = false;
        state.playerVX = 0; // Player horizontal velocity
        state.fireballs = [];
        state.trollPhase = false;
        // Boss movement state - slower movement
        state.bossX = 0; // Relative to center
        state.bossVX = 1.2; // Slower horizontal speed
        state.bossMoveRange = 200; // How far it moves left/right
        state.bossVY = 0.8; // Slower vertical bobbing speed
        state.bossMoveYRange = 40; // Smaller vertical bobbing range
        state.bossBaseY = 0; // Base Y offset
        // Movable spikes
        state.spikes = [];
        state.spikeTimer = 0;
        for (let i = 0; i < 1; i++) {
            state.spikes.push({
                x: (Math.random() - 0.5) * 400, // Random position
                y: 0, // On ground
                vx: (Math.random() > 0.5 ? 1 : -1) * (1 + Math.random()), // Random direction
                vy: 0,
                changeTimer: 60 + Math.floor(Math.random() * 60) // Change direction every 1-2 seconds
            });
        }
    }



    function updateBoss() {
        state.bossTimer++;
        if (state.hurtTimer > 0) state.hurtTimer--;

        const mouse = Input.getMouse();
        const cx = window.innerWidth / 2, cy = (window.innerHeight - 48) / 2;

        // --- PLAYER MOVEMENT (Arrow keys) ---
        if (!state.trollPhase) {
            // Horizontal movement
            if (Input.isDown('ArrowLeft')) {
                state.playerVX = -3;
            } else if (Input.isDown('ArrowRight')) {
                state.playerVX = 3;
            } else {
                state.playerVX *= 0.8; // Deceleration
            }

            // Clamp player speed
            state.playerVX = Math.max(-3, Math.min(3, state.playerVX));

            // Update player X position
            state.playerX += state.playerVX;

            // Keep player in bounds (relative to center)
            // TROLL: On mobile, player can actually walk off-screen to escape!
            const isMobile = window.innerWidth < 600;
            const playerBounds = isMobile ? 1200 : 280; 
            state.playerX = Math.max(-playerBounds, Math.min(playerBounds, state.playerX));

            // Jump
            if ((Input.justPressed(' ') || Input.justPressed('ArrowUp')) && !state.isJumping) {
                state.playerVY = -12;
                state.isJumping = true;
            }

            // Player physics
            state.playerY += state.playerVY;
            if (state.playerY < 0) {
                state.playerVY += 0.6; // Gravity
            } else {
                state.playerY = 0;
                state.playerVY = 0;
                state.isJumping = false;
            }
        }

        // --- BOSS MOVEMENT (constant slow motion) ---
        if (!state.trollPhase) {
            // Horizontal movement - bounce back and forth slowly
            state.bossX += state.bossVX;
            if (state.bossX > state.bossMoveRange || state.bossX < -state.bossMoveRange) {
                state.bossVX *= -1; // Reverse direction
            }

            // Vertical bobbing movement - stays near ground
            state.bossBaseY += state.bossVY;
            if (state.bossBaseY > state.bossMoveYRange || state.bossBaseY < -state.bossMoveYRange) {
                state.bossVY *= -1; // Reverse direction
            }
        }

        // --- MOVABLE SPIKES (random movement) ---
        if (!state.trollPhase) {
            state.spikeTimer++;
            for (const spike of state.spikes) {
                // Update position
                spike.x += spike.vx;
                
                // Change direction randomly
                spike.changeTimer--;
                if (spike.changeTimer <= 0) {
                    spike.vx = (Math.random() > 0.5 ? 1 : -1) * (1 + Math.random() * 1.5);
                    spike.changeTimer = 60 + Math.floor(Math.random() * 60);
                }

                // Keep spikes in bounds
                const spikeBounds = 300;
                if (spike.x < -spikeBounds || spike.x > spikeBounds) {
                    spike.vx *= -1;
                    spike.x = Math.max(-spikeBounds, Math.min(spikeBounds, spike.x));
                }

                // Check collision with player
                const playerScreenX = cx + state.playerX;
                const playerScreenY = cy + 170 + state.playerY;
                const spikeScreenX = cx + spike.x;
                const spikeScreenY = cy + 170;

                // Simple AABB check for spike-player collision
                if (Math.abs(playerScreenX - spikeScreenX) < 30 && Math.abs(playerScreenY - spikeScreenY) < 30) {
                    // Player hit spike - restart boss
                    AudioSys.death();
                    AudioSys.laugh();
                    startBoss();
                    return;
                }
            }
        }

        // --- CHECK BOSS-PLAYER COLLISION (Boss revives on contact) ---
        if (!state.trollPhase) {
            const bossScreenX = cx + state.bossX;
            const bossScreenY = cy + state.bossBaseY - 50;
            const playerScreenX = cx + state.playerX;
            const playerScreenY = cy + 170 + state.playerY;

            // Check if player touches boss
            if (Math.abs(playerScreenX - bossScreenX) < 120 && Math.abs(playerScreenY - bossScreenY) < 120) {
                // Boss revives to full health!
                state.hp = state.maxHp;
                state.hurtTimer = 20;
                AudioSys.laugh();
                // Push player back
                state.playerVX = (state.playerX < state.bossX) ? -5 : 5;
                state.playerVY = -8;
                state.isJumping = true;
            }
        }

        // --- BOSS ATTACK LOGIC (Fireball 'R') ---
        if (Input.justPressed('r') && !state.trollPhase && state.bossPhase === 'attack') {
            // Fireball spawns at player position, aims toward current boss position
            const bossScreenX = cx + state.bossX;
            const bossScreenY = cy + state.bossBaseY - 50;
            const playerScreenX = cx + state.playerX;
            const playerScreenY = cy + 170 + state.playerY;

            // Calculate direction strictly toward the boss
            const distToBoss = state.bossX - state.playerX;
            const direction = distToBoss >= 0 ? 1 : -1;

            state.fireballs.push({
                x: playerScreenX + (18 * direction),
                y: playerScreenY - 20,
                vx: 13 * direction,
                midAir: state.playerY < -5, // Only works if actually in air
                targetX: bossScreenX,
                targetY: bossScreenY
            });
        }

        // Update fireballs
        for (let i = state.fireballs.length - 1; i >= 0; i--) {
            const f = state.fireballs[i];
            f.x += f.vx;

            // Check collision with boss head area (now uses dynamic boss position)
            const bossScreenX = cx + state.bossX;
            const bossScreenY = cy + state.bossBaseY - 50;
            const bossLeft = bossScreenX - 100;
            const bossRight = bossScreenX + 100;
            const bossTop = bossScreenY - 100;
            const bossBottom = bossScreenY + 100;

            if (f.x > bossLeft && f.x < bossRight && f.y > bossTop && f.y < bossBottom) {
                if (f.midAir) {
                    state.hp -= 20; // 15 hits to kill (300 HP / 20)
                    state.hurtTimer = 10;
                    AudioSys.jump();

                    // Retaliation - slightly speed up boss movement when hit
                    state.bossVX = state.bossVX > 0 ?
                        Math.min(state.bossVX + 0.1, 2.5) :
                        Math.max(state.bossVX - 0.1, -2.5);

                    if (state.hp <= 0) {
                        state.hp = 0;
                        state.trollPhase = true;
                        state.bossPhase = 'fake_win';
                    }
                } else {
                    // TROLLED: Ground shot does nothing but make the dog laugh
                    AudioSys.laugh();
                }
                state.fireballs.splice(i, 1);
                continue;
            }

            // Remove off-screen fireballs
            if (f.x > cx + 400 || f.x < cx - 400) state.fireballs.splice(i, 1);
        }

        // --- FAKE WIN LOGIC ---
        if (state.trollPhase) {
            if (mouse.justClicked) {
                // Giant fake button (center)
                if (mouse.x > cx - 150 && mouse.x < cx + 150 && mouse.y > cy + 20 && mouse.y < cy + 80) {
                    // TROLLED: restart level 1
                    AudioSys.laugh();
                    setTimeout(() => location.reload(), 500);
                }
                // Small real win button (top right corner of boss face area)
                const bossScreenX = cx + state.bossX;
                const bossScreenY = cy + state.bossBaseY - 50;
                if (mouse.x > bossScreenX + 70 && mouse.x < bossScreenX + 100 && 
                    mouse.y > bossScreenY - 100 && mouse.y < bossScreenY - 70) {
                    finish();
                }
            }
        }

        // Phase transitions
        if (state.bossPhase === 'intro') {
            if (state.bossTimer > 100) state.bossPhase = 'attack';
        }
    }

    function reset() {
        active = false;
        completed = false;
        state = null;
    }

    function finish() {
        completed = true; AudioSys.victory();
        setTimeout(() => { active = false; if (onFinish) onFinish(); }, 800);
    }

    return { init, update, reset, isActive: () => active, getState: () => ({ type, ...state }) };
})();
