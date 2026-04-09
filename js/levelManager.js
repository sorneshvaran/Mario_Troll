/**
 * levelManager.js – Level state management
 * Handles loading levels, tracking checkpoints, collecting coins,
 * and resetting state on death.
 */
const LevelManager = (() => {
    let currentLevelIndex = 0;
    let levelData = null;
    let totalCoins = 0;
    let collectedCoins = 0;
    let deaths = 0;
    let lastCheckpoint = null;  // { x, y } of last activated checkpoint
    let levelStartTime = 0;

    /**
     * Load a level by index.
     * Returns the fresh level data object.
     */
    function loadLevel(index) {
        currentLevelIndex = index;
        levelData = LevelData.getLevel(index);
        totalCoins = levelData.coins.length;
        collectedCoins = 0;
        lastCheckpoint = null;
        levelStartTime = performance.now();

        // Initialize original states for resetting later
        if (levelData.flag) {
            levelData.flag.origX = levelData.flag.x;
            levelData.flag.origY = levelData.flag.y;
        }
        if (levelData.spikes) {
            levelData.spikes.forEach(s => s.origX = s.x);
        }

        resetLevelState();

        return levelData;
    }

    /**
     * Resets all dynamic properties to their initial values.
     */
    function resetLevelState() {
        collectedCoins = 0;
        
        // Reset flags and checkpoints
        levelData.checkpoints.forEach(c => c.activated = false);
        levelData.coins.forEach(c => c.collected = false);
        
        if (levelData.jumpTraps) {
            levelData.jumpTraps.forEach(t => t.activated = false);
        }
        
        if (levelData.flag) {
            const f = levelData.flag;
            f.completed = false;
            f.retreating = false;
            f.vx = 0;
            f.vy = 0;
            f.x = f.origX;
            f.y = f.origY;
            f.freezeTimer = 0;
            f.escapeGrace = 0;
        }

        if (levelData.spikes) {
            levelData.spikes.forEach(s => {
                s.triggered = false;
                s.vx = 0;
                s.x = s.origX;
                delete s.startX; // Clear trigger-time start position
            });
        }
    }

    /**
     * Get current level data.
     */
    function getLevel() {
        return levelData;
    }

    function getLevelIndex() {
        return currentLevelIndex;
    }

    /**
     * Try to collect a coin. Returns true if newly collected.
     */
    function collectCoin(coinIndex) {
        const coin = levelData.coins[coinIndex];
        if (coin && !coin.collected) {
            coin.collected = true;
            collectedCoins++;
            AudioSys.coin();
            return true;
        }
        return false;
    }

    /**
     * Activate a checkpoint.
     */
    function activateCheckpoint(cpIndex) {
        const cp = levelData.checkpoints[cpIndex];
        if (cp && !cp.activated) {
            cp.activated = true;
            lastCheckpoint = { x: cp.x, y: cp.y + cp.h - 38 }; // Place player so feet are 2px into ground
            AudioSys.checkpoint();
        }
    }

    /**
     * Get respawn position (last checkpoint or level start).
     */
    function getRespawnPosition() {
        if (lastCheckpoint) {
            return { x: lastCheckpoint.x, y: lastCheckpoint.y };
        }
        return { x: levelData.playerStart.x, y: levelData.playerStart.y };
    }

    /**
     * Called on player death.
     */
    function onDeath() {
        deaths++;
        // Now resets everything so the player restarts the level from scratch
        resetLevelState();
    }

    function getDeaths() {
        return deaths;
    }

    function getCollectedCoins() {
        return collectedCoins;
    }

    function getTotalCoins() {
        return totalCoins;
    }

    function resetDeaths() {
        deaths = 0;
    }

    function getElapsedTime() {
        return Math.floor((performance.now() - levelStartTime) / 1000);
    }

    function hasNextLevel() {
        return currentLevelIndex < LevelData.getLevelCount() - 1;
    }

    function nextLevelIndex() {
        return currentLevelIndex + 1;
    }

    return {
        loadLevel,
        getLevel,
        getLevelIndex,
        collectCoin,
        activateCheckpoint,
        getRespawnPosition,
        onDeath,
        getDeaths,
        getCollectedCoins,
        getTotalCoins,
        resetDeaths,
        getElapsedTime,
        hasNextLevel,
        nextLevelIndex
    };
})();
