// main.js - Main initialization and coordination
import { initScene } from './scene.js';
import { createAllPsiParticles, updateAllPsiParticles, initModeSelector } from './modes.js';
import { createAllEnergyStreams, createGlowSpheres, updateAllEnergyStreams } from './energyStreams.js';

// Initialize scene
const sceneData = initScene();
const {
    scene,
    loadingManager,
    placeContent,
    animate,
    setExternalUpdate,
    capstoneLight,
    pillarLights,
    resetCamera
} = sceneData;

// Psi particles (will be created after content loads)
let psiParticles = null;

// Main initialization on load
loadingManager.onLoad = () => {
    // Place all content (pyramid, pillars, etc.)
    placeContent();

    // Create psi particle systems
    psiParticles = createAllPsiParticles(scene);

    // Create energy streams and glow spheres
    createAllEnergyStreams(scene);
    createGlowSpheres(scene);

    // Initialize mode selector UI
    const lights = { capstoneLight, pillarLights };
    initModeSelector(lights, psiParticles, resetCamera);

    // Register psi particle update callback with scene animation loop
    setExternalUpdate((delta) => {
        if (psiParticles) {
            updateAllPsiParticles(psiParticles, delta);
        }
        // Update energy streams
        updateAllEnergyStreams(delta);
    });

    // Start animation (single loop, no duplication)
    animate();
};
