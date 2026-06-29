// modes.js - Mode system, psi particles, and mode switching logic
import * as THREE from 'three';
import { setStreamsActive, updateStreamColors, setStreamSpeed, getStreamSpeed } from './energyStreams.js';

// Mode configuration
export const MODES = {
    none: {
        name: 'No Mode',
        colors: { primary: 0xffffff, secondary: 0xffffff },
        intensity: 0
    },
    survival: {
        name: 'Survival',
        colors: { primary: 0xff1a1a, secondary: 0xcc0000 },  // More vivid, saturated red
        intensity: 1.0
    },
    sensuality: {
        name: 'Sensuality',
        colors: { primary: 0xff69b4, secondary: 0xff8c00 },
        intensity: 0.9
    },
    science: {
        name: 'Science',
        colors: { primary: 0x00bfff, secondary: 0x1e90ff },
        intensity: 1.1
    },
    spirituality: {
        name: 'Spirituality',
        colors: { primary: 0xffff00, secondary: 0xffffff },
        intensity: 1.2
    },
    soul: {
        name: 'Soul',
        colors: { primary: 0x9370db, secondary: 0x4b0082 },
        intensity: 0.95
    }
};

// Pillar positions (matching placement.js configuration)
const PILLAR_POSITIONS = [
    { angle: Math.PI / 4, distance: 181.42, height: 69 },
    { angle: 3 * Math.PI / 4, distance: 181.42, height: 69 },
    { angle: 5 * Math.PI / 4, distance: 181.42, height: 69 },
    { angle: 7 * Math.PI / 4, distance: 181.42, height: 69 }
];

const CAPSTONE_POSITION = { x: 0, y: 101, z: 0 };

// Current mode state
let currentMode = 'none';

/**
 * Creates a psi particle system at the specified position
 * @param {THREE.Vector3} position - Position to emit particles from
 * @param {number} colorPrimary - Primary color hex
 * @param {number} colorSecondary - Secondary color hex
 * @param {number} count - Number of particles
 * @returns {THREE.Points} Particle system
 */
export function createPsiParticleSystem(position, colorPrimary, colorSecondary, count = 200) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const lifetimes = new Float32Array(count);

    const color1 = new THREE.Color(colorPrimary);
    const color2 = new THREE.Color(colorSecondary);

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;

        // Start particles in a small sphere around the emitter
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * 3;

        positions[i3] = position.x + r * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = position.y + r * Math.sin(phi) * Math.sin(theta);
        positions[i3 + 2] = position.z + r * Math.cos(phi);

        // Slow upward and outward velocity
        velocities[i3] = (Math.random() - 0.5) * 0.5;
        velocities[i3 + 1] = Math.random() * 0.3 + 0.2; // Upward bias
        velocities[i3 + 2] = (Math.random() - 0.5) * 0.5;

        // Mix colors
        const mixColor = color1.clone().lerp(color2, Math.random());
        colors[i3] = mixColor.r;
        colors[i3 + 1] = mixColor.g;
        colors[i3 + 2] = mixColor.b;

        sizes[i] = Math.random() * 2 + 1;
        lifetimes[i] = Math.random();
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
        size: 3,
        vertexColors: true,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        sizeAttenuation: true,
        fog: false // Disable fog for particles (performance)
    });

    const particles = new THREE.Points(geometry, material);
    particles.userData = {
        velocities,
        lifetimes,
        basePosition: position.clone(),
        colorPrimary,
        colorSecondary,
        active: false
    };

    return particles;
}

/**
 * Updates psi particle positions and lifetimes
 * @param {THREE.Points} particles - Particle system to update
 * @param {number} delta - Time delta in seconds
 */
export function updatePsiParticles(particles, delta) {
    if (!particles || !particles.userData.active || !particles.visible) return;

    const positions = particles.geometry.attributes.position.array;
    const velocities = particles.userData.velocities;
    const lifetimes = particles.userData.lifetimes;
    const basePos = particles.userData.basePosition;

    // Cap delta to prevent large jumps on tab switches
    const cappedDelta = Math.min(delta, 0.1);

    for (let i = 0; i < positions.length / 3; i++) {
        const i3 = i * 3;

        // Update position
        positions[i3] += velocities[i3] * cappedDelta * 60;
        positions[i3 + 1] += velocities[i3 + 1] * cappedDelta * 60;
        positions[i3 + 2] += velocities[i3 + 2] * cappedDelta * 60;

        // Update lifetime
        lifetimes[i] += cappedDelta * 0.3;

        // Reset particle if lifetime exceeded
        if (lifetimes[i] > 1) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const r = Math.random() * 3;

            positions[i3] = basePos.x + r * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = basePos.y + r * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = basePos.z + r * Math.cos(phi);

            velocities[i3] = (Math.random() - 0.5) * 0.5;
            velocities[i3 + 1] = Math.random() * 0.3 + 0.2;
            velocities[i3 + 2] = (Math.random() - 0.5) * 0.5;

            lifetimes[i] = 0;
        }
    }

    particles.geometry.attributes.position.needsUpdate = true;
}

/**
 * Updates particle colors to match new mode
 * @param {THREE.Points} particles - Particle system to update
 * @param {number} colorPrimary - New primary color
 * @param {number} colorSecondary - New secondary color
 */
function updateParticleColors(particles, colorPrimary, colorSecondary) {
    const colors = particles.geometry.attributes.color.array;
    const color1 = new THREE.Color(colorPrimary);
    const color2 = new THREE.Color(colorSecondary);

    for (let i = 0; i < colors.length / 3; i++) {
        const mixColor = color1.clone().lerp(color2, Math.random());
        colors[i * 3] = mixColor.r;
        colors[i * 3 + 1] = mixColor.g;
        colors[i * 3 + 2] = mixColor.b;
    }

    particles.geometry.attributes.color.needsUpdate = true;
    particles.userData.colorPrimary = colorPrimary;
    particles.userData.colorSecondary = colorSecondary;
}

/**
 * Switches to a new energy mode
 * @param {string} mode - Mode key from MODES
 * @param {Object} lights - Object containing capstoneLight and pillarLights
 * @param {Object} particles - Object containing capstone and pillars particle arrays
 */
export function switchMode(mode, lights, particles) {
    currentMode = mode;
    const config = MODES[mode];

    // Update UI
    document.querySelectorAll('.mode-option').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.mode === mode);
    });

    if (mode === 'none') {
        // Turn off all mode effects
        lights.capstoneLight.intensity = 0;
        lights.pillarLights.forEach(light => light.intensity = 0);

        // Capstone and pillar particles removed - energy streams handle all visual effects now

        // Deactivate energy streams
        setStreamsActive(false);
    } else {
        // Activate mode effects
        const intensity = config.intensity * 15;
        lights.capstoneLight.color.setHex(config.colors.primary);
        lights.capstoneLight.intensity = intensity;

        lights.pillarLights.forEach(light => {
            light.color.setHex(config.colors.secondary);
            light.intensity = intensity * 0.7;
        });

        // Capstone and pillar particles removed - energy streams handle all visual effects now

        // Activate and update energy streams
        setStreamsActive(true);
        updateStreamColors(config.colors.primary, config.colors.secondary);
    }
}

/**
 * Initializes the mode selector UI and event handlers
 * @param {Object} lights - Object containing capstoneLight and pillarLights
 * @param {Object} particles - Object containing capstone and pillars particle arrays
 * @param {Function} resetCamera - Function to reset camera position
 */
export function initModeSelector(lights, particles, resetCamera) {
    const modeButton = document.getElementById('modeButton');
    const modeMenu = document.getElementById('modeMenu');

    if (!modeButton || !modeMenu) {
        console.error('Mode selector UI elements not found');
        return;
    }

    // Toggle menu on button click
    modeButton.addEventListener('click', (e) => {
        e.stopPropagation();
        modeMenu.classList.toggle('active');
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!modeMenu.contains(e.target) && e.target !== modeButton) {
            modeMenu.classList.remove('active');
        }
    });

    // Mode option click handlers
    document.querySelectorAll('.mode-option').forEach(option => {
        option.addEventListener('click', () => {
            const mode = option.dataset.mode;
            switchMode(mode, lights, particles);
            modeMenu.classList.remove('active');
        });
    });

    // Speed slider handler
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');

    if (speedSlider && speedValue) {
        // Initialize display
        speedValue.textContent = `${Math.round(getStreamSpeed() * 100)}%`;
        speedSlider.value = getStreamSpeed() * 100;

        speedSlider.addEventListener('input', (e) => {
            const percent = parseInt(e.target.value);
            const speed = percent / 100; // Convert to 0-1 range
            setStreamSpeed(speed);
            speedValue.textContent = `${percent}%`;
        });

        // Prevent menu from closing when interacting with slider
        speedSlider.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    }

    // Reset camera button handler
    const resetCameraBtn = document.getElementById('resetCameraBtn');
    if (resetCameraBtn && resetCamera) {
        resetCameraBtn.addEventListener('click', () => {
            resetCamera();
            modeMenu.classList.remove('active');
        });
    }

    // Keyboard hotkeys 1-6 for mode switching
    const modeKeys = {
        '1': 'none',
        '2': 'survival',
        '3': 'sensuality',
        '4': 'science',
        '5': 'spirituality',
        '6': 'soul'
    };

    document.addEventListener('keydown', (e) => {
        // Ignore if user is typing in an input field
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }

        const mode = modeKeys[e.key];
        if (mode) {
            switchMode(mode, lights, particles);
            modeMenu.classList.remove('active');
        }
    });
}

/**
 * Creates all psi particle systems for the scene
 * @param {THREE.Scene} scene - Three.js scene to add particles to
 * @returns {Object} Object containing capstone and pillars particle arrays
 */
export function createAllPsiParticles(scene) {
    // All particles removed - energy streams now handle all visual effects
    const particles = {
        capstone: null,
        pillars: []
    };

    return particles;
}

/**
 * Updates all active psi particle systems
 * @param {Object} particles - Object containing capstone and pillars particle arrays
 * @param {number} delta - Time delta in seconds
 */
export function updateAllPsiParticles(particles, delta) {
    updatePsiParticles(particles.capstone, delta);
    particles.pillars.forEach(p => updatePsiParticles(p, delta));
}

export { currentMode };
