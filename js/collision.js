/**
 * collision.js – AABB Collision detection
 * Handles rectangle-vs-rectangle collision checks and resolution.
 */
const Collision = (() => {
    /**
     * Check if two axis-aligned bounding boxes overlap.
     * @param {Object} a – {x, y, w, h}
     * @param {Object} b – {x, y, w, h}
     * @returns {boolean}
     */
    function aabb(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    /**
     * Check overlap and return penetration info.
     * @returns {Object|null} { overlapX, overlapY, fromLeft, fromTop } or null
     */
    function aabbPenetration(a, b) {
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);

        if (overlapX <= 0 || overlapY <= 0) return null;

        const fromLeft = (a.x + a.w / 2) < (b.x + b.w / 2);
        const fromTop = (a.y + a.h / 2) < (b.y + b.h / 2);

        return { overlapX, overlapY, fromLeft, fromTop };
    }

    /**
     * Resolve player collision with a solid platform.
     * Modifies player position and velocity in-place.
     * @param {Object} player – modified in place
     * @param {Object} platform – static
     * @returns {string|null} 'top'|'bottom'|'left'|'right' side player hit
     */
    function resolvePlayerPlatform(player, platform) {
        const pen = aabbPenetration(player, platform);
        if (!pen) return null;

        if (pen.overlapY < pen.overlapX) {
            // Vertical resolution
            if (pen.fromTop) {
                // Landing on top
                player.y = platform.y - player.h;
                player.vy = 0;
                return 'top';
            } else {
                // Hitting bottom
                player.y = platform.y + platform.h;
                player.vy = 0;
                return 'bottom';
            }
        } else {
            // Horizontal resolution
            if (pen.fromLeft) {
                player.x = platform.x - player.w;
                player.vx = 0;
                return 'left';
            } else {
                player.x = platform.x + platform.w;
                player.vx = 0;
                return 'right';
            }
        }
    }

    /**
     * Check if player is standing on a platform (within tolerance).
     */
    function isOnTop(player, platform, tolerance = 2) {
        return (
            Math.abs((player.y + player.h) - platform.y) < tolerance &&
            player.x + player.w > platform.x &&
            player.x < platform.x + platform.w
        );
    }

    return { aabb, aabbPenetration, resolvePlayerPlatform, isOnTop };
})();
