/**
 * game.js – Main game controller
 * Manages game states (title, playing, dead, level complete, game complete),
 * the main game loop, and UI interactions.
 */
const Game = (() => {
    // Game states
    const STATE = {
        TITLE: 'title',
        LEVEL_SELECT: 'level_select',
        PLAYING: 'playing',
        DEAD: 'dead',
        PUZZLE: 'puzzle',
        LEVEL_COMPLETE: 'level_complete',
        GAME_COMPLETE: 'game_complete'
    };

    let currentState = STATE.TITLE;
    let currentLevel = null;
    let totalDeaths = 0;
    let totalCoins = 0;
    let maxUnlockedLevel = parseInt(localStorage.getItem('marioTrollMaxLevel') || '0', 10);

    // UI Elements
    let titleScreen, levelSelectScreen, gameScreen;
    let deathOverlay, levelCompleteOverlay, gameCompleteOverlay;
    let hudLevel, hudLevelName, hudCoins, hudDeaths;
    let deathMessage;
    let completeStats, finalStats;
    let levelGrid;
    let mobileControls = {};

    /**
     * Initialize the entire game.
     */
    function init() {
        // Cache DOM elements
        titleScreen = document.getElementById('title-screen');
        levelSelectScreen = document.getElementById('level-select-screen');
        gameScreen = document.getElementById('game-screen');
        deathOverlay = document.getElementById('death-overlay');
        levelCompleteOverlay = document.getElementById('level-complete-overlay');
        gameCompleteOverlay = document.getElementById('game-complete-overlay');
        hudLevel = document.getElementById('hud-level');
        hudLevelName = document.getElementById('hud-level-name');
        hudCoins = document.getElementById('hud-coins');
        hudDeaths = document.getElementById('hud-deaths');
        deathMessage = document.getElementById('death-message');
        completeStats = document.getElementById('complete-stats');
        finalStats = document.getElementById('final-stats');
        levelGrid = document.getElementById('level-grid');

        // Cache mobile control buttons
        mobileControls = {
            left: document.getElementById('btn-left'),
            right: document.getElementById('btn-right'),
            jump: document.getElementById('btn-jump'),
            up: document.getElementById('btn-up'),
            down: document.getElementById('btn-down'),
            attack: document.getElementById('btn-attack')
        };

        // Initialize subsystems
        Input.init();
        Renderer.init();

        // Build level select grid
        buildLevelSelect();

        // Button handlers
        document.getElementById('start-btn').addEventListener('click', () => {
            AudioSys.init();
            startLevel(Math.min(maxUnlockedLevel, LevelData.getLevelCount() - 1));
        });
        document.getElementById('level-select-btn').addEventListener('click', () => {
            AudioSys.init();
            showLevelSelect();
        });
        document.getElementById('back-to-title').addEventListener('click', showTitle);
        document.getElementById('hud-back-btn').addEventListener('click', showTitle);
        document.getElementById('next-level-btn').addEventListener('click', () => {
            if (LevelManager.hasNextLevel()) {
                startLevel(LevelManager.nextLevelIndex());
            }
        });
        document.getElementById('restart-btn').addEventListener('click', () => {
            totalDeaths = 0;
            totalCoins = 0;
            startLevel(0);
        });

        // Start game loop
        requestAnimationFrame(gameLoop);

        // Start title screen trolls
        TitleTroll.init();
    }


    /**
     * Build the level select grid UI.
     */
    function buildLevelSelect() {
        const levelNames = [
            "Jump is Not Safe",
            "Ground Betrays You",
            "You Can't Trust Yourself",
            "The Goal is a Lie",
            "Everything Hates You"
        ];

        levelGrid.innerHTML = '';
        for (let i = 0; i < LevelData.getLevelCount(); i++) {
            const card = document.createElement('div');
            card.className = 'level-card';
            if (i > maxUnlockedLevel) {
                card.classList.add('locked');
            }
            card.id = `level-card-${i}`;
            card.innerHTML = `
                <span class="level-num">${i + 1}</span>
                <span class="level-name">${i > maxUnlockedLevel ? 'LOCKED' : levelNames[i]}</span>
            `;
            if (i <= maxUnlockedLevel) {
                card.addEventListener('click', () => {
                    AudioSys.init();
                    startLevel(i);
                });
            }
            levelGrid.appendChild(card);
        }
    }

    // ===== Screen management =====

    function showScreen(screen) {
        [titleScreen, levelSelectScreen, gameScreen].forEach(s => s.classList.remove('active'));
        screen.classList.add('active');
    }

    function showTitle() {
        currentState = STATE.TITLE;
        showScreen(titleScreen);
        TitleTroll.resetFlee();
        PuzzleSys.reset();
    }



    function showLevelSelect() {
        currentState = STATE.LEVEL_SELECT;
        showScreen(levelSelectScreen);
    }

    function getState() {
        return currentState;
    }

    function hideAllOverlays() {
        deathOverlay.classList.add('hidden');
        levelCompleteOverlay.classList.add('hidden');
        gameCompleteOverlay.classList.add('hidden');
        document.getElementById('taunt-container').classList.remove('active');
        document.getElementById('taunt-text-block').classList.add('hidden');
    }

    // ===== Game flow =====

    function startLevel(index) {
        currentState = STATE.PLAYING;
        showScreen(gameScreen);
        hideAllOverlays();
        PuzzleSys.reset();

        // Load level
        currentLevel = LevelManager.loadLevel(index);
        LevelManager.resetDeaths();

        // Initialize player
        Player.init(currentLevel.playerStart.x, currentLevel.playerStart.y);

        // Update HUD
        updateHUD();
    }

    function updateHUD() {
        hudLevel.textContent = LevelManager.getLevelIndex() + 1;
        hudLevelName.textContent = currentLevel.name;
        hudCoins.textContent = LevelManager.getCollectedCoins();
        hudDeaths.textContent = LevelManager.getDeaths();
    }

    // ===== Main game loop =====

    function gameLoop(timestamp) {
        // Always process input edge detection
        Input.update();

        switch (currentState) {
            case STATE.PLAYING:
                updatePlaying();
                break;
            case STATE.PUZZLE:
                updatePuzzle();
                break;
            case STATE.DEAD:
                updateDead();
                break;
            case STATE.LEVEL_COMPLETE:
            case STATE.GAME_COMPLETE:
                // Just render, waiting for button click
                if (currentLevel) {
                    const ps = Player.getState();
                    Renderer.updateCamera(ps.x, ps.y);
                    Renderer.render(currentLevel, ps);
                }
                break;
        }

        // Contextual mobile controls
        refreshMobileControls();

        requestAnimationFrame(gameLoop);
    }

    function updatePlaying() {
        if (!currentLevel) return;

        // Update flag freeze timer
        if (currentLevel.flag && currentLevel.flag.freezeTimer > 0) {
            currentLevel.flag.freezeTimer--;
        }

        // Update player (returns death info or level_complete)
        const result = Player.update(currentLevel);

        if (result) {
            if (result.type === 'level_complete') {
                currentState = STATE.PUZZLE;
                PuzzleSys.init(LevelManager.getLevelIndex(), onLevelComplete);
            } else {
                // Player died
                onPlayerDeath(result);
            }
        }

        // Update camera
        const ps = Player.getState();
        Renderer.updateCamera(ps.x, ps.y);

        // Render
        Renderer.render(currentLevel, ps);

        // Update HUD
        updateHUD();
    }

    function updatePuzzle() {
        PuzzleSys.update();
        
        // Render background world + puzzle overlay
        if (currentLevel) {
            const ps = Player.getState();
            Renderer.render(currentLevel, ps);
        }
    }

    function onPlayerDeath(deathInfo) {
        currentState = STATE.DEAD;
        LevelManager.onDeath();
        totalDeaths++;

        AudioSys.death();
        setTimeout(() => AudioSys.laugh(), 400);

        // Add satisfying screen shake
        Renderer.triggerShake(15);

        // Reset text explicitly
        document.getElementById('taunt-text-block').classList.add('hidden');

        // Show taunt
        document.getElementById('taunt-container').classList.add('active');

        // Show death overlay shortly after
        deathMessage.textContent = deathInfo.message || "Try again...";
        setTimeout(() => {
            if (currentState === STATE.DEAD) {
                deathOverlay.classList.remove('hidden');
                document.getElementById('taunt-text-block').classList.remove('hidden');
            }
        }, 800);

        // Spawn death particles
        const ps = Player.getState();
        Renderer.spawnParticles(ps.x, ps.y, '#e63946', 15);

        updateHUD();
    }

    function updateDead() {
        // Wait for any key to respawn
        if (Input.anyKeyJustPressed()) {
            hideAllOverlays();
            currentState = STATE.PLAYING;

            const respawnPos = LevelManager.getRespawnPosition();
            Player.respawn(respawnPos);
        }

        // Keep rendering while dead (camera stays, particles play)
        if (currentLevel) {
            const ps = Player.getState();
            Renderer.render(currentLevel, ps);
        }
    }

    function onLevelComplete() {
        totalCoins += LevelManager.getCollectedCoins();
        AudioSys.victory();

        if (LevelManager.hasNextLevel()) {
            currentState = STATE.LEVEL_COMPLETE;

            const nextLevel = LevelManager.nextLevelIndex();
            // Unlock next level
            if (nextLevel > maxUnlockedLevel) {
                maxUnlockedLevel = nextLevel;
                localStorage.setItem('marioTrollMaxLevel', maxUnlockedLevel.toString());
                buildLevelSelect(); // refresh UI
            }

            const time = LevelManager.getElapsedTime();
            const coins = LevelManager.getCollectedCoins();
            const total = LevelManager.getTotalCoins();
            const deaths = LevelManager.getDeaths();

            completeStats.innerHTML = `
                Time: ${time}s<br>
                Coins: ${coins}/${total}<br>
                Deaths: ${deaths}
            `;

            // Celebrate particles
            const ps = Player.getState();
            Renderer.spawnParticles(ps.x, ps.y, '#06d6a0', 20);
            Renderer.spawnParticles(ps.x + 10, ps.y - 10, '#ffd60a', 15);

            levelCompleteOverlay.classList.remove('hidden');
        } else {
            // Game complete!
            currentState = STATE.GAME_COMPLETE;

            finalStats.innerHTML = `
                Total Deaths: ${totalDeaths + LevelManager.getDeaths()}<br>
                Total Coins: ${totalCoins + LevelManager.getCollectedCoins()}
            `;

            // Big celebration
            const ps = Player.getState();
            Renderer.spawnParticles(ps.x, ps.y, '#06d6a0', 30);
            Renderer.spawnParticles(ps.x - 20, ps.y - 20, '#ffd60a', 25);
            Renderer.spawnParticles(ps.x + 20, ps.y - 10, '#4cc9f0', 20);

            gameCompleteOverlay.classList.remove('hidden');
        }
    }

    /**
     * Update visibility of touch controls based on game state.
     */
    function refreshMobileControls() {
        if (!mobileControls.left) return;

        const setVisible = (btn, visible) => {
            if (visible) btn.classList.remove('control-hidden');
            else btn.classList.add('control-hidden');
        };

        // Defaults
        let showLR = false, showJump = false, showUD = false, showAttack = false;

        if (currentState === STATE.PLAYING || currentState === STATE.DEAD) {
            showLR = true;
            showJump = true;
        } else if (currentState === STATE.PUZZLE) {
            const p = PuzzleSys.getState();
            if (p.type === 'minesweeper' && p.bossMode) {
                showLR = true;
                showJump = true;
                showAttack = true;
            } else if (p.type === 'maze') {
                showLR = true;
                showUD = true;
            } else if (p.type === 'sudoku') {
                showLR = false;
                showUD = false;
            }
        } else if (currentState === STATE.LEVEL_COMPLETE || currentState === STATE.GAME_COMPLETE) {
            // Hide all controls on victory screens
        }

        setVisible(mobileControls.left, showLR);
        setVisible(mobileControls.right, showLR);
        setVisible(mobileControls.jump, showJump);
        setVisible(mobileControls.up, showUD);
        setVisible(mobileControls.down, showUD);
        setVisible(mobileControls.attack, showAttack);
    }

    // Start the game when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return { init, getState };
})();


/**
 * TitleTroll – Handles troll animations on the title screen.
 */
const TitleTroll = (() => {
    const MAX_FLEES = 5; // To allow 4 bounces (stays on 5th)
    let titleText;
    let startBtn = null;

    function init() {
        titleText = document.querySelector('.game-title');

        const startBtnEl = document.getElementById('start-btn');
        if (!startBtnEl) return;

        startBtn = {
            el: startBtnEl,
            count: 0,
            original: "START GAME",
            canFlee: true,
            hoverLaughPlayed: false
        };

        window.addEventListener('mousemove', (e) => {
            if (Game.getState() !== 'title' || !startBtn) return;

            const rect = startBtn.el.getBoundingClientRect();
            const btnCenterX = rect.left + rect.width / 2;
            const btnCenterY = rect.top + rect.height / 2;

            const dist = Math.hypot(e.clientX - btnCenterX, e.clientY - btnCenterY);

            // Play laugh on hover (every time mouse enters hover radius)
            if (dist < 100) {
                // Initialize audio on first hover
                AudioSys.init();

                // Play laugh every time we hover (after mouse was far away)
                if (startBtn.canFlee && !startBtn.hoverLaughPlayed) {
                    AudioSys.laugh();
                    startBtn.hoverLaughPlayed = true;
                }

                // Make button flee (up to MAX_FLEES times)
                if (startBtn.count < MAX_FLEES && startBtn.canFlee) {
                    flee(startBtn);
                    startBtn.canFlee = false;
                }
            } else if (dist > 150) {
                // Reset ability to flee and allow laugh to play again
                startBtn.canFlee = true;
                startBtn.hoverLaughPlayed = false;
            }
        });

        // Random Glitch
        setInterval(() => {
            if (Game.getState() === 'title' && Math.random() > 0.8) {
                titleText.classList.add('glitching');
                const originalText = titleText.innerHTML;
                if (Math.random() > 0.5) titleText.innerHTML = "YOU WILL FAIL";
                
                setTimeout(() => {
                    titleText.classList.remove('glitching');
                    titleText.innerHTML = originalText;
                }, 150 + Math.random() * 200);
            }
        }, 2000);
    }

    function flee(btn) {
        btn.count++;

        // At 3rd attempt, change words to "Fine, ..."
        if (btn.count >= 3) {
            btn.el.innerText = `Fine, ${btn.original}`;
        }

        // On 5th attempt, it stays
        if (btn.count >= MAX_FLEES) {
            btn.el.style.transform = 'translate(0, 0)';
            return;
        }

        // Get viewport dimensions
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        // Get button dimensions
        const btnRect = btn.el.getBoundingClientRect();
        const btnW = btnRect.width;
        const btnH = btnRect.height;

        // Calculate max allowed offsets so button stays fully on screen
        // transform is relative to original position, so we need to clamp
        const maxOffsetX = (vw - btnW) / 2 - 20; // 20px padding
        const maxOffsetY = (vh - btnH) / 2 - 20;

        // Generate offset within safe bounds
        let offsetX = (Math.random() - 0.5) * 2 * maxOffsetX;
        let offsetY = (Math.random() - 0.5) * 2 * maxOffsetY;

        // Ensure it doesn't just jitter in place - force a significant jump
        const minJumpX = 100;
        const minJumpY = 60;
        if (Math.abs(offsetX) < minJumpX) offsetX += (offsetX >= 0 ? minJumpX : -minJumpX);
        if (Math.abs(offsetY) < minJumpY) offsetY += (offsetY >= 0 ? minJumpY : -minJumpY);

        // Clamp to safe bounds
        offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offsetX));
        offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offsetY));

        btn.el.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    }


    function resetFlee() {
        if (!startBtn) return;
        startBtn.count = 0;
        startBtn.canFlee = true;
        startBtn.hoverLaughPlayed = false;
        startBtn.el.style.transform = 'translate(0, 0)';
        startBtn.el.innerText = startBtn.original;
    }

    return { init, resetFlee };
})();


