/* ==========================================
   INITIALIZATION & LOAD
   ========================================== */
window.addEventListener('DOMContentLoaded', () => {
    // Hide Loader after a slight delay to allow bar animation to complete
    setTimeout(() => {
        const loader = document.getElementById('loader');
        const appContent = document.getElementById('app-content');
        
        loader.style.opacity = '0';
        appContent.classList.remove('fade-in-hidden');
        appContent.classList.add('fade-in-visible');
        
        setTimeout(() => {
            loader.style.display = 'none';
        }, 600);
        
        // Start Canvas Animations
        initCanvas();
        
        // Start countdown
        initCountdown();
        
        // Observe Love Meter
        initLoveMeterObserver();
        
        // Spawn Butterflies
        spawnButterflies();
    }, 2500); // 2.5 seconds loading experience
});

/* ==========================================
   LOFI MUSIC BOX SYNTHESIZER (WEB AUDIO API)
   ========================================== */
let audioCtx = null;
let isPlaying = false;
let scheduleTimeoutId = null;
let nextNoteTime = 0;
let step = 0;

const musicToggle = document.getElementById('music-toggle');
const musicIcon = document.getElementById('music-icon');
const musicText = document.querySelector('.music-text');

musicToggle.addEventListener('click', () => {
    if (!isPlaying) {
        startMusic();
    } else {
        stopMusic();
    }
});

function startMusic() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    isPlaying = true;
    musicIcon.className = 'fas fa-volume-up';
    musicText.textContent = 'Mute Music Box 🎵';
    musicToggle.classList.add('playing');
    
    nextNoteTime = audioCtx.currentTime;
    step = 0;
    playLoop();
}

function stopMusic() {
    isPlaying = false;
    musicIcon.className = 'fas fa-volume-mute';
    musicText.textContent = 'Play Music Box 🎵';
    musicToggle.classList.remove('playing');
    
    if (scheduleTimeoutId) {
        clearTimeout(scheduleTimeoutId);
        scheduleTimeoutId = null;
    }
}

function playLoop() {
    if (!isPlaying) return;
    
    const tempo = 100; // Romantic Lofi BPM
    const beatLength = 60 / tempo;
    const noteLength = beatLength * 0.5; // 8th notes
    
    // Cozy chords progression: Cmaj7 - G6 - Am9 - Fmaj7
    // Arpeggios notes in frequencies (Hz)
    // Cmaj7: C4 (261.63), E4 (329.63), G4 (392.00), B4 (493.88)
    // G6:    B3 (246.94), D4 (293.66), G4 (392.00), E5 (659.25)
    // Am9:   A3 (220.00), C4 (261.63), E4 (329.63), B4 (493.88)
    // Fmaj7: F3 (174.61), A3 (220.00), C4 (261.63), E4 (329.63)
    const chords = [
        [261.63, 329.63, 392.00, 493.88, 392.00, 329.63], // Cmaj7
        [246.94, 293.66, 392.00, 659.25, 392.00, 293.66], // G6
        [220.00, 261.63, 329.63, 493.88, 329.63, 261.63], // Am9
        [174.61, 220.00, 261.63, 329.63, 261.63, 220.00]  // Fmaj7
    ];
    
    // Play notes ahead of current time to avoid stuttering
    while (nextNoteTime < audioCtx.currentTime + 0.15) {
        const chordIdx = Math.floor(step / 6) % chords.length;
        const noteIdx = step % 6;
        const freq = chords[chordIdx][noteIdx];
        
        triggerMusicBoxNote(freq, nextNoteTime, noteLength);
        
        nextNoteTime += noteLength;
        step++;
    }
    
    scheduleTimeoutId = setTimeout(playLoop, 30);
}

function triggerMusicBoxNote(freq, time, duration) {
    if (!audioCtx) return;
    
    // Oscillator 1: Main sine bell
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    
    // Slightly detune to give lofi vibe
    osc.detune.setValueAtTime((Math.random() - 0.5) * 5, time);
    
    // Oscillator 2: Soft triangle tone an octave up for chime brightness
    const osc2 = audioCtx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);
    
    // Gain Nodes (Volume Envelope)
    const gainNode1 = audioCtx.createGain();
    const gainNode2 = audioCtx.createGain();
    
    // Music Box Pluck Envelope (Fast attack, slow decay)
    gainNode1.gain.setValueAtTime(0, time);
    gainNode1.gain.linearRampToValueAtTime(0.2, time + 0.005);
    gainNode1.gain.exponentialRampToValueAtTime(0.001, time + duration * 3.5);
    
    // Triangle chime envelope (quieter and shorter)
    gainNode2.gain.setValueAtTime(0, time);
    gainNode2.gain.linearRampToValueAtTime(0.06, time + 0.005);
    gainNode2.gain.exponentialRampToValueAtTime(0.001, time + duration * 1.5);
    
    // Delay effect node
    const delay = audioCtx.createDelay();
    delay.delayTime.setValueAtTime(duration * 0.75, time);
    
    const delayFeedback = audioCtx.createGain();
    delayFeedback.gain.setValueAtTime(0.3, time); // 30% feedback
    
    // Low-pass Filter for vintage lofi warm sound
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, time); // cuts high click frequencies
    
    // Connections
    osc.connect(gainNode1);
    osc2.connect(gainNode2);
    
    // Mix oscillators together
    gainNode1.connect(filter);
    gainNode2.connect(filter);
    
    // Direct and Delay routes
    filter.connect(audioCtx.destination);
    filter.connect(delay);
    
    delay.connect(delayFeedback);
    delayFeedback.connect(delay); // feedback loop
    delayFeedback.connect(audioCtx.destination);
    
    // Play
    osc.start(time);
    osc2.start(time);
    
    osc.stop(time + duration * 4);
    osc2.stop(time + duration * 2);
}

/* ==========================================
   MOUSE CURSOR HEART TRAILS
   ========================================== */
let lastMouseX = 0;
let lastMouseY = 0;
let mouseDistanceTraveled = 0;

window.addEventListener('mousemove', (e) => {
    // Calculate distance traveled to avoid spawning too many hearts
    const distance = Math.hypot(e.pageX - lastMouseX, e.pageY - lastMouseY);
    mouseDistanceTraveled += distance;
    
    lastMouseX = e.pageX;
    lastMouseY = e.pageY;
    
    if (mouseDistanceTraveled > 25) { // Spawn every 25px
        createHeartTrail(e.pageX, e.pageY);
        mouseDistanceTraveled = 0;
    }
});

function createHeartTrail(x, y) {
    const heart = document.createElement('div');
    heart.className = 'mouse-heart';
    
    // Random size, rotation, and slight drift directions
    const scale = Math.random() * 0.6 + 0.4;
    const rotation = Math.random() * 40 - 20; // degrees
    
    heart.style.left = `${x - 7.5}px`;
    heart.style.top = `${y - 7.5}px`;
    heart.style.transform = `rotate(${45 + rotation}deg) scale(${scale})`;
    
    // Color hues between baby pink and lavender
    const colors = ['#FFD1DC', '#FF7597', '#E86F88', '#E8E5F7'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    heart.style.setProperty('--trail-color', randomColor);
    heart.style.backgroundColor = randomColor;
    
    // Handle pseudo elements colors via JS styles
    const styleSheet = document.createElement('style');
    styleSheet.innerText = `.mouse-heart[style*="${randomColor}"]::before, .mouse-heart[style*="${randomColor}"]::after { background: ${randomColor} !important; }`;
    document.head.appendChild(styleSheet);
    
    document.body.appendChild(heart);
    
    // Clean up from DOM and styles
    setTimeout(() => {
        heart.remove();
        styleSheet.remove();
    }, 1200);
}

/* ==========================================
   CANVAS ANIMATION ENGINE (PETALS & HEARTS)
   ========================================== */
let canvas, ctx;
let particles = [];
const maxParticles = 60;

function initCanvas() {
    canvas = document.getElementById('animation-canvas');
    ctx = canvas.getContext('2d');
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Seed initial rose petals and floating background hearts
    for (let i = 0; i < maxParticles; i++) {
        particles.push(createParticle(true));
    }
    
    // Start animation loop
    animateCanvas();
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function createParticle(randomY = false) {
    const type = Math.random() > 0.4 ? 'petal' : 'heart';
    const x = Math.random() * canvas.width;
    const y = randomY ? Math.random() * canvas.height : -20;
    
    return {
        x: x,
        y: y,
        type: type,
        size: Math.random() * 12 + 8,
        speedY: type === 'petal' ? Math.random() * 1.5 + 0.8 : -(Math.random() * 1.0 + 0.5), // Petals fall, hearts float up
        speedX: Math.random() * 1.0 - 0.5,
        swingRange: Math.random() * 30 + 10,
        swingSpeed: Math.random() * 0.02 + 0.01,
        swingOffset: Math.random() * 100,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() * 1 - 0.5) * 1.5,
        opacity: Math.random() * 0.5 + 0.3,
        color: type === 'petal' 
            ? `rgba(${255 - Math.floor(Math.random() * 20)}, ${117 + Math.floor(Math.random() * 40)}, ${151 + Math.floor(Math.random() * 20)}, `
            : `rgba(232, 111, 136, ` // lavender/rose rose tone
    };
}

function drawPetal(ctx, x, y, size, rotation, opacity, colorStr) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.beginPath();
    // Beautiful petal curved geometry
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-size, -size/2, -size, size, 0, size * 1.5);
    ctx.bezierCurveTo(size, size, size, -size/2, 0, 0);
    ctx.fillStyle = colorStr + opacity + ')';
    ctx.fill();
    ctx.restore();
}

function drawHeart(ctx, x, y, size, opacity, colorStr) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    const d = size;
    ctx.moveTo(0, 0);
    // Standard cubic bezier heart coordinates
    ctx.bezierCurveTo(-d/2, -d/2, -d, -d/3, -d, d/3);
    ctx.bezierCurveTo(-d, d, -d/4, d*1.3, 0, d*1.8);
    ctx.bezierCurveTo(d/4, d*1.3, d, d, d, d/3);
    ctx.bezierCurveTo(d, -d/3, d/2, -d/2, 0, 0);
    ctx.fillStyle = colorStr + opacity + ')';
    ctx.fill();
    ctx.restore();
}

// Confetti burst elements array
let confettiParticles = [];

function createConfettiBurst() {
    const colors = ['#FFD1DC', '#FF7597', '#E86F88', '#E8E5F7', '#D4AF37', '#FFFDF9'];
    // Spawn 150 particles from center/bottom coordinates
    for (let i = 0; i < 150; i++) {
        confettiParticles.push({
            x: canvas.width / 2,
            y: canvas.height * 0.8,
            vx: (Math.random() - 0.5) * 20,
            vy: -Math.random() * 15 - 5,
            size: Math.random() * 8 + 6,
            color: colors[Math.floor(Math.random() * colors.length)],
            rotation: Math.random() * 360,
            rotationSpeed: Math.random() * 10 - 5,
            opacity: 1,
            decay: Math.random() * 0.015 + 0.01
        });
    }
}

function animateCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw standard background elements
    particles.forEach((p, index) => {
        p.y += p.speedY;
        // Swing movement logic using sine waves
        p.swingOffset += p.swingSpeed;
        const currentX = p.x + Math.sin(p.swingOffset) * p.swingRange * 0.05;
        p.rotation += p.rotationSpeed;
        
        if (p.type === 'petal') {
            drawPetal(ctx, currentX, p.y, p.size, p.rotation, p.opacity, p.color);
            // If falls past bottom, reset to top
            if (p.y > canvas.height + 20) {
                particles[index] = createParticle(false);
            }
        } else {
            drawHeart(ctx, currentX, p.y, p.size, p.opacity, p.color);
            // If floats past top, reset to bottom
            if (p.y < -20) {
                particles[index] = createParticle(false);
                particles[index].y = canvas.height + 20; // position at bottom
            }
        }
    });

    // Draw and update confetti particles
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const cp = confettiParticles[i];
        cp.x += cp.vx;
        cp.y += cp.vy;
        cp.vy += 0.4; // gravity effect
        cp.vx *= 0.98; // air resistance
        cp.rotation += cp.rotationSpeed;
        cp.opacity -= cp.decay;
        
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(cp.rotation * Math.PI / 180);
        ctx.fillStyle = cp.color;
        ctx.globalAlpha = Math.max(0, cp.opacity);
        ctx.fillRect(-cp.size/2, -cp.size/2, cp.size, cp.size);
        ctx.restore();
        
        if (cp.opacity <= 0 || cp.y > canvas.height + 20) {
            confettiParticles.splice(i, 1);
        }
    }
    
    requestAnimationFrame(animateCanvas);
}

/* ==========================================
   LOVE METER LOGIC
   ========================================== */
function initLoveMeterObserver() {
    const target = document.querySelector('.love-meter-card');
    const fillBar = document.getElementById('love-meter-fill');
    const percentText = document.getElementById('love-meter-percentage');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Animate CSS width of bar
                fillBar.style.width = '100%';
                
                // Count up to 1,000,000%
                animateValue(percentText, 0, 1000000, 2500); // 2.5s duration
                
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });
    
    observer.observe(target);
}

function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        
        // Easing curve (ease-out cubic)
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        const currentVal = Math.floor(easeProgress * (end - start) + start);
        
        obj.textContent = currentVal.toLocaleString() + '%';
        
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

/* ==========================================
   COUNTDOWN TIMER
   ========================================== */
function initCountdown() {
    // Let's set the disagreement date dynamically to: 1 Day, 5 Hours, 30 Mins, and 12 Secs ago relative to now.
    // This creates an realistic elapsed ticker, showing how long the apology website is ticking.
    const apologyStartOffset = (1 * 24 * 60 * 60 * 1000) + (5 * 60 * 60 * 1000) + (30 * 60 * 1000) + (12 * 1000);
    const startDate = new Date(Date.now() - apologyStartOffset);
    
    function updateTimer() {
        const difference = Date.now() - startDate;
        
        const d = Math.floor(difference / (1000 * 60 * 60 * 24));
        const h = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((difference % (1000 * 60)) / 1000);
        
        document.getElementById('days').textContent = d.toString().padStart(2, '0');
        document.getElementById('hours').textContent = h.toString().padStart(2, '0');
        document.getElementById('minutes').textContent = m.toString().padStart(2, '0');
        document.getElementById('seconds').textContent = s.toString().padStart(2, '0');
    }
    
    updateTimer();
    setInterval(updateTimer, 1000);
}

/* ==========================================
   INTERACTIVE BUTTONS & CELEBRATION MODAL
   ========================================== */
const btnForgive = document.getElementById('btn-forgive');
const btnHug = document.getElementById('btn-hug');
const btnSmile = document.getElementById('btn-smile');
const celebrationModal = document.getElementById('celebration-modal');
const modalClose = document.getElementById('modal-close');
const btnModalDone = document.getElementById('btn-modal-done');
const modalMessageText = document.querySelector('.modal-message');

// Modal launch helper
function showCelebrationModal(message) {
    modalMessageText.textContent = message;
    celebrationModal.classList.add('active');
    
    // Launch Confetti!
    createConfettiBurst();
    
    // Launch additional mini floating hearts in modal content
    triggerModalHearts();
}

// Attach event listeners
btnForgive.addEventListener('click', () => {
    showCelebrationModal("Yay! Thank you for giving me another chance. I promise I'll do better, control my anger, and love you more and more each day! 🥰");
});

btnHug.addEventListener('click', () => {
    showCelebrationModal("Yay! Sending you a giant warm virtual hug! I can't wait to wrap my arms around you in person. Hug accepted! 🤗❤️");
});

btnSmile.addEventListener('click', () => {
    showCelebrationModal("Yay! That gorgeous smile of yours is the absolute center of my universe. Thank you for smiling, Janvi! 😊✨");
});

// Close modal handlers
function closeModal() {
    celebrationModal.classList.remove('active');
}

modalClose.addEventListener('click', closeModal);
btnModalDone.addEventListener('click', closeModal);
celebrationModal.addEventListener('click', (e) => {
    if (e.target === celebrationModal) closeModal();
});

// Spawn floating hearts from inside the modal when it pops up
function triggerModalHearts() {
    const modalHeartsContainer = document.querySelector('.modal-hearts-flying');
    modalHeartsContainer.innerHTML = ''; // clear old ones
    
    for (let i = 0; i < 15; i++) {
        const heart = document.createElement('span');
        heart.innerHTML = '💖';
        heart.style.position = 'absolute';
        heart.style.fontSize = `${Math.random() * 20 + 15}px`;
        heart.style.left = `${Math.random() * 80 + 10}%`;
        heart.style.top = `${Math.random() * 80 + 10}%`;
        heart.style.opacity = '0';
        heart.style.transform = `translateY(0) scale(${Math.random() * 0.4 + 0.8})`;
        
        // Custom keyframe movement injected via JS
        heart.animate([
            { transform: 'translateY(0) scale(0.8)', opacity: 0 },
            { opacity: 0.8, offset: 0.2 },
            { transform: `translateY(-120px) translateX(${(Math.random() - 0.5) * 80}px) scale(1.2)`, opacity: 0 }
        ], {
            duration: Math.random() * 2000 + 1500,
            easing: 'ease-out',
            fill: 'forwards',
            delay: Math.random() * 300
        });
        
        modalHeartsContainer.appendChild(heart);
    }
}

/* ==========================================
   SPAWN BUTTERFLIES
   ========================================== */
function spawnButterflies() {
    // Create 3 butterflies that fly asynchronously at different times
    const butterflyData = [
        { delay: '0s', duration: '18s' },
        { delay: '6s', duration: '22s' },
        { delay: '12s', duration: '25s' }
    ];
    
    butterflyData.forEach(data => {
        const b = document.createElement('div');
        b.className = 'butterfly';
        b.style.animationDelay = data.delay;
        b.style.animationDuration = data.duration;
        document.body.appendChild(b);
    });
}
