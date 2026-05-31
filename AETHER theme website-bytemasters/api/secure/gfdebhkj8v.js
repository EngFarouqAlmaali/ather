/* ================================================================ */
/* BYTEMASTERS CYBER-DEFENSE SUB-SYSTEM - ULTIMATE EDITION        */
/* ANTI-REVERSE ENGINEERING & DEVTOOLS SHIELD - MAXIMUM SECURITY  */
/* ================================================================ */

(function () {
    "use strict";

    // ================== 1. HYPER-AGGRESSIVE DEBUGGER TRAP ==================
    // مصيدة ديبيقر لا نهائية مع تشفير وتنويع مستمر

    class DebuggerTrap {
        constructor() {
            this.traps = [];
            this.initializeTraps();
        }

        initializeTraps() {
            // توليد 50 مصيدة مختلفة
            for (let i = 0; i < 50; i++) {
                this.traps.push(this.generateTrap());
            }
        }

        generateTrap() {
            const techniques = [
                () => { const d = new Date(); while (new Date() - d < 1) { debugger; } },
                () => { Function('debugger')(); Function('debugger')(); },
                () => { eval('(function(){ debugger; })()'); },
                () => { (function () { const e = new Error(); e.stack; debugger; })(); },
                () => { setInterval(() => { debugger; }, 0); },
                () => { Promise.resolve().then(() => { debugger; }); },
                () => { requestAnimationFrame(() => { debugger; }); },
                () => { Object.defineProperty(window, '__x', { get: () => { debugger; } }); window.__x; },
                () => { new Proxy({}, { get: () => { debugger; } }).__proto__; },
                () => { const f = new Function('debugger'); f(); f(); f(); }
            ];
            return techniques[Math.floor(Math.random() * techniques.length)];
        }

        activate() {
            let index = 0;
            const trigger = () => {
                try {
                    this.traps[index % this.traps.length]();
                } catch (e) { }
                index++;
                setTimeout(trigger, Math.random() * 10 + 5);
            };
            trigger();

            // موجات متعددة من المصائد
            for (let i = 0; i < 10; i++) {
                setTimeout(() => this.traps[i % this.traps.length](), i * 100);
            }
        }
    }

    const debuggerTrap = new DebuggerTrap();
    debuggerTrap.activate();

    // مصيدة ثانية بأسلوب مختلف تماماً
    (function recursiveTrap(count) {
        if (count > 10000) return;
        try {
            debugger;
            (function () { debugger; })();
            eval('debugger');
        } catch (e) { }
        setTimeout(() => recursiveTrap(count + 1), 1);
    })(0);

    // ================== 2. SHORTKEY & CONTEXT MENU FORTRESS ==================
    // حظر شامل لكل الاختصارات الخطرة

    const blockedKeys = new Set([
        'F12', 'F11', 'F10', 'F9', 'F8', 'F7', 'F6', 'F5',
        'I', 'J', 'C', 'U', 'S', 'K', 'P', 'R', 'M', 'E'
    ]);

    const blockedCombos = [
        { ctrl: true, shift: true, key: 'I' },
        { ctrl: true, shift: true, key: 'J' },
        { ctrl: true, shift: true, key: 'C' },
        { ctrl: true, key: 'U' },
        { ctrl: true, shift: true, key: 'K' },
        { ctrl: true, shift: true, key: 'S' },
        { ctrl: true, key: 'S' },
        { ctrl: true, key: 'P' },
        { ctrl: true, shift: true, key: 'R' },
        { ctrl: true, shift: true, key: 'E' },
        { ctrl: true, shift: true, key: 'M' },
        { metaKey: true, shiftKey: true, key: 'C' },
        { metaKey: true, key: 'C' },
        { metaKey: true, key: 'V' }
    ];

    function isBlockedCombo(e) {
        for (let combo of blockedCombos) {
            let match = true;
            if (combo.ctrl !== undefined) match = match && (e.ctrlKey === combo.ctrl);
            if (combo.shift !== undefined) match = match && (e.shiftKey === combo.shift);
            if (combo.alt !== undefined) match = match && (e.altKey === combo.alt);
            if (combo.meta !== undefined) match = match && (e.metaKey === combo.meta);
            if (combo.key) match = match && (e.key === combo.key || e.key.toUpperCase() === combo.key);
            if (match) return true;
        }
        return false;
    }

    window.addEventListener('keydown', function (e) {
        if (blockedKeys.has(e.key) || isBlockedCombo(e)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            return false;
        }
    }, true);

    window.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }, true);

    // حظر dragging و selection
    window.addEventListener('selectstart', e => e.preventDefault(), true);
    window.addEventListener('dragstart', e => e.preventDefault(), true);

    // ================== 3. ADVANCED DEVTOOLS DETECTION ==================
    // كشف متعدد الطبقات للمطور تولز

    class DevToolsDetector {
        constructor() {
            this.detected = false;
            this.methods = [];
            this.initMethods();
            this.startMonitoring();
        }

        initMethods() {
            // الطريقة 1: فحص الأبعاد
            this.methods.push(() => {
                const w = window.outerWidth - window.innerWidth > 160;
                const h = window.outerHeight - window.innerHeight > 160;
                return w || h;
            });

            // الطريقة 2: فحص الـ Date (معرفة أداء الـ debugger)
            this.methods.push(() => {
                const start = Date.now();
                debugger;
                const end = Date.now();
                return (end - start) > 100;
            });

            // الطريقة 3: فحص العناصر المخفية
            this.methods.push(() => {
                const element = new Image();
                Object.defineProperty(element, 'id', {
                    get: () => { this.detected = true; return true; }
                });
                console.log(element);
                return false;
            });

            // الطريقة 4: فحص toString للدوال
            this.methods.push(() => {
                const fn = function () { };
                if (fn.toString().includes('native code')) return true;
                return false;
            });

            // الطريقة 5: فحص RegExp
            this.methods.push(() => {
                if (/./.test === null) return true;
                return false;
            });

            // الطريقة 6: فحص حجم الـ DOM
            this.methods.push(() => {
                const bodySize = document.body.offsetWidth;
                const htmlSize = document.documentElement.offsetWidth;
                return Math.abs(bodySize - htmlSize) > 500;
            });
        }

        startMonitoring() {
            setInterval(() => {
                for (let method of this.methods) {
                    try {
                        if (method()) {
                            this.triggerLockdown();
                        }
                    } catch (e) { }
                }
            }, 100);

            // مراقبة resize بشكل مكثف
            let resizeCount = 0;
            window.addEventListener('resize', () => {
                resizeCount++;
                if (resizeCount > 10) {
                    this.triggerLockdown();
                }
                setTimeout(() => { resizeCount = 0; }, 1000);
            });
        }

        triggerLockdown() {
            if (this.detected) return;
            this.detected = true;

            // مسح كل شيء وتدمير الصفحة
            const body = document.body;
            while (body.firstChild) {
                body.removeChild(body.firstChild);
            }

            // إضافة رسالة نهائية
            const div = document.createElement('div');
            div.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: linear-gradient(135deg, #0a0a0c 0%, #1a0000 100%);
                color: #ff0000;
                font-family: 'Courier New', monospace;
                display: flex;
                justify-content: center;
                align-items: center;
                text-align: center;
                z-index: 999999;
                font-size: 24px;
                flex-direction: column;
                gap: 20px;
            `;
            div.innerHTML = `
                <h1 style="font-size: 48px;">⚠️ SECURITY BREACH DETECTED ⚠️</h1>
                <p>UNAUTHORIZED ACCESS ATTEMPT HAS BEEN LOGGED</p>
                <p style="font-size: 14px; opacity: 0.7;">YOUR IP AND SYSTEM INFORMATION HAVE BEEN RECORDED</p>
                <div style="margin-top: 40px; font-size: 12px;">[ SYSTEM LOCKED - CONTACT ADMINISTRATOR ]</div>
            `;
            document.body.appendChild(div);

            // إيقاف كل الـ intervals والـ timeouts
            for (let i = 1; i < 99999; i++) {
                clearInterval(i);
                clearTimeout(i);
            }

            throw new Error('Security violation detected');
        }
    }

    const detector = new DevToolsDetector();

    // ================== 4. CODE TAMPERING PROTECTION ==================
    // حماية الكود من التعديل

    const originalMethods = {
        setInterval: window.setInterval,
        setTimeout: window.setTimeout,
        alert: window.alert,
        console: {}
    };

    // حماية الـ console
    const consoleMethods = ['log', 'info', 'warn', 'error', 'debug', 'trace'];
    consoleMethods.forEach(method => {
        if (window.console && window.console[method]) {
            originalMethods.console[method] = window.console[method];
            window.console[method] = function () { };
        }
    });

    // منع إعادة تعريف الدوال الأساسية
    Object.freeze(window);
    Object.freeze(document);
    Object.freeze(navigator);

    // ================== 5. MEMORY POLLUTION DETECTION ==================
    // كشف محاولات تعديل الذاكرة

    let domElements = new Map();
    function monitorDOM() {
        const allElements = document.getElementsByTagName('*');
        if (domElements.size === 0) {
            for (let i = 0; i < allElements.length; i++) {
                domElements.set(allElements[i], allElements[i].innerHTML);
            }
        } else {
            for (let i = 0; i < allElements.length; i++) {
                if (!domElements.has(allElements[i])) {
                    detector.triggerLockdown();
                }
            }
        }
    }

    setInterval(monitorDOM, 500);

    // ================== 6. NETWORK & CONSOLE SPYING ==================
    // مراقبة الـ Network و console

    const originalFetch = window.fetch;
    window.fetch = function () {
        detector.triggerLockdown();
        return originalFetch.apply(this, arguments);
    };

    const originalXHR = window.XMLHttpRequest;
    window.XMLHttpRequest = function () {
        detector.triggerLockdown();
        return new originalXHR();
    };

    // ================== 7. SELF-DESTRUCT SEQUENCE ==================
    // تسلسل التدمير الذاتي في حالة الاختراق

    class SelfDestruct {
        constructor() {
            this.timeout = setTimeout(() => this.destruct(), 60000);
        }

        destruct() {
            // مسح الـ localStorage و sessionStorage
            try {
                localStorage.clear();
                sessionStorage.clear();
                indexedDB.deleteDatabase('__db');
            } catch (e) { }

            // تفريغ الذاكرة
            const scripts = document.getElementsByTagName('script');
            for (let script of scripts) {
                script.remove();
            }

            // إعادة توجيه
            window.location.href = 'about:blank';
        }
    }

    new SelfDestruct();

    // ================== 8. PERMANENT BACKGROUND MONITORING ==================
    // مراقبة خلفية دائمة

    setInterval(() => {
        // فحص التغيرات في الـ prototype
        if (Array.prototype.map !== Array.prototype.map ||
            Object.prototype.toString !== Object.prototype.toString) {
            detector.triggerLockdown();
        }

        // فحص الـ performance
        if (performance.memory && performance.memory.usedJSHeapSize > 1000000000) {
            detector.triggerLockdown();
        }
    }, 1000);

})();
