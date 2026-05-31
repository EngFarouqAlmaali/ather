/* ================================================================
   AETHER DANCE VISUALS MODULE — THEME DANCES TO THE BEAT
   ================================================================ */
"use strict";

function initDanceVisuals() {
    // Get DOM elements that will dance
    const orbs = document.querySelectorAll('.ambient-orb');
    const leftPanel = document.querySelector('.panel--info');
    const rightPanel = document.querySelector('.panel--selector');
    const logo = document.querySelector('.logo-mark');
    const themeDisplayName = document.querySelector('.theme-display__name');
    const knob = document.querySelector('.knob');
    const selector = document.querySelector('.selector');

    // Store original values for smooth return
    let originalOrbScales = {};

    // Apply initial transformations
    document.documentElement.style.setProperty('--bass-impact', '0');
    document.documentElement.style.setProperty('--treble-spark', '0');
    document.documentElement.style.setProperty('--beat-energy', '0');

    // Create a style element for dynamic animations
    const danceStyle = document.createElement('style');
    danceStyle.textContent = `
        @keyframes bassPulse {
            0% { transform: scale(1); }
            100% { transform: scale(var(--bass-scale, 1.03)); }
        }

        @keyframes trebleShake {
            0% { transform: translate(0, 0); }
            25% { transform: translate(var(--shake-x, 2px), var(--shake-y, -1px)); }
            75% { transform: translate(var(--shake-x-rev, -1px), var(--shake-y-rev, 1px)); }
            100% { transform: translate(0, 0); }
        }

        @keyframes glowPulse {
            0% { box-shadow: 0 0 0 rgba(var(--accent-rgb, 124, 58, 237), 0); }
            100% { box-shadow: 0 0 var(--glow-size, 20px) rgba(var(--accent-rgb, 124, 58, 237), var(--glow-opacity, 0.6)); }
        }

        .panel--info {
            transition: transform 0.08s cubic-bezier(0.2, 1.6, 0.4, 1);
        }

        .panel--selector {
            transition: transform 0.08s cubic-bezier(0.2, 1.6, 0.4, 1);
        }

        .orb-1, .orb-2, .orb-3 {
            transition: transform 0.06s cubic-bezier(0.1, 1.2, 0.3, 1);
        }

        .logo-mark {
            transition: transform 0.08s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .theme-display__name {
            transition: letter-spacing 0.1s cubic-bezier(0.2, 1.2, 0.4, 1),
                        text-shadow 0.05s linear;
        }

        .selector {
            transition: transform 0.08s cubic-bezier(0.2, 1.6, 0.4, 1);
        }

        .knob {
            transition: transform 0.06s cubic-bezier(0.1, 1.2, 0.3, 1);
        }

        .audio-sector {
            transition: box-shadow 0.05s linear,
                        border-color 0.05s linear;
        }
    `;
    document.head.appendChild(danceStyle);

    // Function to extract RGB values from current accent color
    function getAccentRgb() {
        const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--text-accent').trim();
        // Handle hsl format
        const hslMatch = accentColor.match(/hsl\((\d+)\s+(\d+)%\s+(\d+)%\)/);
        if (hslMatch) {
            const h = parseInt(hslMatch[1]);
            // Return an RGB-like value for glow effect (purple-ish default)
            if (h >= 260 && h <= 280) return [124, 58, 237];
            if (h >= 160 && h <= 180) return [13, 148, 136];
            if (h >= 25 && h <= 45) return [194, 65, 12];
            if (h >= 190 && h <= 210) return [14, 116, 144];
            if (h >= 300 && h <= 320) return [157, 23, 77];
            if (h >= 45 && h <= 65) return [245, 158, 11];
            return [124, 58, 237];
        }
        return [124, 58, 237];
    }

    // Dance function called from audio loop
    window.danceToBeat = function (bassValue, trebleValue) {
        // Normalize values (0-255) to impact factors
        const bassFactor = bassValue / 255;      // 0 to 1
        const trebleFactor = trebleValue / 255;  // 0 to 1

        // Calculate intensities with curves for more dramatic effect
        const bassPulseIntensity = 1 + (bassFactor * 0.06);      // max 1.06x scale
        const bassShakeIntensity = bassFactor * 8;                // max 8px movement
        const trebleShakeIntensity = trebleFactor * 6;            // max 6px movement
        const glowIntensity = bassFactor * 35;                    // max 35px glow
        const letterSpacingIntensity = bassFactor * 8;            // max 8px letter spacing
        const knobTwist = (trebleFactor - bassFactor) * 12;       // -12 to +12 degrees

        // Update CSS variables for reactive animations
        document.documentElement.style.setProperty('--bass-scale', bassPulseIntensity);
        document.documentElement.style.setProperty('--bass-impact', bassFactor);
        document.documentElement.style.setProperty('--treble-spark', trebleFactor);
        document.documentElement.style.setProperty('--beat-energy', (bassFactor + trebleFactor) / 2);

        // LEFT PANEL: PULSES WITH BASS
        if (leftPanel) {
            const panelScale = 1 + (bassFactor * 0.012);
            leftPanel.style.transform = `scale(${panelScale})`;
            leftPanel.style.transition = 'transform 0.06s cubic-bezier(0.2, 1.4, 0.4, 1)';
        }

        // RIGHT PANEL: SHAKES WITH TREBLE
        if (rightPanel) {
            const shakeX = Math.sin(Date.now() * 0.04) * trebleShakeIntensity;
            const shakeY = Math.cos(Date.now() * 0.035) * trebleShakeIntensity * 0.7;
            rightPanel.style.transform = `translate(${shakeX * trebleFactor}px, ${shakeY * trebleFactor}px)`;
        }

        // ORB 1 & 2: PULSE AND ROTATE DRAMATICALLY
        if (orbs.length >= 2) {
            const orbScale = 1 + (bassFactor * 0.15);
            const orbRotate = bassFactor * 8;
            orbs[0].style.transform = `scale(${orbScale}) rotate(${orbRotate}deg)`;

            const orb2Scale = 1 + (bassFactor * 0.1);
            const orb2Rotate = -bassFactor * 6;
            orbs[1].style.transform = `scale(${orb2Scale}) rotate(${orb2Rotate}deg)`;

            if (orbs[2]) {
                const orb3Scale = 1 + (trebleFactor * 0.08);
                orbs[2].style.transform = `scale(${orb3Scale})`;
            }
        }

        // LOGO: BOUNCES WITH BASS
        if (logo) {
            const logoScale = 1 + (bassFactor * 0.12);
            logo.style.transform = `scale(${logoScale})`;
        }

        // THEME NAME: LETTER SPACING EXPANDS WITH BASS + GLOW
        if (themeDisplayName) {
            const letterSpacing = letterSpacingIntensity;
            themeDisplayName.style.letterSpacing = `${letterSpacing * 0.8}px`;

            const accentRgb = getAccentRgb();
            const textGlow = bassFactor * 12;
            themeDisplayName.style.textShadow = `0 0 ${textGlow}px rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${bassFactor * 0.7})`;
        }

        // SELECTOR WHEEL: TWISTS WITH TREBLE/BASS DIFFERENCE
        if (selector && !selector.classList.contains('active')) {
            const twist = knobTwist;
            selector.style.transform = `rotate(${twist}deg)`;
        } else if (selector) {
            selector.style.transform = 'rotate(0deg)';
        }

        // KNOB: MICRO-VIBRATION WITH TREBLE
        if (knob) {
            const microVibe = Math.sin(Date.now() * 0.05) * trebleShakeIntensity * 0.5;
            knob.style.transform = `rotate(${microVibe * trebleFactor}deg)`;
        }

        // AUDIO SECTOR: GLOW PULSE
        const audioSector = document.querySelector('.audio-sector');
        if (audioSector) {
            const accentRgb = getAccentRgb();
            audioSector.style.boxShadow = `0 0 ${glowIntensity * 0.6}px rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${bassFactor * 0.5})`;
            audioSector.style.borderColor = `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${0.3 + bassFactor * 0.5})`;
        }

        // FLASH EFFECT ON STRONG BEATS
        if (bassFactor > 0.6) {
            const flashOverlay = document.getElementById('overlay');
            if (flashOverlay && !flashOverlay.classList.contains('beat-flash')) {
                flashOverlay.style.background = `rgba(255, 255, 255, ${bassFactor * 0.15})`;
                flashOverlay.style.animation = 'none';
                flashOverlay.offsetHeight; // force reflow
                flashOverlay.style.animation = 'theme-flash 0.15s ease-out forwards';
            }
        }

        // STATUS INDICATOR PULSE ACCELERATION
        const statusPing = document.querySelector('.status-bar__ping');
        if (statusPing) {
            const pingSpeed = 0.5 + bassFactor * 1.5;
            statusPing.style.animation = `ping ${pingSpeed}s ease-in-out infinite`;
        }
    };

    // Reset all visual elements to original state
    window.resetDanceVisuals = function () {
        if (leftPanel) leftPanel.style.transform = '';
        if (rightPanel) rightPanel.style.transform = '';
        if (logo) logo.style.transform = '';
        if (themeDisplayName) {
            themeDisplayName.style.letterSpacing = '';
            themeDisplayName.style.textShadow = '';
        }
        if (selector) selector.style.transform = '';
        if (knob) knob.style.transform = '';
        if (orbs.length) {
            orbs[0].style.transform = '';
            orbs[1].style.transform = '';
            if (orbs[2]) orbs[2].style.transform = '';
        }
        const audioSector = document.querySelector('.audio-sector');
        if (audioSector) {
            audioSector.style.boxShadow = '';
            audioSector.style.borderColor = '';
        }
        document.documentElement.style.setProperty('--bass-impact', '0');
        document.documentElement.style.setProperty('--treble-spark', '0');
        document.documentElement.style.setProperty('--beat-energy', '0');

        const statusPing = document.querySelector('.status-bar__ping');
        if (statusPing) statusPing.style.animation = '';
    };

    console.log("[Dance Visuals] Initialized — Theme will dance to the beat!");
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDanceVisuals);
} else {
    initDanceVisuals();
}
