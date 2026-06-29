// energyStreams.js - Bidirectional psi energy stream system
// Creates a "cosmic internet router" effect with energy flowing between sky, capstone, pillars, and ground
import * as THREE from 'three';

// Stream configuration
const SKY_HEIGHT = 1333;
const CAPSTONE_Y = 101;
const GROUND_INTEGRATION_Y = -15; // Below lowest chakra, inside pyramid base
const PARTICLES_PER_STREAM = 60;
const COSMIC_PARTICLES = 210; // 120 + 75% = 210 particles for sky link streams

// Pillar positions (matching placement.js)
const PILLAR_ANGLES = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
const PILLAR_DISTANCE = 181.42;
const PILLAR_CRYSTAL_Y = 73; // 60 + groundHeight(~0) + 9 + 4
const PILLAR_CRYSTAL_CENTER_Y = 69; // 60 + groundHeight(~0) + 9 (crystal center)
const PILLAR_BASE_Y = 1; // Yellow base Y position (groundHeight + 1)
const PILLAR_BASE_RADIUS = 12; // Match pillar base width for stream radius
const CRYSTAL_RADIUS = 8; // Octahedron radius - corners are at this distance from center

// Stream state
let streamSpeed = 0.1; // 10% default - very slow for passive viewing
let streamsActive = false;
let allStreams = [];
let glowSpheres = {
    capstone: null,
    pillars: [],
    cosmic: null,      // Sky integration point
    ground: null       // Ground integration point
};

// Current colors (updated by mode)
let currentPrimaryColor = 0xffffff;
let currentSecondaryColor = 0xffffff;

/**
 * Creates a single energy stream between two points
 * Divine psi data aesthetic: mostly straight with subtle sacred geometry modulation
 * @param {THREE.Vector3} start - Start position
 * @param {THREE.Vector3} end - End position
 * @param {number} colorPrimary - Primary color hex
 * @param {number} colorSecondary - Secondary color hex
 * @param {number} count - Particle count
 * @param {string} streamType - Type identifier for the stream
 * @param {number} streamRadius - Radius of the stream tube (default 3)
 * @returns {THREE.Points} Particle stream
 */
function createEnergyStream(start, end, colorPrimary, colorSecondary, count, streamType, streamRadius = 3) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const progress = new Float32Array(count); // 0-1 position along path
    const laneIndex = new Float32Array(count); // Which "lane" the particle travels in

    const color1 = new THREE.Color(colorPrimary);
    const color2 = new THREE.Color(colorSecondary);

    // Direction and path info
    const direction = new THREE.Vector3().subVectors(end, start);
    const pathLength = direction.length();

    // Calculate perpendicular vectors for lane offsets
    const up = new THREE.Vector3(0, 1, 0);
    let perpX = new THREE.Vector3().crossVectors(direction, up).normalize();
    let perpZ = new THREE.Vector3().crossVectors(direction, perpX).normalize();

    // Handle vertical streams (where direction is parallel to up)
    if (perpX.length() < 0.1) {
        perpX = new THREE.Vector3(1, 0, 0);
        perpZ = new THREE.Vector3(0, 0, 1);
    }

    for (let i = 0; i < count; i++) {
        // Distribute particles along the path with random initial positions
        progress[i] = Math.random();

        // Assign to a lane (0-5) for mechanical/structured appearance
        // Divine geometry: 6 lanes arranged in hexagonal pattern
        const lane = i % 6;
        laneIndex[i] = lane;

        const t = progress[i];
        const basePos = new THREE.Vector3().lerpVectors(start, end, t);

        // Mechanical lane offsets - particles travel in fixed lanes
        // Creates a structured, data-stream appearance
        const laneAngle = (lane / 6) * Math.PI * 2;
        const laneRadius = streamRadius * 0.6; // Keep lanes within stream radius

        // Very subtle oscillation for divine energy feel (not random, but harmonic)
        const harmonicPulse = Math.sin(t * Math.PI * 4 + lane) * 0.15;
        const effectiveRadius = laneRadius * (1 + harmonicPulse);

        const offsetX = Math.cos(laneAngle) * effectiveRadius;
        const offsetZ = Math.sin(laneAngle) * effectiveRadius;

        const i3 = i * 3;
        positions[i3] = basePos.x + perpX.x * offsetX + perpZ.x * offsetZ;
        positions[i3 + 1] = basePos.y + perpX.y * offsetX + perpZ.y * offsetZ;
        positions[i3 + 2] = basePos.z + perpX.z * offsetX + perpZ.z * offsetZ;

        // Color gradient along path with slight lane variation for depth
        const laneColorShift = lane / 12; // Subtle color variation per lane
        const mixColor = color1.clone().lerp(color2, t + laneColorShift * 0.2);
        colors[i3] = mixColor.r;
        colors[i3 + 1] = mixColor.g;
        colors[i3 + 2] = mixColor.b;

        // Size: consistent for mechanical look, slight pulse for divine energy
        sizes[i] = 2.0 + Math.sin(t * Math.PI * 2) * 0.5;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
        size: 2.3,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
        fog: false
    });

    const particles = new THREE.Points(geometry, material);
    particles.userData = {
        start: start.clone(),
        end: end.clone(),
        progress,
        pathLength,
        streamType,
        colorPrimary,
        colorSecondary,
        streamRadius,
        laneIndex,
        perpX: perpX.clone(),
        perpZ: perpZ.clone()
    };
    particles.visible = false;

    return particles;
}

/**
 * Updates particle positions along their paths
 * Divine psi data: particles travel in fixed lanes with subtle harmonic modulation
 * @param {THREE.Points} stream - The stream to update
 * @param {number} delta - Time delta
 * @param {number} speedMultiplier - Speed multiplier for syncing stream groups
 */
function updateStream(stream, delta, speedMultiplier = 1.0) {
    if (!stream || !stream.visible) return;

    const positions = stream.geometry.attributes.position.array;
    const progress = stream.userData.progress;
    const start = stream.userData.start;
    const end = stream.userData.end;
    const streamRadius = stream.userData.streamRadius || 3;
    const laneIndex = stream.userData.laneIndex;
    const perpX = stream.userData.perpX;
    const perpZ = stream.userData.perpZ;

    // Cap delta for tab switching
    const cappedDelta = Math.min(delta, 0.1);

    // Speed factor: reduced to 1/10 of previous (0.008 instead of 0.08)
    const speedFactor = 0.008 * streamSpeed * speedMultiplier * cappedDelta * 60;

    // Time-based phase for synchronized pulsing across all particles
    const globalTime = Date.now() * 0.001;

    for (let i = 0; i < progress.length; i++) {
        // Update progress along path
        progress[i] += speedFactor;

        // Wrap around when reaching end
        if (progress[i] > 1) {
            progress[i] = progress[i] - 1;
        }

        const t = progress[i];
        const lane = laneIndex[i];
        const basePos = new THREE.Vector3().lerpVectors(start, end, t);

        // Mechanical lane offsets - particles stay in their lanes
        const laneAngle = (lane / 6) * Math.PI * 2;
        const laneRadius = streamRadius * 0.6;

        // Very subtle harmonic pulse synchronized with global time
        // Creates "breathing" effect without chaotic movement
        const harmonicPulse = Math.sin(globalTime * 0.5 + t * Math.PI * 4 + lane) * 0.12;
        const effectiveRadius = laneRadius * (1 + harmonicPulse);

        const offsetX = Math.cos(laneAngle) * effectiveRadius;
        const offsetZ = Math.sin(laneAngle) * effectiveRadius;

        const i3 = i * 3;

        // Ground streams move in straight lines (no lane offset)
        const streamType = stream.userData.streamType;
        if (streamType === 'ground_up' || streamType === 'ground_down') {
            positions[i3] = basePos.x;
            positions[i3 + 1] = basePos.y;
            positions[i3 + 2] = basePos.z;
        } else {
            positions[i3] = basePos.x + perpX.x * offsetX + perpZ.x * offsetZ;
            positions[i3 + 1] = basePos.y + perpX.y * offsetX + perpZ.y * offsetZ;
            positions[i3 + 2] = basePos.z + perpX.z * offsetX + perpZ.z * offsetZ;
        }
    }

    stream.geometry.attributes.position.needsUpdate = true;
}

/**
 * Creates all bidirectional energy streams
 * Divine psi data network: cosmic router with structured energy lanes
 * @param {THREE.Scene} scene - The scene to add streams to
 * @returns {Array} Array of all stream objects
 */
export function createAllEnergyStreams(scene) {
    allStreams = [];
    const capstonePos = new THREE.Vector3(0, CAPSTONE_Y, 0);
    const skyPos = new THREE.Vector3(0, SKY_HEIGHT, 0);

    // Stream radii - tighter for mechanical/data appearance
    const cosmicRadius = 6; // Central cosmic beam - tighter
    const gridStreamRadius = 8; // Capstone-pillar grid streams

    // 1. Cosmic streams (sky <-> capstone) - bidirectional, increased density
    // Download: Sky -> Capstone (synced with capstone->pillar streams)
    const cosmicDown = createEnergyStream(
        skyPos, capstonePos,
        currentPrimaryColor, currentSecondaryColor,
        COSMIC_PARTICLES, 'cosmic_down', cosmicRadius
    );
    scene.add(cosmicDown);
    allStreams.push(cosmicDown);

    // Upload: Capstone -> Sky (synced with pillar->capstone streams)
    const cosmicUp = createEnergyStream(
        capstonePos, skyPos,
        currentSecondaryColor, currentPrimaryColor,
        COSMIC_PARTICLES, 'cosmic_up', cosmicRadius
    );
    scene.add(cosmicUp);
    allStreams.push(cosmicUp);

    // 2. Distribution streams (capstone <-> pillars) and grounding (pillars <-> ground)
    for (let i = 0; i < 4; i++) {
        const angle = PILLAR_ANGLES[i];
        const x = Math.cos(angle) * PILLAR_DISTANCE;
        const z = Math.sin(angle) * PILLAR_DISTANCE;
        const pillarPos = new THREE.Vector3(x, PILLAR_CRYSTAL_Y, z);

        // Distribution Out: Capstone -> Pillar (synced with cosmic_down)
        const distOut = createEnergyStream(
            capstonePos, pillarPos,
            currentPrimaryColor, currentSecondaryColor,
            PARTICLES_PER_STREAM, 'dist_out', gridStreamRadius
        );
        scene.add(distOut);
        allStreams.push(distOut);

        // Distribution In: Pillar -> Capstone (synced with ground_up)
        const distIn = createEnergyStream(
            pillarPos, capstonePos,
            currentSecondaryColor, currentPrimaryColor,
            PARTICLES_PER_STREAM, 'dist_in', gridStreamRadius
        );
        scene.add(distIn);
        allStreams.push(distIn);

        // Create 4 streams per pillar from crystal corners to yellow base
        // Octahedron has 4 equatorial corners at 0, 90, 180, 270 degrees
        const cornerAngles = [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2];
        const particlesPerCornerStream = Math.floor(PARTICLES_PER_STREAM / 4) * 2; // Split particles among 4 streams, x2 for bidirectional

        for (let c = 0; c < 4; c++) {
            const cornerAngle = cornerAngles[c];
            // Crystal corner position (at equator of octahedron)
            const cornerX = x + Math.cos(cornerAngle) * CRYSTAL_RADIUS;
            const cornerZ = z + Math.sin(cornerAngle) * CRYSTAL_RADIUS;
            const crystalCornerPos = new THREE.Vector3(cornerX, PILLAR_CRYSTAL_CENTER_Y, cornerZ);

            // Yellow base edge position (matching corner direction)
            const baseX = x + Math.cos(cornerAngle) * (PILLAR_BASE_RADIUS * 0.8);
            const baseZ = z + Math.sin(cornerAngle) * (PILLAR_BASE_RADIUS * 0.8);
            const basePos = new THREE.Vector3(baseX, PILLAR_BASE_Y, baseZ);

            // Grounding Down: Crystal corner -> Base (synced with dist_in / pillar->capstone)
            const groundDown = createEnergyStream(
                crystalCornerPos, basePos,
                currentSecondaryColor, currentPrimaryColor,
                particlesPerCornerStream, 'ground_down', 1 // Thin stream radius
            );
            scene.add(groundDown);
            allStreams.push(groundDown);

            // Grounding Up: Base -> Crystal corner (synced with dist_out / capstone->pillar)
            const groundUp = createEnergyStream(
                basePos, crystalCornerPos,
                currentPrimaryColor, currentSecondaryColor,
                particlesPerCornerStream, 'ground_up', 1 // Thin stream radius
            );
            scene.add(groundUp);
            allStreams.push(groundUp);
        }
    }

    return allStreams;
}

/**
 * Creates mode-specific glow spheres for capstone, pillars, and integration points
 * @param {THREE.Scene} scene - The scene to add glows to
 */
export function createGlowSpheres(scene) {
    // Capstone glow sphere
    const capstoneGlowGeometry = new THREE.SphereGeometry(25, 32, 32);
    const capstoneGlowMaterial = new THREE.MeshBasicMaterial({
        color: currentPrimaryColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide
    });
    glowSpheres.capstone = new THREE.Mesh(capstoneGlowGeometry, capstoneGlowMaterial);
    glowSpheres.capstone.position.set(0, CAPSTONE_Y, 0);
    scene.add(glowSpheres.capstone);

    // Cosmic integration point - where sky stream ends (larger, more ethereal)
    const cosmicGlowGeometry = new THREE.SphereGeometry(35, 32, 32);
    const cosmicGlowMaterial = new THREE.MeshBasicMaterial({
        color: currentPrimaryColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide
    });
    glowSpheres.cosmic = new THREE.Mesh(cosmicGlowGeometry, cosmicGlowMaterial);
    glowSpheres.cosmic.position.set(0, SKY_HEIGHT, 0);
    scene.add(glowSpheres.cosmic);

    // Ground integration point - below lowest chakra
    const groundGlowGeometry = new THREE.SphereGeometry(22, 24, 24);
    const groundGlowMaterial = new THREE.MeshBasicMaterial({
        color: currentSecondaryColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide
    });
    glowSpheres.ground = new THREE.Mesh(groundGlowGeometry, groundGlowMaterial);
    glowSpheres.ground.position.set(0, GROUND_INTEGRATION_Y, 0);
    scene.add(glowSpheres.ground);

    // Pillar glow spheres - larger and more visible
    for (let i = 0; i < 4; i++) {
        const angle = PILLAR_ANGLES[i];
        const x = Math.cos(angle) * PILLAR_DISTANCE;
        const z = Math.sin(angle) * PILLAR_DISTANCE;

        // Increased size to 20 units (from 15) for better visibility
        const pillarGlowGeometry = new THREE.SphereGeometry(20, 24, 24);
        const pillarGlowMaterial = new THREE.MeshBasicMaterial({
            color: currentSecondaryColor,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.BackSide
        });
        const pillarGlow = new THREE.Mesh(pillarGlowGeometry, pillarGlowMaterial);
        pillarGlow.position.set(x, PILLAR_CRYSTAL_Y, z);
        scene.add(pillarGlow);
        glowSpheres.pillars.push(pillarGlow);
    }
}

/**
 * Updates all energy streams with synced speeds
 * Stream sync groups:
 * - Group A (downward flow): cosmic_down, dist_out (capstone->pillar), ground_up
 * - Group B (upward flow): cosmic_up, dist_in (pillar->capstone), ground_down
 * @param {number} delta - Time delta
 */
export function updateAllEnergyStreams(delta) {
    if (!streamsActive) return;

    // Update streams with speed syncing based on type
    allStreams.forEach(stream => {
        const type = stream.userData.streamType;

        // Sync speeds:
        // - cosmic_down syncs with dist_out (capstone -> pillar)
        // - cosmic_up syncs with dist_in (pillar -> capstone) and ground_down
        // - ground_up syncs with dist_out
        // Use path length ratio to normalize speeds so particles travel at same visual rate
        let speedMultiplier = 1.0;

        // Longer paths need faster multiplier to appear synced
        if (type === 'cosmic_down' || type === 'cosmic_up') {
            // Cosmic streams: reduced to 1/10 for very slow, majestic cosmic flow
            speedMultiplier = 0.1;
        }

        updateStream(stream, delta, speedMultiplier);
    });

    // Pulsing for glow spheres - increased pillar visibility
    const pulseTime = Date.now() * 0.001;
    const pulseFactor = 0.18 + Math.sin(pulseTime * 0.5) * 0.06;

    if (glowSpheres.capstone && glowSpheres.capstone.material.opacity > 0) {
        glowSpheres.capstone.material.opacity = pulseFactor;
    }

    // Cosmic integration point - slower, more ethereal pulse
    if (glowSpheres.cosmic && glowSpheres.cosmic.material.opacity > 0) {
        const cosmicPulse = 0.15 + Math.sin(pulseTime * 0.3) * 0.08;
        glowSpheres.cosmic.material.opacity = cosmicPulse;
    }

    // Ground integration point
    if (glowSpheres.ground && glowSpheres.ground.material.opacity > 0) {
        glowSpheres.ground.material.opacity = pulseFactor;
    }

    // Pillar glows now at full pulseFactor (no 0.8 reduction) for increased visibility
    glowSpheres.pillars.forEach(glow => {
        if (glow && glow.material.opacity > 0) {
            glow.material.opacity = pulseFactor;
        }
    });
}

/**
 * Sets stream speed
 * @param {number} speed - Speed from 0 (stopped) to 1 (100%)
 */
export function setStreamSpeed(speed) {
    streamSpeed = Math.max(0, Math.min(2, speed)); // Clamp 0-2
}

/**
 * Gets current stream speed
 * @returns {number} Current speed (0-2)
 */
export function getStreamSpeed() {
    return streamSpeed;
}

/**
 * Activates or deactivates streams
 * @param {boolean} active - Whether streams should be active
 */
export function setStreamsActive(active) {
    streamsActive = active;
    allStreams.forEach(stream => {
        stream.visible = active;
    });

    // Update glow sphere visibility - increased base opacity for pillars
    const glowOpacity = active ? 0.18 : 0;
    if (glowSpheres.capstone) {
        glowSpheres.capstone.material.opacity = glowOpacity;
    }
    // Cosmic integration point
    if (glowSpheres.cosmic) {
        glowSpheres.cosmic.material.opacity = active ? 0.15 : 0;
    }
    // Ground integration point
    if (glowSpheres.ground) {
        glowSpheres.ground.material.opacity = glowOpacity;
    }
    // Pillar glows at full opacity (no reduction) for increased visibility
    glowSpheres.pillars.forEach(glow => {
        if (glow) glow.material.opacity = glowOpacity;
    });
}

/**
 * Updates stream and glow colors to match current mode
 * @param {number} primaryColor - Primary mode color
 * @param {number} secondaryColor - Secondary mode color
 */
export function updateStreamColors(primaryColor, secondaryColor) {
    currentPrimaryColor = primaryColor;
    currentSecondaryColor = secondaryColor;

    const color1 = new THREE.Color(primaryColor);
    const color2 = new THREE.Color(secondaryColor);

    allStreams.forEach(stream => {
        const colors = stream.geometry.attributes.color.array;
        const progress = stream.userData.progress;
        const type = stream.userData.streamType;

        // Determine color direction based on stream type
        const isReverse = type.includes('up') || type.includes('in');
        const startColor = isReverse ? color2 : color1;
        const endColor = isReverse ? color1 : color2;

        for (let i = 0; i < progress.length; i++) {
            const t = progress[i];
            const mixColor = startColor.clone().lerp(endColor, t);
            const i3 = i * 3;
            colors[i3] = mixColor.r;
            colors[i3 + 1] = mixColor.g;
            colors[i3 + 2] = mixColor.b;
        }

        stream.geometry.attributes.color.needsUpdate = true;
        stream.userData.colorPrimary = primaryColor;
        stream.userData.colorSecondary = secondaryColor;
    });

    // Update glow sphere colors
    if (glowSpheres.capstone) {
        glowSpheres.capstone.material.color.setHex(primaryColor);
    }
    // Cosmic integration point uses primary color (cosmic source)
    if (glowSpheres.cosmic) {
        glowSpheres.cosmic.material.color.setHex(primaryColor);
    }
    // Ground integration point uses secondary color (grounding)
    if (glowSpheres.ground) {
        glowSpheres.ground.material.color.setHex(secondaryColor);
    }
    glowSpheres.pillars.forEach(glow => {
        if (glow) glow.material.color.setHex(secondaryColor);
    });
}

/**
 * Gets all stream objects for external access
 * @returns {Array} All stream particle systems
 */
export function getAllStreams() {
    return allStreams;
}

/**
 * Gets glow spheres for external access
 * @returns {Object} Glow sphere references
 */
export function getGlowSpheres() {
    return glowSpheres;
}
