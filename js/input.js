/**
 * input.js – Keyboard input handler
 * Tracks which keys are currently held and provides edge-detection (justPressed).
 * Also handles mobile touch controls.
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
    let lastTouchTime = 0;

    // Touch control state
    let touchLeft = false;
    let touchRight = false;
    let touchJump = false;
    let touchUp = false;
    let touchDown = false;
    let touchAttack = false;
    let prevTouchLeft = false;
    let prevTouchRight = false;
    let prevTouchJump = false;
    let prevTouchUp = false;
    let prevTouchDown = false;
    let prevTouchAttack = false;
    let touchLeftJustPressed = false;
    let touchRightJustPressed = false;
    let touchJumpJustPressed = false;
    let touchUpJustPressed = false;
    let touchDownJustPressed = false;
    let touchAttackJustPressed = false;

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

        window.addEventListener('mousedown', (e) => {
            if (Date.now() - lastTouchTime < 500) return;
            mouseClicked = true;
        });

        window.addEventListener('mouseup', () => {
            mouseClicked = false;
        });

        // Touch support for screen-wide clicks
        window.addEventListener('touchstart', (e) => {
            lastTouchTime = Date.now();
            const touch = e.touches[0];
            const rect = canvas.getBoundingClientRect();
            mouseX = touch.clientX - rect.left;
            mouseY = touch.clientY - rect.top;

            // Only count as global click if not on a button (buttons handle themselves)
            if (!e.target.closest('.touch-btn')) {
                mouseClicked = true;
            }
        }, { passive: false });

        window.addEventListener('touchend', () => {
            mouseClicked = false;
        }, { passive: true });

        // Lose focus = release all keys
        window.addEventListener('blur', () => {
            for (const k in keys) keys[k] = false;
            touchLeft = false;
            touchRight = false;
            touchJump = false;
            touchUp = false;
            touchDown = false;
            touchAttack = false;
        });

        // Setup mobile touch controls
        setupTouchControls();
    }

    /**
     * Setup touch control buttons with touchstart/touchend listeners.
     */
    function setupTouchControls() {
        const btnLeft = document.getElementById('btn-left');
        const btnRight = document.getElementById('btn-right');
        const btnJump = document.getElementById('btn-jump');
        const btnUp = document.getElementById('btn-up');
        const btnDown = document.getElementById('btn-down');
        const btnAttack = document.getElementById('btn-attack');

        if (!btnLeft || !btnRight || !btnJump) return;

        // Detect touch device and show controls
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            document.body.classList.add('touch-device');
        }

        // Helper: bind touch events to a button
        function bindTouchBtn(btn, onDown, onUp) {
            // Prevent default to avoid scrolling/zooming on touch
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                onDown();
                btn.classList.add('active');
            }, { passive: false });

            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                onUp();
                btn.classList.remove('active');
            }, { passive: false });

            btn.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                onUp();
                btn.classList.remove('active');
            }, { passive: false });

            // Also support mouse for testing on desktop
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                onDown();
                btn.classList.add('active');
            });

            btn.addEventListener('mouseup', (e) => {
                e.preventDefault();
                onUp();
                btn.classList.remove('active');
            });

            btn.addEventListener('mouseleave', () => {
                onUp();
                btn.classList.remove('active');
            });
        }

        bindTouchBtn(btnLeft,
            () => { touchLeft = true; },
            () => { touchLeft = false; }
        );

        bindTouchBtn(btnRight,
            () => { touchRight = true; },
            () => { touchRight = false; }
        );

        bindTouchBtn(btnJump,
            () => { touchJump = true; },
            () => { touchJump = false; }
        );

        if (btnUp) bindTouchBtn(btnUp, () => { touchUp = true; }, () => { touchUp = false; });
        if (btnDown) bindTouchBtn(btnDown, () => { touchDown = true; }, () => { touchDown = false; });
        if (btnAttack) bindTouchBtn(btnAttack, () => { touchAttack = true; }, () => { touchAttack = false; });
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

        // Touch edge detection
        touchLeftJustPressed = touchLeft && !prevTouchLeft;
        touchRightJustPressed = touchRight && !prevTouchRight;
        touchJumpJustPressed = touchJump && !prevTouchJump;
        touchUpJustPressed = touchUp && !prevTouchUp;
        touchDownJustPressed = touchDown && !prevTouchDown;
        touchAttackJustPressed = touchAttack && !prevTouchAttack;

        prevTouchLeft = touchLeft;
        prevTouchRight = touchRight;
        prevTouchJump = touchJump;
        prevTouchUp = touchUp;
        prevTouchDown = touchDown;
        prevTouchAttack = touchAttack;
    }

    /**
     * Is the key currently held?
     */
    function isDown(key) {
        if (key === 'ArrowLeft' && touchLeft) return true;
        if (key === 'ArrowRight' && touchRight) return true;
        if (key === 'ArrowUp' && (touchJump || touchUp)) return true;
        if (key === 'ArrowDown' && touchDown) return true;
        if (key === ' ' && touchJump) return true;
        if (key === 'r' && touchAttack) return true;
        return !!keys[key];
    }

    /**
     * Was the key pressed THIS frame only? (edge-triggered)
     */
    function justPressed(key) {
        if (key === 'ArrowLeft' && touchLeftJustPressed) return true;
        if (key === 'ArrowRight' && touchRightJustPressed) return true;
        if (key === 'ArrowUp' && (touchJumpJustPressed || touchUpJustPressed)) return true;
        if (key === 'ArrowDown' && touchDownJustPressed) return true;
        if (key === ' ' && touchJumpJustPressed) return true;
        if (key === 'r' && touchAttackJustPressed) return true;
        return !!justPressedKeys[key];
    }

    /**
     * Is any key currently held?
     */
    function anyKeyDown() {
        return Object.values(keys).some(v => v) || 
               touchLeft || touchRight || touchJump || touchUp || touchDown || touchAttack ||
               mouseClicked;
    }

    /**
     * Was any key just pressed this frame?
     */
    function anyKeyJustPressed() {
        return Object.values(justPressedKeys).some(v => v) ||
               touchLeftJustPressed || touchRightJustPressed || touchJumpJustPressed ||
               touchUpJustPressed || touchDownJustPressed || touchAttackJustPressed ||
               mouseJustClicked;
    }

    function getMouse() {
        return { x: mouseX, y: mouseY, clicked: mouseClicked, justClicked: mouseJustClicked };
    }

    return { init, update, isDown, justPressed, anyKeyDown, anyKeyJustPressed, getMouse };
})();
