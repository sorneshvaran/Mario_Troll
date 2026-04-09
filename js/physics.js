/**
 * physics.js – Physics constants and helpers
 * Provides gravity, movement parameters, and velocity helpers.
 */
const Physics = (() => {
    // Tuning constants
    const GRAVITY = 0.55;
    const MAX_FALL_SPEED = 12;
    const PLAYER_SPEED = 3.5;
    const PLAYER_ACCEL = 0.4;
    const PLAYER_DECEL = 0.35;
    const JUMP_FORCE = -10.5;
    const JUMP_CUT_MULTIPLIER = 0.4; // When player releases jump early

    /**
     * Apply gravity to a velocity-y value.
     * @returns {number} New vy clamped to MAX_FALL_SPEED or -MAX_FALL_SPEED
     */
    function applyGravity(vy, dir = 1) {
        if (dir === 1) {
            return Math.min(vy + GRAVITY, MAX_FALL_SPEED);
        } else {
            return Math.max(vy - GRAVITY, -MAX_FALL_SPEED);
        }
    }

    /**
     * Accelerate vx toward a target speed.
     * @param {number} vx – Current horizontal velocity
     * @param {number} dir – -1, 0, or 1
     * @returns {number} New vx
     */
    function applyMovement(vx, dir) {
        if (dir !== 0) {
            // Accelerate
            vx += dir * PLAYER_ACCEL;
            // Clamp
            if (Math.abs(vx) > PLAYER_SPEED) {
                vx = dir * PLAYER_SPEED;
            }
        } else {
            // Decelerate
            if (vx > 0) {
                vx = Math.max(0, vx - PLAYER_DECEL);
            } else if (vx < 0) {
                vx = Math.min(0, vx + PLAYER_DECEL);
            }
        }
        return vx;
    }

    return {
        GRAVITY,
        MAX_FALL_SPEED,
        PLAYER_SPEED,
        JUMP_FORCE,
        JUMP_CUT_MULTIPLIER,
        applyGravity,
        applyMovement
    };
})();
