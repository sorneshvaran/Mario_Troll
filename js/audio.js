/**
 * audio.js – Simple Web Audio API Synthesizer
 * Generates retro sound effects entirely in code. No external sound files.
 */
const AudioSys = (() => {
    let ctx = null;
    let enabled = false;
    let decodedLaughBuffer = null;

    // Must be called from a user interaction (e.g. "START GAME" click)
    function init() {
        if (ctx) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        ctx = new AudioContext();
        enabled = true;
        
        // Automatically start loading assets
        loadExternalAudio();
    }

    async function resumeContext() {
        if (ctx && ctx.state === 'suspended') {
            await ctx.resume();
        }
    }


    /**
     * Load external audio assets (MP3/WAV)
     */
    async function loadExternalAudio() {
        if (!enabled || !ctx) return;
        try {
            console.log("AudioSys: Starting Base64 decode...");
            // Bypass CORS/fetch issues by using the pre-loaded Base64 data from audioData.js
            if (typeof LAUGH_AUDIO_BASE64 === 'undefined') {
                console.warn("AudioSys: LAUGH_AUDIO_BASE64 not found.");
                return;
            }

            const binaryString = atob(LAUGH_AUDIO_BASE64);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            
            console.log("AudioSys: Decoding audio data (length:", len, ")...");
            decodedLaughBuffer = await ctx.decodeAudioData(bytes.buffer);
            console.log("AudioSys: Assets loaded successfully via Base64.");
        } catch (e) {
            console.error("AudioSys: Failed to decode audio data:", e);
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
        if (!enabled || !ctx) return;
        resumeContext();

        // Use custom audio buffer if loaded

        if (decodedLaughBuffer) {
            console.log("AudioSys: Playing custom laugh buffer.");
            const source = ctx.createBufferSource();
            source.buffer = decodedLaughBuffer;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.5, ctx.currentTime);
            source.connect(gain);
            gain.connect(ctx.destination);
            source.start();
            return;
        }

        console.log("AudioSys: Fallback to synthetic laugh.");
        // Fallback: Duck hunt dog laugh is a series of short bouncy low frequency pulses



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
