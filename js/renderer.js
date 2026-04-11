/**
 * renderer.js – Canvas rendering engine
 * Draws all game elements with a smooth side-scrolling camera.
 * Uses simple geometric shapes only (no external assets).
 */
const Renderer = (() => {
    let canvas, ctx;
    let cameraX = 0;
    let cameraY = 0;
    let canvasW = 0;
    let canvasH = 0;
    const CAMERA_SMOOTHING = 0.08;
    const HUD_HEIGHT = 48;

    // Particle system
    let particles = [];

    // Screen shake
    let shakeMag = 0;

    /**
     * Trigger a screen shake effect.
     * @param {number} amount – initial shake pixels
     */
    function triggerShake(amount) {
        shakeMag = amount;
    }

    /**
     * Initialize the renderer.
     */
    function init() {
        canvas = document.getElementById('game-canvas');
        ctx = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
    }

    function resize() {
        canvasW = window.innerWidth;
        canvasH = window.innerHeight - HUD_HEIGHT;
        canvas.width = canvasW;
        canvas.height = canvasH;
    }

    /**
     * Update camera to smoothly follow the player.
     */
    function updateCamera(playerX, playerY) {
        const targetX = playerX - canvasW / 3;
        const targetY = Math.min(0, playerY - canvasH / 2);

        cameraX += (targetX - cameraX) * CAMERA_SMOOTHING;
        cameraY += (targetY - cameraY) * CAMERA_SMOOTHING;

        // Don't scroll past the start
        if (cameraX < 0) cameraX = 0;
    }

    /**
     * Spawn particles at a position.
     */
    function spawnParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            particles.push({
                x, y,
                vx: (Math.cos(i * Math.PI * 2 / count)) * (2 + i % 3),
                vy: (Math.sin(i * Math.PI * 2 / count)) * (2 + i % 3) - 2,
                life: 30 + (i % 15),
                maxLife: 30 + (i % 15),
                color,
                size: 3 + (i % 3)
            });
        }
    }

    /**
     * Update and draw particles.
     */
    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1;
            p.life--;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function drawParticles() {
        for (const p of particles) {
            const alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - cameraX, p.y - cameraY, p.size, p.size);
        }
        ctx.globalAlpha = 1;
    }

    /**
     * Render the complete game frame.
     */
    function render(level, playerState) {
        // Clear
        ctx.fillStyle = level.bgColor || '#0d1117';
        ctx.fillRect(0, 0, canvasW, canvasH);

        // Background decoration (parallax grid)
        drawBackground(level);

        // Screen shake offset
        let shakeOffX = 0, shakeOffY = 0;
        if (shakeMag > 0.5) {
            shakeOffX = (Math.random() - 0.5) * shakeMag;
            shakeOffY = (Math.random() - 0.5) * shakeMag;
            shakeMag *= 0.75;
        } else {
            shakeMag = 0;
        }

        ctx.save();
        ctx.translate(shakeOffX, shakeOffY);

        // Gravity zones (behind everything)
        drawGravityZones(level.gravityZones || []);

        // Reverse control zones (behind platforms)
        drawReverseZones(level.reverseZones || []);

        // Draw platforms
        drawPlatforms(level.platforms);

        // Draw fake basements under pipes
        drawFakeBasements(level);

        // Draw pipes
        drawPipes(level.pipes || []);

        // Draw spikes
        drawSpikes(level.spikes || []);

        // Draw invisible traps
        drawInvisibleTraps(level.invisibleTraps || []);

        // Draw jump trap zones (invisible – by design)
        drawJumpTrapZones(level.jumpTraps || []);

        // Draw coins
        drawCoins(level.coins);

        // Draw checkpoints
        drawCheckpoints(level.checkpoints);

        // Draw signs
        drawSigns(level.signs || []);

        // Draw flag
        drawFlag(level.flag);

        // Draw player
        drawPlayer(playerState);

        // Draw particles
        updateParticles();
        drawParticles();

        // Draw puzzle overlay
        if (PuzzleSys.isActive()) {
            drawPuzzleOverlay(PuzzleSys.getState());
        }

        ctx.restore();
    }

    // ===== Drawing helpers =====

    function drawBackground(level) {
        const accent = level.bgAccent || '#1a1a2e';
        ctx.fillStyle = accent;

        // Parallax dots/grid
        const parallaxFactor = 0.2;
        const offsetX = cameraX * parallaxFactor;
        const spacing = 80;

        for (let gx = -spacing; gx < canvasW + spacing; gx += spacing) {
            for (let gy = -spacing; gy < canvasH + spacing; gy += spacing) {
                const wx = gx + (offsetX % spacing);
                ctx.globalAlpha = 0.15;
                ctx.fillRect(wx, gy, 2, 2);
            }
        }
        ctx.globalAlpha = 1;
    }

    function drawPlatforms(platforms) {
        for (const p of platforms) {
            if (p.hidden) continue;
            const sx = p.x - cameraX;
            const sy = p.y - cameraY;

            // Main platform body
            ctx.fillStyle = p.color || '#2d5a27';
            ctx.fillRect(sx, sy, p.w, p.h);

            // Grass/top highlight
            ctx.fillStyle = lightenColor(p.color || '#2d5a27', 30);
            ctx.fillRect(sx, sy, p.w, 4);

            // Subtle texture lines
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 1;
            for (let lx = 0; lx < p.w; lx += 20) {
                ctx.beginPath();
                ctx.moveTo(sx + lx, sy + 4);
                ctx.lineTo(sx + lx, sy + p.h);
                ctx.stroke();
            }
        }
    }

    function drawPipes(pipes) {
        for (const pipe of pipes) {
            const sx = pipe.x - cameraX;
            const sy = pipe.y - cameraY;

            // Pipe body – all look identical regardless of hollow
            ctx.fillStyle = pipe.color || '#1b8a2e';
            ctx.fillRect(sx, sy, pipe.w, pipe.h);

            // Pipe rim (top wider section)
            ctx.fillStyle = lightenColor(pipe.color || '#1b8a2e', 20);
            ctx.fillRect(sx - 4, sy, pipe.w + 8, 12);

            // Pipe highlights
            ctx.fillStyle = lightenColor(pipe.color || '#1b8a2e', 40);
            ctx.fillRect(sx + 4, sy + 12, 6, pipe.h - 12);

            // Pipe shadow
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(sx + pipe.w - 10, sy + 12, 6, pipe.h - 12);
        }
    }

    function drawSpikes(spikes) {
        for (const spike of spikes) {
            const sx = spike.x - cameraX;
            const sy = spike.y - cameraY;
            const count = Math.floor(spike.w / 12);

            ctx.fillStyle = '#c0c0c0';
            for (let i = 0; i < count; i++) {
                ctx.beginPath();
                const bx = sx + i * 12;
                ctx.moveTo(bx, sy + spike.h);
                ctx.lineTo(bx + 6, sy);
                ctx.lineTo(bx + 12, sy + spike.h);
                ctx.closePath();
                ctx.fill();
            }
        }
    }

    function drawInvisibleTraps(traps) {
        // Barely visible – just a very faint shimmer
        for (const trap of traps) {
            const sx = trap.x - cameraX;
            const sy = trap.y - cameraY;
            ctx.fillStyle = 'rgba(255, 50, 50, 0.04)';
            ctx.fillRect(sx, sy, trap.w, trap.h);
        }
    }

    function drawJumpTrapZones(traps) {
        // Completely invisible – that's the troll!
    }

    function drawReverseZones(zones) {
        // Completely invisible – player discovers reversed controls by playing
    }

    /**
     * Draw gravity flip zones with a subtle cyan tint and upward arrows.
     */
    function drawGravityZones(zones) {
        for (const zone of zones) {
            if (zone.hidden) continue;
            const sx = zone.x - cameraX;
            const sy = zone.y - cameraY;

            // Subtle tint
            ctx.fillStyle = 'rgba(80, 200, 255, 0.07)';
            ctx.fillRect(sx, sy, zone.w, zone.h);

            // Dashed border
            ctx.strokeStyle = 'rgba(80, 200, 255, 0.25)';
            ctx.lineWidth = 1;
            ctx.setLineDash([6, 4]);
            ctx.strokeRect(sx, sy, zone.w, zone.h);
            ctx.setLineDash([]);

            // Upward arrows as hint
            ctx.fillStyle = 'rgba(80, 200, 255, 0.3)';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            for (let ay = sy + 60; ay < sy + zone.h - 20; ay += 80) {
                ctx.fillText('↕', sx + zone.w / 2, ay);
            }
        }
    }

    /**
     * Draw fake ground/basements under pipes so gaps look like solid ground.
     * This makes hollow pipes even more deceptive.
     */
    function drawFakeBasements(level) {
        const pipes = level.pipes || [];
        if (pipes.length === 0) return;

        // Use first ground platform's color for the fake basements
        const groundColor = level.platforms[0]?.color || '#2d5a27';
        const TILE = 40;
        const GROUND_Y = 520;

        for (const pipe of pipes) {
            const sx = pipe.x - cameraX - 10; // Slightly wider than pipe
            const sy = GROUND_Y - cameraY;
            const fw = pipe.w + 20;
            const fh = TILE * 2;

            // Main fake ground body (looks identical to real platforms)
            ctx.fillStyle = groundColor;
            ctx.fillRect(sx, sy, fw, fh);

            // Grass/top highlight (matches real platform rendering)
            ctx.fillStyle = lightenColor(groundColor, 30);
            ctx.fillRect(sx, sy, fw, 4);

            // Subtle texture lines (matches real platform rendering)
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 1;
            for (let lx = 0; lx < fw; lx += 20) {
                ctx.beginPath();
                ctx.moveTo(sx + lx, sy + 4);
                ctx.lineTo(sx + lx, sy + fh);
                ctx.stroke();
            }
        }
    }

    function drawCoins(coins) {
        const time = performance.now() * 0.003;

        for (const coin of coins) {
            if (coin.collected) continue;

            const sx = coin.x - cameraX;
            const sy = coin.y - cameraY + Math.sin(time + coin.x) * 3;

            // Coin glow
            ctx.shadowColor = '#ffd60a';
            ctx.shadowBlur = 8;

            // Coin body
            ctx.fillStyle = '#ffd60a';
            ctx.beginPath();
            ctx.arc(sx, sy, 8, 0, Math.PI * 2);
            ctx.fill();

            // Coin shine
            ctx.fillStyle = '#fff8cc';
            ctx.beginPath();
            ctx.arc(sx - 2, sy - 2, 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.shadowBlur = 0;
        }
    }

    function drawCheckpoints(checkpoints) {
        for (const cp of checkpoints) {
            const sx = cp.x - cameraX;
            const sy = cp.y - cameraY;

            // Pole
            ctx.fillStyle = '#888';
            ctx.fillRect(sx, sy, cp.w, cp.h);

            // Flag on pole
            if (cp.activated) {
                ctx.fillStyle = '#06d6a0';
            } else {
                ctx.fillStyle = '#555';
            }
            ctx.beginPath();
            ctx.moveTo(sx + cp.w, sy);
            ctx.lineTo(sx + cp.w + 20, sy + 10);
            ctx.lineTo(sx + cp.w, sy + 20);
            ctx.closePath();
            ctx.fill();
        }
    }

    function drawFlag(flag) {
        if (!flag) return;

        const sx = flag.x - cameraX;
        const sy = flag.y - cameraY;
        const time = performance.now() * 0.003;

        // Flag glow
        if (!flag.completed) {
            ctx.shadowColor = '#06d6a0';
            ctx.shadowBlur = 15 + Math.sin(time) * 5;
        }

        // Pole
        ctx.fillStyle = '#ddd';
        ctx.fillRect(sx, sy, flag.w, flag.h);

        // Flag cloth
        if (flag.completed) {
            ctx.fillStyle = '#06d6a0';
        } else {
            ctx.fillStyle = '#ff4d6d';
        }

        // Waving flag
        ctx.beginPath();
        ctx.moveTo(sx + flag.w, sy);
        const waveX = Math.sin(time * 2) * 5;
        ctx.quadraticCurveTo(sx + flag.w + 20 + waveX, sy + 12, sx + flag.w + 35, sy + 8);
        ctx.lineTo(sx + flag.w + 30, sy + 25);
        ctx.quadraticCurveTo(sx + flag.w + 15 + waveX, sy + 18, sx + flag.w, sy + 30);
        ctx.closePath();
        ctx.fill();

        // Star on top of pole
        ctx.fillStyle = '#ffd60a';
        ctx.beginPath();
        ctx.arc(sx + flag.w / 2, sy - 5, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    }

    function drawSigns(signs) {
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';

        for (const sign of signs) {
            const sx = sign.x - cameraX;
            const sy = sign.y - cameraY;

            // Sign post
            ctx.fillStyle = '#654321';
            ctx.fillRect(sx + 30, sy + 10, 6, 50);

            // Sign board
            const text = sign.text || '';
            const lines = text.split('\n');
            
            // Measure actual text widths for accuracy
            const textWidths = lines.map(l => ctx.measureText(l).width);
            const maxTextWidth = Math.max(80, ...textWidths);
            const boardW = maxTextWidth + 40; // More generous padding
            const boardH = lines.length * 18 + 15; // Slightly taller for better spacing

            ctx.fillStyle = '#8B7355';
            ctx.fillRect(sx - boardW / 2 + 33, sy - boardH + 12, boardW, boardH);
            ctx.strokeStyle = '#654321';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx - boardW / 2 + 33, sy - boardH + 12, boardW, boardH);

            // Text
            ctx.fillStyle = sign.color || '#fff';
            lines.forEach((line, i) => {
                ctx.fillText(line, sx + 33, sy - boardH + 22 + i * 16 + 6);
            });
        }
    }

    function drawPlayer(state) {
        if (!state.alive) return;

        const sx = state.x - cameraX;
        const sy = state.y - cameraY;

        ctx.save();

        if (state.gravityDir === -1) {
            // Flip the player vertically in place
            ctx.translate(0, sy * 2 + state.h);
            ctx.scale(1, -1);
        }

        if (state.frozen) {
            // Frozen effect – blue tint, slight transparency
            ctx.globalAlpha = 0.6;
        }

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(sx + 2, sy + state.h - 2, state.w - 4, 4);

        // Body
        const bodyGrad = ctx.createLinearGradient(sx, sy, sx, sy + state.h);
        bodyGrad.addColorStop(0, '#e63946');
        bodyGrad.addColorStop(1, '#c1121f');
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(sx + 2, sy + 10, state.w - 4, state.h - 14);

        // Head
        ctx.fillStyle = '#ffb5a7';
        ctx.fillRect(sx + 4, sy, state.w - 8, 14);

        // Hat
        ctx.fillStyle = '#e63946';
        ctx.fillRect(sx + 2, sy - 2, state.w - 4, 6);
        // Hat brim
        if (state.facingRight) {
            ctx.fillRect(sx + state.w - 6, sy + 2, 8, 3);
        } else {
            ctx.fillRect(sx - 2, sy + 2, 8, 3);
        }

        // Eyes
        const eyeX = state.facingRight ? sx + state.w - 10 : sx + 4;
        ctx.fillStyle = '#1d1d1d';
        ctx.fillRect(eyeX, sy + 4, 3, 4);

        // Legs (animated)
        ctx.fillStyle = '#3d5a80';
        if (state.onGround && Math.abs(state.vx) > 0.5) {
            // Walking animation
            const legOffset = Math.sin(state.walkFrame * Math.PI / 2) * 3;
            ctx.fillRect(sx + 4, sy + state.h - 6, 8, 6 + legOffset);
            ctx.fillRect(sx + state.w - 12, sy + state.h - 6, 8, 6 - legOffset);
        } else {
            ctx.fillRect(sx + 4, sy + state.h - 6, 8, 6);
            ctx.fillRect(sx + state.w - 12, sy + state.h - 6, 8, 6);
        }

        // Shoes
        ctx.fillStyle = '#6b4226';
        ctx.fillRect(sx + 2, sy + state.h - 3, 10, 3);
        ctx.fillRect(sx + state.w - 12, sy + state.h - 3, 10, 3);

        ctx.restore();
    }

    /**
     * Draw the puzzle overlay.
     */
    function drawPuzzleOverlay(puzzle) {
        // Overlay background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvasW, canvasH);

        const cx = canvasW / 2;
        const cy = canvasH / 2;

        // Puzzle title
        ctx.fillStyle = '#fff';
        ctx.font = '20px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        let title = "PUZZLE TIME!";
        if (puzzle.type === 'minesweeper' && puzzle.bossMode) title = "FINAL BOSS";
        ctx.fillText(title, cx, cy - 200);

        switch (puzzle.type) {
            case 'maze': drawMaze(puzzle, cx, cy); break;
            case 'sudoku': drawSudoku(puzzle, cx, cy); break;
            case 'pattern': drawPattern(puzzle, cx, cy); break;
            case 'memory': drawMemory(puzzle, cx, cy); break;
            case 'minesweeper': 
                if (puzzle.bossMode) drawBoss(puzzle, cx, cy);
                else drawMinesweeper(puzzle, cx, cy); 
                break;
        }
    }

    function drawMaze(puzzle, cx, cy) {
        const size = 30;
        const offset = (5 * size) / 2;
        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 5; c++) {
                // Darker obstacles (#111) as requested
                ctx.fillStyle = puzzle.grid[r][c] === 1 ? '#0a0a0a' : '#444';
                if (r === puzzle.ty && c === puzzle.tx) ctx.fillStyle = '#ffd60a'; // Target
                ctx.fillRect(cx - offset + c * size, cy - offset + r * size, size - 2, size - 2);
                
                // Add a slight border to path tiles
                if (puzzle.grid[r][c] === 0) {
                    ctx.strokeStyle = '#555';
                    ctx.strokeRect(cx - offset + c * size, cy - offset + r * size, size - 2, size - 2);
                }
            }
        }
        // Player
        ctx.fillStyle = '#4cc9f0';
        ctx.fillRect(cx - offset + puzzle.px * size + 5, cy - offset + puzzle.py * size + 5, size - 12, size - 12);
        
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText("Reach the yellow square!", cx, cy + 120);
    }

    function drawSudoku(puzzle, cx, cy) {
        const isMobile = canvasW < 600;
        const size = isMobile ? 50 : 60;
        const offsetW = (3 * size) / 2;
        const offsetH = (2 * size) / 2;
        
        // Draw grid background
        ctx.fillStyle = '#222';
        ctx.fillRect(cx - offsetW - 10, cy - offsetH - 10, size * 3 + 20, size * 2 + 20);

        for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 3; c++) {
                const isFixed = puzzle.initial[r][c] !== 0;
                ctx.fillStyle = (r === puzzle.cursorY && c === puzzle.cursorX) ? '#888' : (isFixed ? '#444' : '#333');
                ctx.fillRect(cx - offsetW + c * size, cy - offsetH + r * size, size - 4, size - 4);
                
                if (puzzle.grid[r][c] !== 0) {
                    ctx.fillStyle = isFixed ? '#aaa' : '#fff';
                    ctx.font = '24px "Press Start 2P"';
                    ctx.fillText(puzzle.grid[r][c], cx - offsetW + c * size + size/2, cy - offsetH + r * size + size/2 + 10);
                }
            }
        }
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText("Fill 1-2-3 (Click to change)", cx, cy + 120);
    }

    function drawPattern(puzzle, cx, cy) {
        const size = 80;
        const spacing = 100;
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = puzzle.colors[i];
            
            // Base transparency
            ctx.globalAlpha = 0.3;
            
            // Showing sequence highlight
            if (puzzle.showing && puzzle.sequence[puzzle.showIndex] === i) ctx.globalAlpha = 1.0;
            
            // Click visual feedback
            if (!puzzle.showing && puzzle.lastClickedIndex === i && puzzle.lastClickedTimer > 0) {
                ctx.globalAlpha = 1.0;
                ctx.shadowColor = puzzle.colors[i];
                ctx.shadowBlur = 20;
            }

            ctx.fillRect(cx - 2 * spacing + i * spacing, cy - 40, size, size);
            
            // Cleanup shadow
            ctx.shadowBlur = 0;
            
            // Draw a subtle border
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.strokeRect(cx - 2 * spacing + i * spacing, cy - 40, size, size);
        }
        ctx.globalAlpha = 1.0;
        
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText(puzzle.showing ? "Watch the pattern..." : "Your turn! CLICK the colors", cx, cy + 100);
    }

    function drawMemory(puzzle, cx, cy) {
        const isMobile = canvasW < 600;
        const size = isMobile ? 40 : 60;
        const spacing = isMobile ? 50 : 80;
        for (let i = 0; i < 6; i++) {
            const card = puzzle.cards[i];
            ctx.fillStyle = (i === puzzle.cursor) ? '#555' : '#333';
            const bx = isMobile ? (cx - 3 * spacing + i * spacing + 25) : (cx - 3 * spacing + i * spacing + 40);
            ctx.fillRect(bx, cy - 30, size, size);
            
            if (card.flipped || card.matched) {
                ctx.fillStyle = '#fff';
                ctx.font = isMobile ? '14px "Press Start 2P"' : '20px "Press Start 2P"';
                ctx.fillText(card.symbol, bx + size/2, cy - 30 + size/2 + (isMobile ? 5 : 8));
            }
        }
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText("Find all pairs (Space to flip)", cx, cy + 100);
    }

    function drawMinesweeper(puzzle, cx, cy) {
        const size = 40;
        const offset = (4 * size) / 2;
        const colors = [null, '#4cc9f0', '#06d6a0', '#ff4d6d', '#f72585'];
        
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                const cell = puzzle.grid[r][c];
                ctx.fillStyle = '#333'; // Hidden block
                
                if (cell.revealed) {
                    ctx.fillStyle = cell.mine ? '#e63946' : '#222';
                }
                
                ctx.fillRect(cx - offset + c * size, cy - offset + r * size, size - 4, size - 4);
                
                // Show bomb count for safe revealed tiles
                if (cell.revealed && !cell.mine && cell.neighbors > 0) {
                    ctx.fillStyle = colors[cell.neighbors] || '#fff';
                    ctx.font = '16px "Press Start 2P"';
                    ctx.fillText(cell.neighbors, cx - offset + c * size + size/2, cy - offset + r * size + size/2 + 8);
                }
            }
        }
        ctx.fillStyle = '#fff';
        ctx.font = '10px "Press Start 2P"';
        ctx.fillText("Click to reveal! (Find 13 safe spots)", cx, cy + 120);
    }

    function drawBoss(puzzle, cx, cy) {
        // Boss position with movement offset
        const bossX = cx + (puzzle.bossX || 0);
        const bossY = cy + (puzzle.bossBaseY || 0) - 50;
        
        // Draw boss head (large troll head)
        ctx.fillStyle = puzzle.hurtTimer > 0 ? '#ff0000' : '#ffb5a7';
        ctx.fillRect(bossX - 100, bossY - 100, 200, 200);
        ctx.fillStyle = '#e63946';
        ctx.fillRect(bossX - 110, bossY - 110, 220, 40); // Hat

        // Eyes
        ctx.fillStyle = '#1d1d1d';
        ctx.fillRect(bossX - 60, bossY - 40, 30, 30);
        ctx.fillRect(bossX + 30, bossY - 40, 30, 30);

        // Mouth
        ctx.fillStyle = '#000';
        const mouthOpen = Math.sin(performance.now() * 0.01) * 20;
        ctx.fillRect(bossX - 50, bossY + 40, 100, 20 + mouthOpen);

        // Health Bar
        if (!puzzle.trollPhase) {
            const barW = 240;
            ctx.fillStyle = '#333';
            ctx.fillRect(bossX - barW / 2, bossY - 160, barW, 20);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(bossX - barW / 2 + 2, bossY - 158, (barW - 4) * (puzzle.hp / puzzle.maxHp), 16);
            ctx.fillStyle = '#fff';
            ctx.font = '10px "Press Start 2P"';
            ctx.fillText("BOSS HP", bossX, bossY - 170);
        }


        // Ground line
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const isMobile = canvasW < 600;
        const groundW = isMobile ? 1200 : 300;
        ctx.moveTo(cx - groundW, cy + 170);
        ctx.lineTo(cx + groundW, cy + 170);
        ctx.stroke();

        // Movable spikes
        if (puzzle.spikes) {
            puzzle.spikes.forEach(spike => {
                const spikeX = cx + spike.x;
                const spikeY = cy + 170;
                const count = Math.floor(40 / 12);
                
                ctx.fillStyle = '#c0c0c0';
                for (let i = 0; i < count; i++) {
                    ctx.beginPath();
                    const bx = spikeX - 20 + i * 12;
                    ctx.moveTo(bx, spikeY);
                    ctx.lineTo(bx + 6, spikeY - 20);
                    ctx.lineTo(bx + 12, spikeY);
                    ctx.closePath();
                    ctx.fill();
                }
            });
        }

        // Mini-player (movable)
        const px = cx + (puzzle.playerX || 0);
        const py = cy + 170 + puzzle.playerY; // playerY is negative when jumping
        ctx.fillStyle = '#e63946';
        ctx.fillRect(px - 14, py - 30, 28, 30); // Mini-body
        ctx.fillStyle = '#ffb5a7';
        ctx.fillRect(px - 10, py - 40, 20, 10); // Mini-head
        
        // Player hat
        ctx.fillStyle = '#e63946';
        ctx.fillRect(px - 12, py - 42, 24, 6);

        // Fireballs
        if (puzzle.fireballs) {
            puzzle.fireballs.forEach(f => {
                ctx.fillStyle = '#ff9f1c';
                ctx.beginPath();
                ctx.arc(f.x, f.y, 10, 0, Math.PI * 2);
                ctx.fill();
                // Core
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.arc(f.x, f.y, 4, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Instructions
        if (puzzle.bossPhase === 'attack') {
            ctx.fillStyle = '#fff';
            ctx.font = '12px "Press Start 2P"';
            ctx.textAlign = 'center';
            ctx.fillText("ARROW KEYS TO MOVE • SPACE TO JUMP", cx, cy + 220);
            ctx.fillText("PRESS 'R' WHILE JUMPING TO ATTACK!", cx, cy + 250);
        }


        // --- FAKE WIN OVERLAY ---
        if (puzzle.trollPhase) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillRect(0, 0, canvasW, canvasH);

            ctx.fillStyle = '#ffd60a';
            ctx.font = '40px "Press Start 2P"';
            ctx.textAlign = 'center';
            ctx.fillText("STAGE CLEAR!", cx, cy - 100);
            ctx.font = '20px "Press Start 2P"';
            ctx.fillText("YOU ARE THE CHAMPION!", cx, cy - 50);

            // Fake "Next Level" button
            ctx.fillStyle = '#06d6a0';
            ctx.fillRect(cx - 150, cy + 20, 300, 60);
            ctx.fillStyle = '#fff';
            ctx.font = '16px "Press Start 2P"';
            ctx.fillText("NEXT LEVEL", cx, cy + 58);

            // The real goal is tiny and hidden near the boss's hat position
            const bossX = cx + (puzzle.bossX || 0);
            const bossY = cy + (puzzle.bossBaseY || 0) - 50;
            ctx.fillStyle = '#ffb5a7';
            ctx.globalAlpha = 0.5;
            ctx.font = '8px Arial';
            ctx.fillText("win", bossX + 85, bossY - 85);
            ctx.globalAlpha = 1.0;
        }
    }


    /**
     * Lighten a hex color by an amount.
     * Guards against rgba() / named colors – returns the input unchanged.
     */
    function lightenColor(hex, amount) {
        if (!hex || !hex.startsWith('#') || hex.length < 7) return hex || '#888';
        let r = parseInt(hex.slice(1, 3), 16);
        let g = parseInt(hex.slice(3, 5), 16);
        let b = parseInt(hex.slice(5, 7), 16);
        r = Math.min(255, r + amount);
        g = Math.min(255, g + amount);
        b = Math.min(255, b + amount);
        return `rgb(${r},${g},${b})`;
    }

    function getCameraX() { return cameraX; }
    function getCameraY() { return cameraY; }

    return { init, resize, updateCamera, render, spawnParticles, triggerShake, getCameraX, getCameraY };
})();
