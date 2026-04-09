/**
 * input.js – Keyboard input handler
 * Tracks which keys are currently held and provides edge-detection (justPressed).
 */
const Input = (() => {
    // Current frame state
    const keys = {};
    // Previous frame state (for edge detection)
    const prevKeys = {};
    // Keys pressed this frame (one-shot)
    const justPressedKeys = {};

    // Mouse state
    let mouseX = 0, mouseY = 0;
    let mouseClicked = false;
    let mouseJustClicked = false;
    let prevMouseClicked = false;

    /**
     * Initialize input listeners on the window.
     */
    function init() {
        window.addEventListener('keydown', (e) => {
            // Prevent default for game keys to stop page scrolling
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            keys[e.key] = true;
        });

        window.addEventListener('keyup', (e) => {
            keys[e.key] = false;
        });

        const canvas = document.getElementById('game-canvas');
        window.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseX = e.clientX - rect.left;
            mouseY = e.clientY - rect.top;
        });

        window.addEventListener('mousedown', () => {
            mouseClicked = true;
        });

        window.addEventListener('mouseup', () => {
            mouseClicked = false;
        });

        // Lose focus = release all keys
        window.addEventListener('blur', () => {
            for (const k in keys) keys[k] = false;
        });
    }

    /**
     * Call at the START of each game update tick.
     * Computes justPressed for edge detection.
     */
    function update() {
        for (const k in keys) {
            justPressedKeys[k] = keys[k] && !prevKeys[k];
            prevKeys[k] = keys[k];
        }
        
        mouseJustClicked = mouseClicked && !prevMouseClicked;
        prevMouseClicked = mouseClicked;
    }

    /**
     * Is the key currently held?
     */
    function isDown(key) {
        return !!keys[key];
    }

    /**
     * Was the key pressed THIS frame only? (edge-triggered)
     */
    function justPressed(key) {
        return !!justPressedKeys[key];
    }

    /**
     * Is any key currently held?
     */
    function anyKeyDown() {
        return Object.values(keys).some(v => v);
    }

    /**
     * Was any key just pressed this frame?
     */
    function anyKeyJustPressed() {
        return Object.values(justPressedKeys).some(v => v);
    }

    function getMouse() {
        return { x: mouseX, y: mouseY, clicked: mouseClicked, justClicked: mouseJustClicked };
    }

    return { init, update, isDown, justPressed, anyKeyDown, anyKeyJustPressed, getMouse };
})();
