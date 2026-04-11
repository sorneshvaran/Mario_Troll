/**
 * audio.js – Simple Web Audio API Synthesizer
 * Generates retro sound effects entirely in code. No external sound files.
 */
const AudioSys = (() => {
    let ctx = null;
    let enabled = false;
    let decodedLaughBuffer = null;
    let laughAudioElement = null;
    let laughReady = false;

    // Must be called from a user interaction (e.g. "START GAME" click)
    function init() {
        if (ctx) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        ctx = new AudioContext();
        enabled = true;

        // Preload laugh.mp3
        laughAudioElement = new Audio();
        laughAudioElement.src = 'laugh.mp3';
        laughAudioElement.volume = 0.5;
        laughAudioElement.preload = 'auto';

        laughAudioElement.addEventListener('canplaythrough', () => {
            laughReady = true;
            console.log("AudioSys: laugh.mp3 ready to play");
        });

        laughAudioElement.addEventListener('error', (e) => {
            console.error("AudioSys: Failed to load laugh.mp3:", e);
        });

        // Automatically start loading assets
        loadExternalAudio();
    }

    // Unlock audio on first user interaction (click/keypress)
    function unlockAudio() {
        if (!ctx) {
            init();
        }
        if (ctx && ctx.state === 'suspended') {
            ctx.resume();
        }
        // Try to play and pause a silent sound to unlock
        if (laughAudioElement) {
            laughAudioElement.play().then(() => {
                laughAudioElement.pause();
                laughAudioElement.currentTime = 0;
            }).catch(() => {});
        }
        // Remove listeners after first interaction
        document.removeEventListener('click', unlockAudio);
        document.removeEventListener('keydown', unlockAudio);
    }

    // Listen for first user interaction to unlock audio
    function setupAudioUnlock() {
        document.addEventListener('click', unlockAudio, { once: true });
        document.addEventListener('keydown', unlockAudio, { once: true });
    }

    // Auto-setup unlock listeners
    setupAudioUnlock();

    // Test audio file on load
    setTimeout(() => {
        const testAudio = new Audio('laugh.mp3');
        testAudio.addEventListener('canplaythrough', () => {
            console.log("AudioSys: ✓ laugh.mp3 file loaded successfully");
        });
        testAudio.addEventListener('error', (e) => {
            console.error("AudioSys: ✗ laugh.mp3 file NOT found or invalid");
        });
    }, 100);

    async function resumeContext() {
        if (ctx && ctx.state === 'suspended') {
            try {
                await ctx.resume();
                console.log("AudioSys: Context resumed");
            } catch (e) {
                console.log("AudioSys: Context resume failed:", e.message);
            }
        }
    }


    /**
     * Load external audio assets (MP3/WAV)
     */
    async function loadExternalAudio() {
        if (!enabled || !ctx) return;
        try {
            console.log("AudioSys: Loading laugh.mp3...");
            
            // Try to load the laugh.mp3 file directly
            const response = await fetch('laugh.mp3');
            if (!response.ok) {
                console.warn("AudioSys: laugh.mp3 not found, using fallback.");
                return;
            }

            const arrayBuffer = await response.arrayBuffer();
            console.log("AudioSys: Decoding audio data...");
            decodedLaughBuffer = await ctx.decodeAudioData(arrayBuffer);
            console.log("AudioSys: laugh.mp3 loaded successfully.");
        } catch (e) {
            console.error("AudioSys: Failed to load laugh.mp3:", e);
        }
    }




    function playSequence(notes, timePerNote, type='square') {
        if (!enabled || !ctx) return;
        resumeContext();
        const t = ctx.currentTime;

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            const startTime = t + i * timePerNote;
            
            osc.frequency.setValueAtTime(freq, startTime);
            gain.gain.setValueAtTime(0.1, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + timePerNote);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + timePerNote);
        });
    }

    function jump() {
        if (!enabled || !ctx) return;
        resumeContext();
        const osc = ctx.createOscillator();

        const gain = ctx.createGain();
        osc.type = 'square';
        
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.1);
        
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
    }

    function death() {
        if (!enabled || !ctx) return;
        resumeContext();
        const osc = ctx.createOscillator();

        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.4);
        
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
    }

    function coin() {
        if (!enabled || !ctx) return;
        resumeContext();
        const osc = ctx.createOscillator();

        const gain = ctx.createGain();
        osc.type = 'sine';
        
        osc.frequency.setValueAtTime(987.77, ctx.currentTime); // B5
        osc.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.05); // E6
        
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    }

    function victory() {
        playSequence([261.63, 329.63, 392.00, 523.25, 659.25, 783.99], 0.1, 'square');
    }

    function checkpoint() {
        playSequence([440, 880], 0.1, 'sine');
    }

    function laugh() {
        console.log("AudioSys: laugh() called, enabled:", enabled);

        // If not enabled yet, try to init
        if (!enabled) {
            console.log("AudioSys: Auto-initializing on laugh()");
            init();
        }

        resumeContext();

        // Method 1: Use the HTML audio element from index.html
        try {
            const htmlAudio = document.getElementById('laugh-audio');
            if (htmlAudio) {
                console.log("AudioSys: Using HTML audio element...");
                htmlAudio.currentTime = 0;
                htmlAudio.volume = 0.5;
                const playPromise = htmlAudio.play();

                if (playPromise !== undefined) {
                    playPromise.then(() => {
                        console.log("AudioSys: HTML audio playing successfully");
                    }).catch(e => {
                        console.error("AudioSys: HTML audio play prevented:", e.message);
                    });
                }
                return;
            }
        } catch (e) {
            console.error("AudioSys: HTML audio element error:", e.message);
        }

        // Method 2: Create fresh Audio element
        try {
            console.log("AudioSys: Trying fresh Audio object...");
            const laughSound = new Audio('laugh.mp3');
            laughSound.volume = 0.5;

            laughSound.addEventListener('error', (e) => {
                console.error("AudioSys: Audio load error:", e);
            });

            const playPromise = laughSound.play();

            if (playPromise !== undefined) {
                playPromise.then(() => {
                    console.log("AudioSys: Audio object playing successfully");
                }).catch(e => {
                    console.error("AudioSys: Audio play prevented:", e.message);
                });
            }
            return;
        } catch (e) {
            console.error("AudioSys: Audio object exception:", e.message);
        }

        // Method 3: Web Audio API buffer
        if (decodedLaughBuffer && ctx) {
            try {
                console.log("AudioSys: Trying Web Audio buffer...");
                const source = ctx.createBufferSource();
                source.buffer = decodedLaughBuffer;
                const gain = ctx.createGain();
                gain.gain.setValueAtTime(0.5, ctx.currentTime);
                source.connect(gain);
                gain.connect(ctx.destination);
                source.start();
                return;
            } catch (e) {
                console.error("AudioSys: Web Audio buffer failed:", e.message);
            }
        }

        // Method 4: Synthetic laugh fallback
        if (!ctx) {
            console.error("AudioSys: No audio context available");
            return;
        }

        console.log("AudioSys: Using synthetic laugh fallback");
        for (let i = 0; i < 6; i++) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'square';
            const startTime = ctx.currentTime + i * 0.15;

            osc.frequency.setValueAtTime(300, startTime);
            osc.frequency.exponentialRampToValueAtTime(150, startTime + 0.1);

            gain.gain.setValueAtTime(0.05, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + 0.1);
        }
    }


    return { init, loadExternalAudio, jump, death, coin, victory, checkpoint, laugh };

})();
