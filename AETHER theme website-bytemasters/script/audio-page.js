/* Audio page wiring for AETHER — keeps audio UI separate from index
   Uses global AUDIO_ENGINE and DB helpers defined in script.js and db.js
*/
(function () {
    'use strict';

    function $(id) { return document.getElementById(id); }

    document.addEventListener('DOMContentLoaded', async () => {
        // Ensure audio engine is initialized on first interaction
        document.addEventListener('click', () => AUDIO_ENGINE.init(), { once: true });

        const upload = $('audio-upload');
        const play = $('audio-play-btn');
        const stop = $('audio-stop-btn');
        const prev = $('audio-prev-btn');
        const next = $('audio-next-btn');
        const clear = $('audio-clear-btn');
        const volume = $('audio-volume');
        const loop = $('audio-loop');
        const progress = $('audio-progress');
        const currentName = $('audio-current-name');
        const shuffleBtn = $('audio-shuffle-btn');

        let shuffle = false;

        if (upload) upload.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) AUDIO_ENGINE.handleFileUpload(file);
            setTimeout(() => AUDIO_ENGINE.refreshStoredList && AUDIO_ENGINE.refreshStoredList(), 300);
        });

        if (play) play.addEventListener('click', () => AUDIO_ENGINE.togglePlayback());
        if (stop) stop.addEventListener('click', () => AUDIO_ENGINE.stopAudio());
        if (prev) prev.addEventListener('click', () => AUDIO_ENGINE.playPrevStored());
        if (next) next.addEventListener('click', () => AUDIO_ENGINE.playNextStored());
        if (clear) clear.addEventListener('click', async () => {
            if (confirm('Delete all stored tracks?')) await AUDIO_ENGINE.clearAllStored();
        });

        if (volume) volume.addEventListener('input', (e) => {
            if (AUDIO_ENGINE.audioElement) AUDIO_ENGINE.audioElement.volume = parseFloat(e.target.value);
        });

        if (loop) loop.addEventListener('change', (e) => {
            if (AUDIO_ENGINE.audioElement) AUDIO_ENGINE.audioElement.loop = e.target.checked;
        });

        if (shuffleBtn) shuffleBtn.addEventListener('click', () => {
            shuffle = !shuffle;
            shuffleBtn.classList.toggle('active', shuffle);
        });

        // Progress bar updates and seeking
        if (progress) {
            progress.addEventListener('input', (e) => {
                const pct = parseFloat(e.target.value);
                if (AUDIO_ENGINE.audioElement && AETHER_AUDIO_DURATION) {
                    AUDIO_ENGINE.audioElement.currentTime = (pct / 100) * AETHER_AUDIO_DURATION;
                }
            });
        }

        // Hook audio element timeupdate to update progress
        const observeProgress = () => {
            if (!AUDIO_ENGINE.audioElement) return;
            AUDIO_ENGINE.audioElement.addEventListener('timeupdate', () => {
                const el = AUDIO_ENGINE.audioElement;
                if (!el.duration || isNaN(el.duration) || !progress) return;
                const pct = (el.currentTime / el.duration) * 100;
                progress.value = pct;
                // expose duration globally to allow seeking
                window.AETHER_AUDIO_DURATION = el.duration;
            });
        };

        // Refresh stored list UI on load
        if (AUDIO_ENGINE.refreshStoredList) await AUDIO_ENGINE.refreshStoredList();

        // Observe creation of audio element to attach progress observer
        const origCreate = AUDIO_ENGINE.createAudioElementFromData.bind(AUDIO_ENGINE);
        AUDIO_ENGINE.createAudioElementFromData = function () {
            origCreate();
            observeProgress();
            // show current name
            if (currentName && AUDIO_ENGINE.uploadedAudioData) {
                const name = AUDIO_ENGINE.currentPlayingId || '';
                currentName.textContent = name || '';
            }
        };

        // When stored list updates, expose next/prev/clear buttons
        const origRefresh = AUDIO_ENGINE.refreshStoredList ? AUDIO_ENGINE.refreshStoredList.bind(AUDIO_ENGINE) : null;
        if (origRefresh) {
            AUDIO_ENGINE.refreshStoredList = async function () {
                await origRefresh();
                const list = AUDIO_ENGINE.storedList || [];
                const show = list.length > 0;
                ['audio-prev-btn', 'audio-next-btn', 'audio-clear-btn', 'audio-stop-btn', 'audio-play-btn'].forEach(id => {
                    const el = $(id); if (el) el.hidden = !show && id !== 'audio-play-btn';
                });
                // update current name display
                const cur = AUDIO_ENGINE.currentPlayingId;
                if (currentName) {
                    const rec = AUDIO_ENGINE.storedList.find(s => s.id === cur);
                    currentName.textContent = rec ? rec.name : '';
                }
            };
            // call once to set initial state
            await AUDIO_ENGINE.refreshStoredList();
        }

    });
})();
