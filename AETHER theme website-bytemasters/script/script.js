/* ================================================================ */
/* AETHER ENGINE — PROPERTY OF BYTEMASTERS SOFTWARE ORGANISATION     */
/* CHIEF ARCHITECT & DEVELOPER: ENGINEER. FAROUQ AL-MAALI               */
/* ================================================================ */
"use strict";

/* ================================================================ */
/* SECTION 0: AUDIO-REACTIVE SYSTEM — PRODUCTION-GRADE ENGINE       */
/* ================================================================ */

/**
 * AETHER AUDIO MODULE — Handles real-time frequency extraction and CSS injection
 * - Captures user-uploaded audio files via FileReader (Base64 storage)
 * - Sets up Web Audio API pipeline with AnalyserNode (fftSize: 64 for rapid response)
 * - Extracts bass (sub-bass) and treble (high-frequency) data in requestAnimationFrame
 * - Maps frequency values (0-255) to CSS custom variables for reactive UI
 * - Provides play/pause control with proper memory management
 */

const AUDIO_ENGINE = {
    audioContext: null,
    analyser: null,
    source: null,
    oscillatorConnection: null,
    mediaSource: null,
    audioElement: null,
    freqData: null,
    isPlaying: false,
    animationFrameId: null,
    uploadedAudioData: null,

    /**
     * INITIALIZE AUDIO ENGINE
     * Creates AudioContext, AnalyserNode, and sets up infrastructure
     */
    init() {
        if (this.audioContext && this.audioContext.state !== 'closed') return; // Already initialized

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                throw new Error("AudioContext not supported in this browser");
            }

            this.audioContext = new AudioContextClass();

            // Verify context was created
            if (!this.audioContext) {
                throw new Error("Failed to create AudioContext instance");
            }

            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 64; // Small FFT for rapid, real-time responsive rendering
            this.analyser.smoothingTimeConstant = 0.6; // Smooth transitions between frequency updates
            this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

            console.log("[AETHER] Audio context initialized successfully");
        } catch (error) {
            console.error("[AETHER] Audio context initialization failed:", error);
            this.audioContext = null;
            this.analyser = null;
            this.updateStatus("AUDIO ENGINE NOT AVAILABLE");
        }
    },

    /**
     * HANDLE AUDIO FILE UPLOAD
     * Uses FileReader to process file as Base64 Data URL (persistent storage)
     */
    handleFileUpload(file) {
        if (!file || !file.type.startsWith("audio/")) {
            this.updateStatus("INVALID FILE TYPE");
            return;
        }

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                this.uploadedAudioData = event.target.result; // Base64 Data URL

                // SAVE TO INDEXEDDB
                if (typeof saveAudioToIndexedDB === "function") {
                    const savedId = await saveAudioToIndexedDB(file, this.uploadedAudioData);
                    console.log("[AETHER] Audio saved to IndexedDB", savedId);
                    // Refresh stored list UI
                    if (savedId && typeof this.refreshStoredList === 'function') {
                        this.refreshStoredList();
                    }
                }

                this.createAudioElementFromData();
                this.updateStatus(`AUDIO LOADED — ${file.name.split('.')[0].toUpperCase()}`);
                const nameEl = document.getElementById('audio-current-name');
                if (nameEl) nameEl.textContent = file.name || '';
                document.getElementById("audio-play-btn").hidden = false;
            } catch (error) {
                console.error("[AETHER] File read error:", error);
                this.updateStatus("FILE READ ERROR");
            }
        };
        reader.onerror = () => {
            this.updateStatus("FILE READ FAILED");
        };
        reader.readAsDataURL(file);
    },

    async loadStoredAudio() {
        if (typeof loadAudioFromIndexedDB === "function") {
            const stored = await loadAudioFromIndexedDB();
            if (stored && stored.data) {
                this.uploadedAudioData = stored.data;
                this.createAudioElementFromData();
                this.updateStatus(`AUDIO RESTORED — ${stored.name.split('.')[0].toUpperCase()}`);
                this.currentPlayingId = stored.id || null;
                const nameEl = document.getElementById('audio-current-name');
                if (nameEl) nameEl.textContent = stored.name || '';
                document.getElementById("audio-play-btn").hidden = false;
                return true;
            }
        }
        return false;
    },

    /**
     * CREATE AUDIO ELEMENT FROM BASE64 DATA URL
     * Prepares audio for Web Audio API processing
     */
    createAudioElementFromData() {
        // Ensure audio context is initialized
        this.init();

        if (!this.audioContext || !this.analyser) {
            console.error("[AETHER] Audio context not available");
            this.updateStatus("AUDIO CONTEXT ERROR");
            return;
        }

        // Clean up previous audio element
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.src = "";
        }

        this.audioElement = new Audio();
        this.audioElement.crossOrigin = "anonymous";
        this.audioElement.src = this.uploadedAudioData;

        // Disconnect previous source if exists
        if (this.source) {
            try {
                this.source.disconnect();
            } catch (e) {
                // Source may not be connected yet
            }
        }

        // Set up source node for frequency analysis
        try {
            // Verify that createMediaElementSource exists (standard API)
            if (typeof this.audioContext.createMediaElementSource !== 'function') {
                throw new Error("createMediaElementSource is not available on this AudioContext");
            }

            this.source = this.audioContext.createMediaElementSource(this.audioElement);
            this.source.connect(this.analyser);
            this.analyser.connect(this.audioContext.destination);

            console.log("[AETHER] Audio source created successfully");
        } catch (error) {
            console.error("[AETHER] Source creation error:", error);
            this.updateStatus("AUDIO SOURCE ERROR");
            return;
        }

        // Event listeners for play/pause state
        this.audioElement.addEventListener("play", () => {
            this.isPlaying = true;
            this.updatePlayButtonState();
            this.startFrequencyLoop();
            this.updateStatus("AUDIO SYNC ACTIVE — DANCING...");
            const stopBtn = document.getElementById('audio-stop-btn');
            if (stopBtn) stopBtn.hidden = false;
        });

        this.audioElement.addEventListener("pause", () => {
            this.isPlaying = false;
            this.updatePlayButtonState();
            this.stopFrequencyLoop();
            this.updateStatus("AUDIO PAUSED");
            this.resetReactiveValues();
            const stopBtn = document.getElementById('audio-stop-btn');
            if (stopBtn) stopBtn.hidden = true;
        });

        this.audioElement.addEventListener("ended", () => {
            this.isPlaying = false;
            this.updatePlayButtonState();
            this.stopFrequencyLoop();
            this.updateStatus("AUDIO ENDED");
            this.resetReactiveValues();
            const stopBtn = document.getElementById('audio-stop-btn');
            if (stopBtn) stopBtn.hidden = true;
        });

        this.audioElement.addEventListener("error", () => {
            this.updateStatus("AUDIO PLAYBACK ERROR");
        });
    },

    /**
     * START FREQUENCY EXTRACTION LOOP
     * Runs requestAnimationFrame to extract bass/treble and update CSS variables
     */
    startFrequencyLoop() {
        if (this.animationFrameId) return; // Already running

        const loop = () => {
            if (!this.isPlaying) return; // Stop if audio is paused

            this.analyser.getByteFrequencyData(this.freqData);
            this.updateReactiveValues();
            this.animationFrameId = requestAnimationFrame(loop);
        };

        this.animationFrameId = requestAnimationFrame(loop);
    },

    /**
     * STOP FREQUENCY EXTRACTION LOOP
     * Cancels animation frame to save CPU/memory when inactive
     */
    stopFrequencyLoop() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    },

    /**
     * EXTRACT AND MAP FREQUENCY DATA TO CSS VARIABLES
     * Maps bass (0-10Hz range) and treble (10-32kHz range) to scale/rotation effects
     */
    updateReactiveValues() {
        const data = this.freqData;
        const binCount = data.length;

        // BASS EXTRACTION — Sub-bass range (low frequencies)
        // Average first 2 bins (lowest frequencies)
        const bassStart = 0;
        const bassEnd = Math.ceil(binCount * 0.1); // First 10% of spectrum
        let bassSum = 0;
        for (let i = bassStart; i < bassEnd; i++) {
            bassSum += data[i];
        }
        const bass = Math.round(bassSum / (bassEnd - bassStart));

        // TREBLE EXTRACTION — High frequencies
        // Average last 3 bins (highest frequencies)
        const trebleStart = Math.ceil(binCount * 0.7); // Last 30% of spectrum
        const trebleEnd = binCount;
        let trebleSum = 0;
        for (let i = trebleStart; i < trebleEnd; i++) {
            trebleSum += data[i];
        }
        const treble = Math.round(trebleSum / (trebleEnd - trebleStart));

        // CALCULATE SCALE FACTOR FROM BASS
        // Convert 0-255 to 0-0.25 scale multiplier: 1.0 + (bass/255) * 0.25
        const bassScale = 1 + (bass / 255) * 0.25;

        // CALCULATE GLOW INTENSITY FROM BASS
        // Map bass intensity (0-255) to glow blur radius (0-20px)
        const glowIntensity = (bass / 255) * 20;

        // UPDATE CSS CUSTOM VARIABLES
        document.documentElement.style.setProperty("--audio-bass", bass);
        document.documentElement.style.setProperty("--audio-treble", treble);
        document.documentElement.style.setProperty("--audio-glow", `${glowIntensity}px`);

        // NEW: CALL THE DANCE VISUALIZATION ENGINE
        if (typeof window.danceToBeat === "function") {
            window.danceToBeat(bass, treble);
        }

        // DEBUG: Log reactive values occasionally (every 60 frames)
        // Uncomment for development: this.logFrequencyData(bass, treble, glowIntensity);
    },

    /**
     * RESET REACTIVE VALUES TO ZERO
     * Called when audio pauses to stop visual effects smoothly
     */
    resetReactiveValues() {
        document.documentElement.style.setProperty("--audio-bass", "0");
        document.documentElement.style.setProperty("--audio-treble", "0");
        document.documentElement.style.setProperty("--audio-glow", "0px");

        // NEW: RESET DANCE VISUALS
        if (typeof window.resetDanceVisuals === "function") {
            window.resetDanceVisuals();
        }
    },

    /**
     * UPDATE STATUS BAR WITH AUDIO STATE
     * Uses existing setStatus() function for consistency
     */
    updateStatus(message) {
        if (typeof setStatus === "function") {
            setStatus(message);
        }
    },

    /**
     * UPDATE PLAY BUTTON STATE
     * Toggles visual feedback based on playback status
     */
    updatePlayButtonState() {
        const btn = document.getElementById("audio-play-btn");
        if (!btn) return;

        if (this.isPlaying) {
            btn.classList.add("playing");
            btn.textContent = "⏸ STOP AUDIO";
        } else {
            btn.classList.remove("playing");
            btn.textContent = "▶ SYNC AUDIO";
        }
    },

    /**
     * TOGGLE AUDIO PLAYBACK
     * Play/pause handler called by button click
     */
    togglePlayback() {
        if (!this.audioElement) {
            this.updateStatus("NO AUDIO LOADED");
            return;
        }

        if (this.isPlaying) {
            this.audioElement.pause();
        } else {
            // Ensure audio context is initialized
            this.init();

            if (!this.audioContext) {
                this.updateStatus("AUDIO CONTEXT UNAVAILABLE");
                return;
            }

            // Resume audio context if suspended (browser policy)
            if (this.audioContext.state === "suspended") {
                this.audioContext.resume()
                    .then(() => {
                        console.log("[AETHER] Audio context resumed");
                        this.playAudio();
                    })
                    .catch((error) => {
                        console.error("[AETHER] Audio context resume failed:", error);
                        this.updateStatus("RESUME FAILED");
                    });
            } else {
                this.playAudio();
            }
        }
    },

    /**
     * PLAY AUDIO HELPER
     * Handles the actual audio playback with error handling
     */
    playAudio() {
        if (!this.audioElement) return;

        this.audioElement.play()
            .catch((error) => {
                console.error("[AETHER] Playback error:", error);
                this.updateStatus("PLAYBACK FAILED");
            });
    },

    /**
     * DEBUG UTILITY — Log frequency data periodically
     */
    logFrequencyData(bass, treble, glow) {
        console.debug(`[AUDIO] Bass: ${bass}, Treble: ${treble}, Glow: ${glow.toFixed(1)}px`);
    },

    // Stored-audio list and playback helpers
    storedList: [],
    storedIndex: -1,
    currentPlayingId: null,

    async refreshStoredList() {
        if (typeof listAllAudio !== 'function') return;
        try {
            const list = await listAllAudio();
            this.storedList = list || [];

            const container = document.getElementById('stored-audio-list');
            if (!container) return;
            container.innerHTML = '';

            this.storedList.forEach((item, idx) => {
                const li = document.createElement('li');
                li.className = 'stored-audio-item';
                li.setAttribute('data-id', item.id);

                const nameSpan = document.createElement('span');
                nameSpan.className = 'stored-audio-name';
                nameSpan.textContent = item.name || `Track ${idx + 1}`;

                const playBtn = document.createElement('button');
                playBtn.className = 'stored-play-btn';
                playBtn.textContent = '▶';
                playBtn.title = 'Play this track';
                playBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.playById(item.id);
                });

                const delBtn = document.createElement('button');
                delBtn.className = 'stored-del-btn';
                delBtn.textContent = '🗑';
                delBtn.title = 'Delete this track';
                delBtn.addEventListener('click', async (e) => {
                    e.preventDefault();
                    await deleteAudioById(item.id);
                    if (this.currentPlayingId === item.id) this.stopAudio();
                    this.refreshStoredList();
                });

                li.appendChild(nameSpan);
                li.appendChild(playBtn);
                li.appendChild(delBtn);
                container.appendChild(li);
            });

            // Show or hide control buttons based on list presence
            const showControls = this.storedList.length > 0;
            const elems = ['audio-prev-btn', 'audio-next-btn', 'audio-clear-btn'];
            elems.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.hidden = !showControls;
            });
        } catch (error) {
            console.error('[AETHER] refreshStoredList failed', error);
        }
    },

    async playById(id) {
        if (!id) return;
        if (typeof getAudioById !== 'function') return;
        const rec = await getAudioById(id);
        if (!rec || !rec.data) return;

        this.uploadedAudioData = rec.data;
        this.createAudioElementFromData();
        this.currentPlayingId = id;
        const nameEl = document.getElementById('audio-current-name');
        if (nameEl) nameEl.textContent = rec.name || '';
        document.getElementById('audio-play-btn').hidden = false;
        document.getElementById('audio-stop-btn').hidden = false;
        this.playAudio();
        // update storedIndex
        this.storedIndex = this.storedList.findIndex(s => s.id === id);
    },

    stopAudio() {
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.currentTime = 0;
        }
        this.currentPlayingId = null;
        const nameEl = document.getElementById('audio-current-name');
        if (nameEl) nameEl.textContent = '';
        document.getElementById('audio-stop-btn').hidden = true;
        this.resetReactiveValues();
    },

    async playNextStored() {
        if (!this.storedList || this.storedList.length === 0) return;
        this.storedIndex = (this.storedIndex + 1) % this.storedList.length;
        const id = this.storedList[this.storedIndex].id;
        await this.playById(id);
    },

    async playPrevStored() {
        if (!this.storedList || this.storedList.length === 0) return;
        this.storedIndex = (this.storedIndex - 1 + this.storedList.length) % this.storedList.length;
        const id = this.storedList[this.storedIndex].id;
        await this.playById(id);
    },

    async clearAllStored() {
        if (!this.storedList || this.storedList.length === 0) return;
        for (const item of this.storedList) {
            await deleteAudioById(item.id);
        }
        this.storedList = [];
        this.storedIndex = -1;
        this.refreshStoredList();
        this.stopAudio();
    },
};

/* ================================================================ */
/* SECURITY: DATA SANITIZATION & VALIDATION UTILITIES               */
/* ================================================================ */

/**
 * SANITIZE COLOR VALUES — VALIDATES HEX, RGB, HSL COLOR FORMATS
 * PREVENTS COLOR INJECTION ATTACKS
 */
function sanitizeColor(color) {
    if (typeof color !== 'string') return 'transparent';
    // Allow hex colors, rgb/rgba, hsl/hsla, and named colors
    const colorRegex = /^(#[0-9a-fA-F]{3,8}|rgb\(|rgba\(|hsl\(|hsla\(|[a-z]+)$/i;
    if (!colorRegex.test(color.trim())) return 'transparent';
    // Additional validation: ensure no script tags or dangerous content
    if (/<|>|javascript|onerror|onclick/i.test(color)) return 'transparent';
    return color.trim();
}

/**
 * SAFELY CREATE SWATCH ELEMENTS — USES DOM API INSTEAD OF innerHTML
 * PREVENTS XSS BY NEVER PARSING UNTRUSTED HTML STRINGS
 */
function createSwatchElements(colors) {
    const fragment = document.createDocumentFragment();
    colors.forEach(color => {
        const span = document.createElement('span');
        span.className = 'swatch';
        const sanitized = sanitizeColor(color);
        span.style.backgroundColor = sanitized;
        span.setAttribute('data-color', sanitized); // For audit trail
        fragment.appendChild(span);
    });
    return fragment;
}

/**
 * SAFELY CREATE DOT INDICATOR ELEMENTS
 * REPLACES innerHTML USAGE WITH SAFE DOM MANIPULATION
 */
function createDotElements(totalThemes, activeIndex) {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < totalThemes; i++) {
        const span = document.createElement('span');
        span.className = `dot${i === activeIndex ? ' dot--active' : ''}`;
        span.setAttribute('aria-current', i === activeIndex ? 'true' : 'false');
        fragment.appendChild(span);
    }
    return fragment;
}

/**
 * SAFELY CREATE THEME LABELS — PREVENTS XSS THROUGH NAME INJECTION
 * VALIDATES THEME NAMES BEFORE DOM INSERTION
 */
function createThemeLabelElements(themes) {
    const fragment = document.createDocumentFragment();
    const count = themes.length;
    themes.forEach((theme, i) => {
        const span = document.createElement('span');
        span.className = 'theme-label';
        const angle = (360 / count) * i - 90;
        span.style.setProperty('--label-angle', `${angle}deg`);
        // Use textContent instead of innerHTML to prevent XSS
        span.textContent = typeof theme.name === 'string' ? theme.name : `Theme ${i}`;
        fragment.appendChild(span);
    });
    return fragment;
}

/* ================================================================ */
/* SECTION 1: THEME REGISTRY — FETCHED FROM SERVERLESS ENDPOINT     */
/* THEME DATA IS MOVED OUTSIDE CLIENT BUNDLE FOR BETTER ISOLATION  */
/* ================================================================ */

const THEMES_API_PATH = "/api/get-themes";
const THEMES_FALLBACK_PATH = "./themes.json";
let THEMES = [];

async function fetchThemes() {
    const paths = [THEMES_API_PATH, THEMES_FALLBACK_PATH];
    let lastError;

    for (const path of paths) {
        try {
            const response = await fetch(path, { cache: "no-cache" });
            if (!response.ok) {
                lastError = new Error(`Unable to load themes from ${path}: ${response.status}`);
                if (response.status === 404) continue;
                throw lastError;
            }

            const data = await response.json();
            if (!Array.isArray(data) || data.length === 0) {
                throw new Error(`Theme payload invalid from ${path}`);
            }

            THEMES = data;
            return;
        } catch (error) {
            lastError = error;
            if (path === paths[paths.length - 1]) {
                throw lastError;
            }
            console.warn(`Theme fetch failed from ${path}, trying fallback.`, error);
        }
    }
}

const THEME_STORAGE_KEY = "nexus-theme-index";

/* ================================================================ */
/* SECTION 2: DOM REFERENCES — CACHED FOR PERFORMANCE               */
/* ================================================================ */

const DOM = {
    html: document.documentElement,
    selector: document.getElementById("main-selector"),
    knob: document.getElementById("main-knob"),
    radios: document.querySelectorAll('input[name="theme-choice"]'),
    themeNameDisplay: document.getElementById("theme-name-display"),
    themeDescDisplay: document.getElementById("theme-desc-display"),
    metaMode: document.getElementById("meta-mode"),
    metaAccent: document.getElementById("meta-accent"),
    metaStyle: document.getElementById("meta-style"),
    metaIndex: document.getElementById("meta-index"),
    swatchRow: document.getElementById("swatch-row"),
    footerDots: document.getElementById("footer-dots"),
    statusText: document.getElementById("status-text"),
    themeLabels: document.getElementById("theme-labels"),
    closeSelectorButton: document.getElementById("close-selector-button"),
    resetThemeButton: document.getElementById("reset-theme-button"),
    overlay: document.getElementById("overlay"),
    orbA: document.querySelector(".orb-1"),
    orbB: document.querySelector(".orb-2"),
};

/* ================================================================ */
/* SECTION 3: STATE — SINGLE SOURCE OF TRUTH FOR THE APPLICATION    */
/* ================================================================ */

const STATE = {
    currentThemeIndex: 0,
    isOpen: false,
    audioEnabled: true,
    audioCtx: null,
};

function loadSavedThemeIndex() {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const index = parseInt(saved, 10);
    return Number.isFinite(index) && index >= 0 && index < THEMES.length ? index : 0;
}

function saveThemeIndex(index) {
    window.localStorage.setItem(THEME_STORAGE_KEY, String(index));
}

function resetTheme() {
    saveThemeIndex(0);
    applyTheme(0);
    setStatus("DEFAULT THEME RESTORED");
}

/* ================================================================ */
/* SECTION 4: AUDIO ENGINE — WEB AUDIO API SOUND SYNTHESIZER        */
/* ALL SOUNDS GENERATED PROGRAMMATICALLY — NO AUDIO FILE ASSETS     */
/* ================================================================ */

/**
 * INITIALIZE AUDIO CONTEXT ON FIRST USER INTERACTION
 * BROWSERS BLOCK AUTOPLAY UNTIL A GESTURE OCCURS
 */
function initAudio() {
    if (!STATE.audioCtx) {
        STATE.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

/**
 * PLAY OPEN SOUND — RISING TONE SWEEP WHEN SELECTOR OPENS
 * FEEL: MECHANICAL IRIS OPENING / PORTAL UNLOCKING
 */
function playOpenSound() {
    if (!STATE.audioEnabled || !STATE.audioCtx) return;

    const ctx = STATE.audioCtx;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.25);
    filter.Q.value = 2.5;

    osc.type = "sine";
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.28);

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.35);
}

/**
 * PLAY CLOSE SOUND — FALLING TONE SWEEP WHEN SELECTOR CLOSES
 * FEEL: IRIS CONTRACTING / LOCK ENGAGING
 */
function playCloseSound() {
    if (!STATE.audioEnabled || !STATE.audioCtx) return;

    const ctx = STATE.audioCtx;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.22);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.28);
}

/**
 * PLAY THEME CHANGE SOUND — CHORD SHIMMER UNIQUE TO EACH THEME
 * EACH THEME HAS A DIFFERENT BASE FREQUENCY SIGNATURE
 * FEEL: CRYSTALLINE LOCK-IN / SYSTEM RECONFIGURING
 */
function playThemeSound(themeIndex) {
    if (!STATE.audioEnabled || !STATE.audioCtx) return;

    const ctx = STATE.audioCtx;

    /* BASE FREQUENCIES — ONE HARMONIC SIGNATURE PER THEME */
    const FREQ_MAP = [220, 261.63, 329.63, 392, 440, 523.25];
    const baseFreq = FREQ_MAP[themeIndex] || 330;

    /* LAYER 1 — SOFT SINE FUNDAMENTAL */
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, ctx.currentTime + 0.12);
    gain1.gain.setValueAtTime(0.18, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    /* LAYER 2 — HIGHER HARMONIC SHIMMER */
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(baseFreq * 2, ctx.currentTime + 0.04);
    gain2.gain.setValueAtTime(0, ctx.currentTime);
    gain2.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    /* LAYER 3 — SHORT ATTACK CLICK FOR SNAP FEEL */
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = "square";
    osc3.frequency.setValueAtTime(baseFreq * 3, ctx.currentTime);
    gain3.gain.setValueAtTime(0.04, ctx.currentTime);
    gain3.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);

    /* START & STOP ALL OSCILLATORS */
    [osc1, osc2, osc3].forEach(osc => {
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.55);
    });
}

/* ================================================================ */
/* SECTION 5: THEME APPLICATION — INJECTS CSS TOKENS INTO :ROOT     */
/* ================================================================ */

/**
 * APPLY A THEME BY INDEX — UPDATES DOM, CSS VARS, AND ALL UI TEXT
 * THIS IS THE CENTRAL FUNCTION THAT POWERS THE ENTIRE THEME SYSTEM
 */
function applyTheme(index) {
    const theme = THEMES[index];
    if (!theme) return;

    STATE.currentThemeIndex = index;
    saveThemeIndex(index);

    /* INJECT ALL CSS CUSTOM PROPERTIES INTO :ROOT */
    Object.entries(theme.tokens).forEach(([prop, value]) => {
        document.documentElement.style.setProperty(prop, value);
    });

    /* UPDATE DATA-THEME ATTRIBUTE FOR CSS SELECTOR TARGETING */
    DOM.html.setAttribute("data-theme", theme.id);

    /* UPDATE LEFT PANEL TEXT METADATA */
    DOM.themeNameDisplay.textContent = theme.name;
    DOM.themeDescDisplay.textContent = theme.description;
    DOM.metaAccent.textContent = theme.accent;
    DOM.metaStyle.textContent = theme.style;
    DOM.metaIndex.textContent = `${String(index + 1).padStart(2, "0")} / ${String(THEMES.length).padStart(2, "0")}`;

    /* REBUILD COLOR SWATCHES IN LEFT PANEL — USING SAFE DOM API */
    DOM.swatchRow.innerHTML = '';
    DOM.swatchRow.appendChild(createSwatchElements(theme.swatches));

    /* KEEP THE RADIO SELECTION IN SYNC WITH THEME STATE */
    DOM.radios.forEach((radio) => {
        const radioIndex = parseInt(radio.getAttribute("data-theme-index"), 10);
        radio.checked = radioIndex === index;
    });

    /* UPDATE FOOTER PROGRESS DOTS — USING SAFE DOM API */
    DOM.footerDots.innerHTML = '';
    DOM.footerDots.appendChild(createDotElements(THEMES.length, index));

    /* UPDATE STATUS BAR TEXT */
    setStatus(`THEME LOADED — ${theme.name}`);
    setTimeout(() => setStatus("SYSTEM READY"), 2200);

    /* TRIGGER SCREEN FLASH OVERLAY ANIMATION */
    triggerFlash(theme.tokens["--text-accent"]);

    /* MOVE AMBIENT ORBS TO THEME-APPROPRIATE POSITIONS */
    animateOrbs(index);
}

/* ================================================================ */
/* SECTION 6: UI HELPERS — FLASH, STATUS, ORBS                      */
/* ================================================================ */

/**
 * TRIGGER A BRIEF FULL-SCREEN FLASH IN THE THEME'S ACCENT COLOR
 * GIVES TACTILE VISUAL FEEDBACK THAT THE THEME HAS SWITCHED
 */
function triggerFlash(color) {
    DOM.overlay.style.background = color || "white";
    DOM.overlay.classList.remove("flash");
    /* FORCE REFLOW SO THE CLASS REMOVAL IS COMMITTED BEFORE RE-ADDING */
    void DOM.overlay.offsetWidth;
    DOM.overlay.classList.add("flash");
}

/**
 * UPDATE THE STATUS BAR MESSAGE AT THE BOTTOM OF THE RIGHT PANEL
 */
function setStatus(msg) {
    DOM.statusText.textContent = msg;
}

/**
 * ANIMATE AMBIENT BACKGROUND ORBS TO DIFFERENT POSITIONS PER THEME
 * CREATES THE ILLUSION THAT THE ENVIRONMENT IS FULLY ALIVE
 */
function animateOrbs(index) {
    const ORB_POSITIONS = [
        { a: "10% 20%", b: "80% 70%" },
        { a: "20% 80%", b: "70% 10%" },
        { a: "80% 30%", b: "15% 65%" },
        { a: "50% 10%", b: "40% 80%" },
        { a: "70% 60%", b: "20% 25%" },
        { a: "30% 50%", b: "75% 40%" },
    ];
    const pos = ORB_POSITIONS[index] || ORB_POSITIONS[0];
    if (DOM.orbA) DOM.orbA.style.setProperty("--orb-pos", pos.a);
    if (DOM.orbB) DOM.orbB.style.setProperty("--orb-pos", pos.b);
}

/* ================================================================ */
/* SECTION 7: SELECTOR TOGGLE — OPEN / CLOSE THE RADIAL WHEEL       */
/* ================================================================ */

/**
 * TOGGLE THE SELECTOR OPEN OR CLOSED
 * PLAYS OPEN SOUND ON OPEN, CLOSE SOUND ON CLOSE
 */
function toggleSelector() {
    initAudio();

    if (STATE.isOpen) {
        closeSelector();
    } else {
        openSelector();
    }
}

/**
 * OPEN THE RADIAL SELECTOR WHEEL
 */
function openSelector() {
    STATE.isOpen = true;
    DOM.selector.classList.add("active");
    DOM.selector.style.removeProperty("--angle");
    DOM.knob.setAttribute("aria-expanded", "true");
    DOM.knob.setAttribute("aria-label", "Close theme selector");
    playOpenSound();
    setStatus("SELECT A THEME — CLICK KNOB TO CLOSE");
}

/**
 * CLOSE THE RADIAL SELECTOR WHEEL
 */
function closeSelector() {
    STATE.isOpen = false;
    DOM.selector.classList.remove("active");
    DOM.selector.style.setProperty("--angle", "-90deg");
    DOM.knob.setAttribute("aria-expanded", "false");
    DOM.knob.setAttribute("aria-label", "Open theme selector");
    playCloseSound();
    setStatus("SYSTEM READY");
}

/* ================================================================ */
/* SECTION 8: RADIO INPUT HANDLER — FIRES ON THEME SELECTION        */
/* ================================================================ */

/**
 * HANDLE THEME SELECTION FROM THE RADIAL WHEEL
 * READS THE DATA-THEME-INDEX ATTRIBUTE TO KNOW WHICH THEME TO APPLY
 */
function handleThemeSelection(radio) {
    const index = parseInt(radio.getAttribute("data-theme-index"), 10);
    if (isNaN(index)) return;

    initAudio();
    playThemeSound(index);
    applyTheme(index);

    /* KEEP THE SELECTOR OPEN UNTIL THE USER EXPLICITLY CLOSES IT */
    setStatus("THEME APPLIED — CLICK KNOB TO CLOSE");
}

/* ================================================================ */
/* SECTION 9: FLOATING LABELS — THEME NAMES AROUND THE WHEEL        */
/* ================================================================ */

/**
 * BUILD FLOATING THEME LABELS POSITIONED AROUND THE SELECTOR CIRCLE
 * USES CSS CUSTOM PROPERTIES FOR ANGULAR POSITIONING
 */
function buildThemeLabels() {
    if (!DOM.themeLabels) return;
    DOM.themeLabels.innerHTML = '';
    DOM.themeLabels.appendChild(createThemeLabelElements(THEMES));
}

/* ================================================================ */
/* SECTION 10: EVENT LISTENERS — WIRES EVERYTHING TOGETHER          */
/* ================================================================ */

/**
 * KNOB CLICK — TOGGLE OPEN / CLOSE
 */
DOM.knob.addEventListener("click", toggleSelector);

/**
 * KEYBOARD ACCESSIBILITY — SPACE / ENTER ACTIVATES THE KNOB
 */
DOM.knob.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        toggleSelector();
    }
});

/**
 * RADIO CHANGE — FIRES WHEN USER SELECTS A THEME FROM THE WHEEL
 */
DOM.radios.forEach((radio) => {
    radio.addEventListener("change", () => {
        if (radio.checked) handleThemeSelection(radio);
    });
});

if (DOM.closeSelectorButton) {
    DOM.closeSelectorButton.addEventListener("click", closeSelector);
}

if (DOM.resetThemeButton) {
    DOM.resetThemeButton.addEventListener("click", resetTheme);
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && STATE.isOpen) {
        closeSelector();
    }
});

/* ================================================================ */
/* SECTION 10A: AUDIO SYSTEM EVENT LISTENERS — WIRE UP UI CONTROLS  */
/* ================================================================ */

/**
 * FILE UPLOAD INPUT HANDLER
 * Captures user-uploaded audio and initiates Web Audio API setup
 */
const audioUploadInput = document.getElementById("audio-upload");
if (audioUploadInput) {
    audioUploadInput.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (file) {
            AUDIO_ENGINE.handleFileUpload(file);
        }
    });
}

/**
 * PLAY/PAUSE BUTTON HANDLER
 * Toggles audio playback and frequency-reactive visualization
 */
const audioPlayBtn = document.getElementById("audio-play-btn");
if (audioPlayBtn) {
    audioPlayBtn.addEventListener("click", () => {
        AUDIO_ENGINE.togglePlayback();
    });
}

const audioStopBtn = document.getElementById('audio-stop-btn');
if (audioStopBtn) {
    audioStopBtn.addEventListener('click', () => {
        AUDIO_ENGINE.stopAudio();
    });
}

const audioPrevBtn = document.getElementById('audio-prev-btn');
if (audioPrevBtn) {
    audioPrevBtn.addEventListener('click', () => {
        AUDIO_ENGINE.playPrevStored();
    });
}

const audioNextBtn = document.getElementById('audio-next-btn');
if (audioNextBtn) {
    audioNextBtn.addEventListener('click', () => {
        AUDIO_ENGINE.playNextStored();
    });
}

const audioClearBtn = document.getElementById('audio-clear-btn');
if (audioClearBtn) {
    audioClearBtn.addEventListener('click', async () => {
        await AUDIO_ENGINE.clearAllStored();
    });
}

/**
 * INITIALIZE AUDIO ENGINE ON FIRST USER INTERACTION
 * Browsers require user gesture to unlock AudioContext
 */
document.addEventListener("click", () => {
    AUDIO_ENGINE.init();
}, { once: true });

/* ================================================================ */
/* SECTION 11: INITIALIZATION — RUNS ON PAGE LOAD                   */
/* ================================================================ */

/**
 * BOOT SEQUENCE — SETS UP THE UI ON FIRST LOAD
 */
async function init() {
    setStatus("INITIALIZING NEXUS...");
    try {
        await fetchThemes();
        STATE.currentThemeIndex = loadSavedThemeIndex();
        buildThemeLabels();
        applyTheme(STATE.currentThemeIndex);

        // NEW: RESTORE AUDIO FROM INDEXEDDB
        await AUDIO_ENGINE.loadStoredAudio();
        // NEW: REFRESH STORED AUDIO LIST UI
        if (typeof AUDIO_ENGINE.refreshStoredList === 'function') {
            await AUDIO_ENGINE.refreshStoredList();
        }

        /* STAGGERED INTRO ANIMATION — ADDS BOOT FEEL */
        setTimeout(() => setStatus("LOADING THEME ENGINE..."), 600);
        setTimeout(() => setStatus("SYSTEM READY"), 1400);
    } catch (error) {
        console.error(error);
        setStatus("BOOT ERROR: FAILED TO LOAD THEMES");
    }
}

/* FIRE INIT AFTER DOM IS FULLY PARSED */
document.addEventListener("DOMContentLoaded", init);
/*
============================
SIDE BAR LOGIC
============================
*/
const sidebar = document.getElementById('sidebar');
if (sidebar) {
    const hideBtn = document.getElementById('hideSidebarBtn');
    const showBtn = document.getElementById('showSidebarBtn');

    function toggleSidebar(hide) {
        if (!sidebar) return;
        if (hide) {
            sidebar.classList.add('hidden');
            if (showBtn) showBtn.style.display = 'flex';
        } else {
            sidebar.classList.remove('hidden');
            if (showBtn) showBtn.style.display = 'none';
        }
        // Save preference to localStorage
        localStorage.setItem('sidebarHidden', hide);
    }

    hideBtn?.addEventListener('click', () => toggleSidebar(true));
    showBtn?.addEventListener('click', () => toggleSidebar(false));

    // Restore preference on load
    const wasHidden = localStorage.getItem('sidebarHidden') === 'true';
    if (wasHidden) toggleSidebar(true);
}
