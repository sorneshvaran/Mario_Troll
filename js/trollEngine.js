/**
 * trollEngine.js – Core troll mechanics processor
 * Evaluates trap conditions and modifies game state accordingly.
 * All troll behaviors are deterministic and defined by level data.
 */
const TrollEngine = (() => {
    // Death messages per trap type for flavor
    const DEATH_MESSAGES = {
        jump_trigger_trap: [
            "Jumping was a bad idea.",
            "Maybe don't jump next time?",
            "The floor punished your ambition.",
            "Gravity is not your friend here."
        ],
        invisible_trap: [
            "You didn't see that coming.",
            "Invisible doesn't mean nonexistent.",
            "Trust nothing."
        ],
        hollow_pipe: [
            "That pipe was a lie.",
            "Looks solid. Isn't solid.",
            "Not all pipes are created equal."
        ],
        reverse_control: [
            "Left is right. Right is wrong.",
            "Your brain betrayed you.",
            "Controls? What controls?"
        ],
        moving_flag: [
            "The goal doesn't want you.",
            "So close, yet so far.",
            "Try again... and again..."
        ],
        spike: [
            "Pointy.",
            "That looked sharp.",
            "Spikes don't care about your feelings."
        ],
        fall: [
            "Don't look down.",
            "Gravity wins again.",
            "The void claimed you."
        ],
        default: [
            "Better luck next time.",
            "That's rough, buddy.",
            "Try again!"
        ]
    };

    // Deterministic "random" using death count as seed
    let messageIndex = 0;

    /**
     * Get a troll death message for a trap type.
     * Uses round-robin so it's deterministic.
     */
    function getDeathMessage(trapType) {
        const messages = DEATH_MESSAGES[trapType] || DEATH_MESSAGES.default;
        const msg = messages[messageIndex % messages.length];
        messageIndex++;
        return msg;
    }

    /**
     * Process jump-trigger traps.
     * These traps activate (kill player) only when the player presses jump
     * while overlapping the trap zone.
     * @param {Object} player
     * @param {Array} traps – Array of jump_trigger_trap objects from level
     * @param {boolean} jumpPressed – Was jump pressed this frame?
     * @returns {Object|null} { type, message } if death, null otherwise
     */
    function processJumpTraps(player, traps, jumpPressed) {
        if (!jumpPressed) return null;

        for (const trap of traps) {
            if (trap.activated) continue;
            if (Collision.aabb(player, trap)) {
                trap.activated = true;
                return {
                    type: 'jump_trigger_trap',
                    message: getDeathMessage('jump_trigger_trap')
                };
            }
        }
        return null;
    }

    /**
     * Process invisible traps.
     * These are always active but not visually obvious.
     * Kill on any contact.
     * @param {Object} player
     * @param {Array} traps
     * @returns {Object|null}
     */
    function processInvisibleTraps(player, traps) {
        for (const trap of traps) {
            if (Collision.aabb(player, trap)) {
                return {
                    type: 'invisible_trap',
                    message: getDeathMessage('invisible_trap')
                };
            }
        }
        return null;
    }

    /**
     * Process hollow pipes.
     * These look like solid pipes but the player falls through them.
     * Returns true if player is over a hollow pipe (don't resolve collision).
     * @param {Object} player
     * @param {Object} pipe
     * @returns {boolean} true if pipe is hollow and should not be solid
     */
    function isHollowPipe(pipe) {
        return pipe.hollow === true;
    }

    /**
     * Update player's reverse control state based on boundary triggers.
     * Starting point (left edge) sets reversed = true.
     * End point (right edge) sets reversed = false.
     * @param {Object} player – Player object from player.js (has controlsReversed property)
     * @param {Object} oldRect – Player's bounding box before movement
     * @param {Array} zones – Array of reverse_control_zone objects
     */
    function updateReverseControlState(player, oldRect, zones) {
        const newRect = player.getRect();

        for (const zone of zones) {
            const x1 = zone.x;
            const x2 = zone.x + zone.w;

            // Check if player's Y range overlaps the zone's Y range
            const yOverlaps = newRect.y < zone.y + zone.h && newRect.y + newRect.h > zone.y;
            if (!yOverlaps) continue;

            // Trigger Start (X1)
            // Triggered if the player's bounding box crossed or is touching the boundary X1
            const wasLeft = oldRect.x + oldRect.w < x1;
            const isRight = newRect.x + newRect.w >= x1;
            const wasRight = oldRect.x > x1;
            const isLeft = newRect.x <= x1;
            
            if ((wasLeft && isRight) || (wasRight && isLeft)) {
                player.setControlsReversed(true);
            }

            // Trigger End (X2)
            const wasLeftEnd = oldRect.x + oldRect.w < x2;
            const isRightEnd = newRect.x + newRect.w >= x2;
            const wasRightEnd = oldRect.x > x2;
            const isLeftEnd = newRect.x <= x2;

            if ((wasLeftEnd && isRightEnd) || (wasRightEnd && isLeftEnd)) {
                player.setControlsReversed(false);
            }
        }
    }


    /**
     * Check if player is in a gravity flip zone.
     * @param {Object} player
     * @param {Array} zones – Array of gravity_zone objects
     * @returns {boolean} true if inside
     */
    function isInGravityZone(player, zones) {
        for (const zone of zones) {
            if (Collision.aabb(player, zone)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Process moving flag logic.
     * When player touches the flag, it jumps backward.
     * @param {Object} player
     * @param {Object} flag – { x, y, w, h, moveCount, maxMoves, moveDistance, ... }
     * @returns {Object} { touched, completed, freezePlayer }
     */
    function processMovingFlag(player, flag) {
        if (!flag || flag.completed) return { touched: false, completed: false, freezePlayer: false };

        if (!flag.retreating) {
            // Proximity trigger: jump when player gets near
            const dist = flag.x - (player.x + player.w);
            if (dist < (flag.triggerDistance || 150)) {
                // Initiate retreat
                flag.retreating = true;
                flag.vx = -(flag.speed || 3.5); // Escaping speed left
                flag.vy = flag.jumpY || -14; // Big initial jump over player
                flag.escapeGrace = flag.escapeGraceTime || 60; // Cannot be caught for a set time
                
                return { touched: true, completed: false, freezePlayer: true };
            }
        } else {
            // Continuous moving animation
            flag.x += flag.vx;
            flag.y += flag.vy;
            
            // Simple flag gravity
            if (flag.y < (flag.groundY || 520) - flag.h || flag.vy < 0) {
                flag.vy += 0.45;
            }

            // Bouncing on the "ground" level
            const floor = (flag.groundY || 520) - flag.h;
            if (flag.y > floor) {
                flag.y = floor;
                if (flag.vx < 0) { // Still moving horizontally
                    flag.vy = -8.5;  // Hop again
                } else {
                    flag.vy = 0;     // Stopped
                }
            }

            // Stop when reaching start position
            if (flag.minX !== undefined && flag.x <= flag.minX) {
                flag.x = flag.minX;
                flag.vx = 0;
            }

            // Allow player to catch the flag after the grace period ends
            if (flag.escapeGrace > 0) {
                flag.escapeGrace--;
            } else if (!player.frozen && Collision.aabb(player, flag)) {
                flag.completed = true;
                return { touched: true, completed: true, freezePlayer: false };
            }
        }
        
        return { touched: false, completed: false, freezePlayer: false };
    }

    /**
     * Process spike traps (always lethal on contact).
     */
    function processSpikes(player, spikes) {
        for (const spike of spikes) {
            if (spike.safe) continue;
            if (Collision.aabb(player, spike)) {
                return {
                    type: 'spike',
                    message: getDeathMessage('spike')
                };
            }
        }
        return null;
    }

    /**
     * Updates spike positions for "Troll Spikes" that move when approached
     * @param {Object} player The player's current bounding box
     * @param {Array} spikes Array of spike objects for the level
     */
    function processMovingSpikes(player, spikes) {
        for (const spike of spikes) {
            if (spike.safe || !spike.triggerDistance) continue;

            const dx = Math.abs(player.x + player.w/2 - (spike.x + spike.w/2));
            const dy = Math.abs(player.y + player.h/2 - (spike.y + spike.h/2));

            // Trigger if within distance (usually horizontal trigger)
            if (dx < spike.triggerDistance && !spike.triggered) {
                spike.triggered = true;
                spike.startX = spike.x; // Record starting position to measure distance
                // Determine direction based on behavior
                if (spike.behavior === 'towards') {
                    spike.vx = (player.x < spike.x) ? -spike.speed : spike.speed;
                } else if (spike.behavior === 'away') {
                    spike.vx = (player.x < spike.x) ? spike.speed : -spike.speed;
                }
            }

            // Update position
            if (spike.triggered && spike.vx) {
                spike.x += spike.vx;
                
                // Stop after traveling maxDistance
                if (spike.maxDistance) {
                    const moved = Math.abs(spike.x - spike.startX);
                    if (moved >= spike.maxDistance) {
                        spike.x = spike.startX + (spike.vx > 0 ? spike.maxDistance : -spike.maxDistance);
                        spike.vx = 0; // Freeze forever
                    }
                }
            }
        }
    }

    /**
     * Check if player fell into the void or flew into space.
     * @param {Object} player
     * @param {number} voidY – Y coordinate below which player dies
     * @param {number} gravityDir 
     * @returns {Object|null}
     */
    function checkVoidDeath(player, voidY, gravityDir = 1) {
        if (gravityDir === 1 && player.y > voidY) {
            return {
                type: 'fall',
                message: getDeathMessage('fall')
            };
        } else if (gravityDir === -1 && player.y < -300) {
            // Sky death (flew too high in inverted gravity)
            return {
                type: 'fall',
                message: "You flew into the sun."
            };
        }
        return null;
    }

    /**
     * Reset message index (for determinism on game restart).
     */
    function reset() {
        messageIndex = 0;
    }

    return {
        processJumpTraps,
        processInvisibleTraps,
        isHollowPipe,
        updateReverseControlState,
        isInGravityZone,

        processMovingFlag,
        processSpikes,
        processMovingSpikes,
        checkVoidDeath,
        getDeathMessage,
        reset
    };
})();
