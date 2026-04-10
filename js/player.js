/**
 * player.js – Player state and update logic
 * Handles movement, jumping, collision with level geometry,
 * and interaction with troll mechanics.
 */
const Player = (() => {
    // Player dimensions
    const WIDTH = 28;
    const HEIGHT = 36;

    // Player state
    let x = 0, y = 0;
    let vx = 0, vy = 0;
    let onGround = false;
    let alive = true;
    let frozen = false;       // Freeze after flag touch
    let freezeTimer = 0;
    let facingRight = true;
    let jumpCutApplied = false; // Prevent jump cut from applying every frame
    let coyoteTimer = 0;      // Grace period for jumps After walking off ledge
    let gravityDir = 1;       // 1 = normal, -1 = inverted

    let walkFrame = 0;
    let walkTimer = 0;
    let controlsReversed = false;


    /**
     * Initialize player at a position.
     */
    function init(startX, startY) {
        x = startX;
        y = startY;
        vx = 0;
        vy = 0;
        onGround = false;
        alive = true;
        frozen = false;
        freezeTimer = 0;
        facingRight = true;
        jumpCutApplied = false;
        coyoteTimer = 0;
        gravityDir = 1;
        walkFrame = 0;
        walkTimer = 0;
        controlsReversed = false;
    }


    /**
     * Kill the player.
     */
    function die() {
        alive = false;
    }

    /**
     * Respawn player at position.
     */
    function respawn(pos) {
        x = pos.x;
        y = pos.y;
        vx = 0;
        vy = 0;
        onGround = false;
        alive = true;
        frozen = false;
        freezeTimer = 0;
        jumpCutApplied = false;
        coyoteTimer = 0;
        gravityDir = 1;
        controlsReversed = false;
    }


    /**
     * Main update tick.
     * @param {Object} level – current level data
     * @returns {Object|null} death info { type, message } or null
     */
    function update(level) {
        if (!alive) return null;

        // --- INPUT ---
        let inputDir = 0;
        let jumpPressed = false;

        if (!frozen) {
            if (Input.isDown('ArrowLeft')) inputDir -= 1;
            if (Input.isDown('ArrowRight')) inputDir += 1;

            if (controlsReversed) inputDir *= -1;


            // Track facing direction
            if (inputDir > 0) facingRight = true;
            else if (inputDir < 0) facingRight = false;

            // Was jump pressed this frame?
            jumpPressed = Input.justPressed(' ') || Input.justPressed('ArrowUp');
        } else {
            // Handle unfreezing logic
            if (level.flag && level.flag.freezeUntilPast) {
                // Unfreeze when flag has moved past player (flag right edge < player left edge)
                if (level.flag.retreating && (level.flag.x + level.flag.w) < x) {
                    frozen = false;
                }
            } else if (freezeTimer > 0) {
                freezeTimer--;
                if (freezeTimer <= 0) {
                    frozen = false;
                }
            }
        }

        const inGravityZone = TrollEngine.isInGravityZone(getRect(), level.gravityZones || []);
        if (!inGravityZone) {
            gravityDir = 1;
        }

        // --- TROLL CHECKS (pre-movement) ---
        // Jump-trigger traps
        const jumpDeath = TrollEngine.processJumpTraps(getRect(), level.jumpTraps || [], jumpPressed);
        if (jumpDeath) { die(); return jumpDeath; }

        if (onGround) {
            coyoteTimer = 8; // 8 frames of forgiving jump buffer
        } else if (coyoteTimer > 0) {
            coyoteTimer--;
        }

        // --- MOVEMENT ---
        vx = Physics.applyMovement(vx, inputDir);
        vy = Physics.applyGravity(vy, gravityDir);

        if (jumpPressed) {
            if (inGravityZone) {
                // Toggable gravity mid-air flappy mechanic
                gravityDir *= -1;
                vy = 0; // Reset momentum for instant reaction
                onGround = false;
                coyoteTimer = 0;
                jumpCutApplied = false;
                AudioSys.jump();
            } else if (coyoteTimer > 0) {
                // Regular jumping
                vy = Physics.JUMP_FORCE * gravityDir;
                onGround = false;
                coyoteTimer = 0;
                jumpCutApplied = false;
                AudioSys.jump();
            }
        }

        // Jump cut (release jump early for shorter jumps) – apply only once
        if (!Input.isDown(' ') && !Input.isDown('ArrowUp') && !jumpCutApplied) {
            // Check based on gravity direction
            if ((gravityDir === 1 && vy < 0) || (gravityDir === -1 && vy > 0)) {
                vy *= Physics.JUMP_CUT_MULTIPLIER;
                jumpCutApplied = true;
            }
        }

        // Store previous position for trigger checks
        const oldRect = getRect();

        // Apply velocity
        x += vx;
        y += vy;


        // Walk animation
        if (Math.abs(vx) > 0.5 && onGround) {
            walkTimer++;
            if (walkTimer > 8) {
                walkTimer = 0;
                walkFrame = (walkFrame + 1) % 4;
            }
        } else {
            walkFrame = 0;
            walkTimer = 0;
        }

        // --- COLLISION WITH PLATFORMS ---
        onGround = false;

        // Use a mutable rect for collision resolution
        const pRect = { x, y, w: WIDTH, h: HEIGHT, vx, vy };

        // Solid platforms
        for (const plat of level.platforms) {
            const side = Collision.resolvePlayerPlatform(pRect, plat);
            if (gravityDir === 1 && side === 'top') onGround = true;
            if (gravityDir === -1 && side === 'bottom') onGround = true;
        }

        // Pipes (only solid ones)
        for (const pipe of (level.pipes || [])) {
            if (TrollEngine.isHollowPipe(pipe)) {
                // Player falls through – hollow pipe!
                continue;
            }
            const side = Collision.resolvePlayerPlatform(pRect, pipe);
            if (gravityDir === 1 && side === 'top') onGround = true;
            if (gravityDir === -1 && side === 'bottom') onGround = true;
        }

        // Write back resolved position
        x = pRect.x;
        y = pRect.y;
        vx = pRect.vx;
        vy = pRect.vy;

        // --- TRIGGER CHECKS ---
        TrollEngine.updateReverseControlState(Player, oldRect, level.reverseZones || []);


        // --- TROLL CHECKS (post-movement) ---
        // Invisible traps
        const invisDeath = TrollEngine.processInvisibleTraps(getRect(), level.invisibleTraps || []);
        if (invisDeath) { die(); return invisDeath; }

        // Spikes
        TrollEngine.processMovingSpikes(getRect(), level.spikes || []);
        const spikeDeath = TrollEngine.processSpikes(getRect(), level.spikes || []);
        if (spikeDeath) { die(); return spikeDeath; }

        // Void death (fell off map or flew into sky)
        const voidDeath = TrollEngine.checkVoidDeath(getRect(), level.voidY, gravityDir);
        if (voidDeath) { die(); return voidDeath; }

        // --- COINS ---
        for (let i = 0; i < level.coins.length; i++) {
            const coin = level.coins[i];
            if (!coin.collected) {
                const coinRect = { x: coin.x - 10, y: coin.y - 10, w: 20, h: 20 };
                if (Collision.aabb(getRect(), coinRect)) {
                    LevelManager.collectCoin(i);
                }
            }
        }

        // --- CHECKPOINTS ---
        for (let i = 0; i < level.checkpoints.length; i++) {
            const cp = level.checkpoints[i];
            if (!cp.activated) {
                if (Collision.aabb(getRect(), cp)) {
                    LevelManager.activateCheckpoint(i);
                }
            }
        }

        // --- FLAG ---
        if (level.flag && !level.flag.completed) {
            if (level.flag.moving) {
                // Moving flag logic
                const pRect = getRect();
                pRect.frozen = frozen;
                const result = TrollEngine.processMovingFlag(pRect, level.flag);
                if (result.freezePlayer) {
                    frozen = true;
                    freezeTimer = level.flag.freezeTimer || 30;
                }
                if (result.completed) {
                    return { type: 'level_complete' };
                }
            } else {
                // Normal flag – just touch to win
                if (Collision.aabb(getRect(), level.flag)) {
                    level.flag.completed = true;
                    return { type: 'level_complete' };
                }
            }
        }

        return null;
    }

    /**
     * Get player bounding box (uses current position + cached dimensions).
     */
    function getRect() {
        return { x, y, w: WIDTH, h: HEIGHT, vx, vy };
    }

    function getState() {
        return { x, y, vx, vy, w: WIDTH, h: HEIGHT, onGround, alive, facingRight, walkFrame, frozen, gravityDir, controlsReversed };
    }


    function setControlsReversed(val) {
        controlsReversed = val;
    }

    return { init, update, die, respawn, getRect, getState, setControlsReversed, WIDTH, HEIGHT };
})();

