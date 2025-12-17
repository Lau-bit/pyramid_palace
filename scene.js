// Modified: scene.js (Scene logic and core setup)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCloudTexture, createFogTexture, createAlphaTexture } from './props.js';
import { placeContentFn } from './placement.js';

// Scene setup
export function initScene() {
    const scene = new THREE.Scene();
    // Temporarily set a background color until panorama loads
    scene.background = new THREE.Color(0x87CEEB);
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000); // Increased far plane
    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        stencil: false
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap pixel ratio for performance
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    document.body.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 38, 0); // Orbit around Heart chakra at y=38
    controls.maxPolarAngle = Math.PI; // Allow full rotation to view underground

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(200, 400, 200); // Adjusted for larger scene
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.left = -600;
    directionalLight.shadow.camera.right = 600;
    directionalLight.shadow.camera.top = 600;
    directionalLight.shadow.camera.bottom = -600;
    directionalLight.shadow.camera.near = 1;
    directionalLight.shadow.camera.far = 1600;
    scene.add(directionalLight);

    // Mode-based lights (initially off, controlled by modes.js)
    const capstoneLight = new THREE.PointLight(0xffffff, 0, 200);
    capstoneLight.position.set(0, 101, 0); // Capstone position
    scene.add(capstoneLight);

    const pillarLights = [];
    const pillarPositions = [
        { angle: Math.PI / 4, distance: 181.42 },
        { angle: 3 * Math.PI / 4, distance: 181.42 },
        { angle: 5 * Math.PI / 4, distance: 181.42 },
        { angle: 7 * Math.PI / 4, distance: 181.42 }
    ];

    pillarPositions.forEach(pos => {
        const x = Math.cos(pos.angle) * pos.distance;
        const z = Math.sin(pos.angle) * pos.distance;
        const light = new THREE.PointLight(0xffffff, 0, 150);
        light.position.set(x, 69, z); // Pillar crystal top position
        scene.add(light);
        pillarLights.push(light);
    });

    // Loading manager to wait for textures
    const loadingManager = new THREE.LoadingManager();
    const textureLoader = new THREE.TextureLoader(loadingManager);

    const sandTexture = textureLoader.load('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/sand_01/sand_01_diff_1k.jpg');
    const wallLimestoneTextureBase = textureLoader.load('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/white_plaster_02/white_plaster_02_diff_1k.jpg');
    const wallLimestoneRoughnessTexture = textureLoader.load('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/white_plaster_02/white_plaster_02_rough_1k.jpg');
    const wallLimestoneNormalTexture = textureLoader.load('https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/white_plaster_02/white_plaster_02_nor_gl_1k.png');

    // Load panorama for skybox
    const skyTexture = textureLoader.load('https://upload.wikimedia.org/wikipedia/commons/3/3b/Sky_image_for_equirectangular_projection.jpg');
    skyTexture.flipY = false; // Correct orientation for equirectangular
    skyTexture.wrapS = THREE.RepeatWrapping; // Repeat horizontal for seamless longitude wrap
    skyTexture.wrapT = THREE.ClampToEdgeWrapping; // Clamp vertical to avoid polar distortion

    // Load mountain panorama for second layer
    const mountainTexture = textureLoader.load('https://upload.wikimedia.org/wikipedia/commons/5/5f/Schermberg_360%C2%B0_Panorama.jpg');
    mountainTexture.flipY = true;
    mountainTexture.wrapS = THREE.RepeatWrapping;
    mountainTexture.wrapT = THREE.ClampToEdgeWrapping;

    // Procedural textures (using imported utilities)
    const cloudTexture1 = createCloudTexture(1);
    const cloudTexture2 = createCloudTexture(2);
    const cloudTexture3 = createCloudTexture(3);
    const fogTexture = createFogTexture();
    const alphaTexture = createAlphaTexture();

    // Base parameters
    const baseSize = 200;
    const pyramidHeight = 100;
    const extendedBaseSize = 1000;
    wallLimestoneTextureBase.wrapS = wallLimestoneTextureBase.wrapT = THREE.RepeatWrapping;

    // Prepare pyramid geometry
    const pyramidRadius = baseSize / Math.sqrt(2);
    const pyramidGeometry = new THREE.CylinderGeometry(0, pyramidRadius, pyramidHeight, 4, 64, true); // openEnded: true to avoid bottom cap overlapping floor

    // 8 Chakra stones: Earth Star to Crown, floating spheres along the central vertical axis
    const chakraColors = [
        0x8B0000, // Earth Star: Dark Red
        0xff0000, // Root: Red
        0xffa500, // Sacral: Orange
        0xffff00, // Solar Plexus: Yellow
        0x00ff00, // Heart: Green
        0x0000ff, // Throat: Blue
        0x4b0082, // Third Eye: Indigo
        0xee82ee // Crown: Violet
    ];
    const chakraNames = ['Earth Star', 'Root', 'Sacral', 'Solar Plexus', 'Heart', 'Throat', 'Third Eye', 'Crown'];
    const stoneRadius = 1.6;
    const sphereGeometry = new THREE.SphereGeometry(stoneRadius, 32, 32);
    const verticalSpacing = 12; // Increased space between stones
    const startY = -10; // Adjusted start to place Earth Star underground at y=-10, Root at y=2
    const chakraStones = [];
    const chakraLights = [];
    const rootOriginalY = startY + verticalSpacing; // Original Y for Root chakra
    chakraColors.forEach((color, index) => {
        const material = new THREE.MeshPhysicalMaterial({
            color: color,
            transmission: 0.95,
            ior: 1.5,
            thickness: 0.5,
            roughness: 0.05,
            metalness: 0,
            clearcoat: 1,
            clearcoatRoughness: 0,
            emissive: color,
            emissiveIntensity: 0.2
        });
        const stone = new THREE.Mesh(sphereGeometry, material);
        stone.position.set(0, startY + index * verticalSpacing, 0);
        if (index === 1) {
            stone.position.y += 2.1; // Adjust to float clearly above plinth
        }
        stone.castShadow = false;
        stone.userData = { name: chakraNames[index] };
        scene.add(stone);
        chakraStones.push(stone);

        // Add outline in grayscale, visible only at edges using backface rendering
        const outlineRadius = stoneRadius * 1.02; // Slight increase for thin outline
        const outlineGeometry = new THREE.SphereGeometry(outlineRadius, 32, 32);
        const outlineMaterial = new THREE.MeshBasicMaterial({
            color: 0x888888, // Medium gray for grayscale outline
            side: THREE.BackSide
        });
        const outline = new THREE.Mesh(outlineGeometry, outlineMaterial);
        outline.position.copy(stone.position);
        scene.add(outline);

        // Add light emitter to the center of each chakra
        const light = new THREE.PointLight(color, 0, 100); // Initial intensity 0, distance 100
        light.position.copy(stone.position);
        scene.add(light);
        chakraLights.push(light);
    });

    // Click handling for toggling glow and light emission
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const clickableObjects = chakraStones;
    const mouseStart = { x: 0, y: 0 };
    const DRAG_THRESHOLD = 5; // pixels
    renderer.domElement.addEventListener('mousedown', (event) => {
        mouseStart.x = event.clientX;
        mouseStart.y = event.clientY;
    });
    renderer.domElement.addEventListener('click', (event) => {
        const deltaX = event.clientX - mouseStart.x;
        const deltaY = event.clientY - mouseStart.y;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        if (distance > DRAG_THRESHOLD) {
            return; // It was a drag, ignore
        }
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(clickableObjects);
        if (intersects.length > 0) {
            const obj = intersects[0].object;
            const index = chakraStones.indexOf(obj);
            const isGlowing = obj.material.emissiveIntensity > 0;
            const newIntensity = isGlowing ? 0 : 0.2;
            const lightIntensity = isGlowing ? 0 : 4;
            obj.material.emissiveIntensity = newIntensity;
            chakraLights[index].intensity = lightIntensity;
            console.log(`Toggled glow for ${obj.userData.name} Chakra`);
        }
    });

    // Camera position (starting view overlooking the vast space and hills, centered on Heart)
    camera.position.set(0, 38 + 200, 500);

    // Arrays for dynamic elements
    const clouds = [];
    const trees = [];
    const fogMeshes = [];

    // Animation loop (can accept external update callback)
    const clock = new THREE.Clock();
    let externalUpdate = null;

    function animateFn() {
        requestAnimationFrame(animateFn);
        const delta = clock.getDelta();
        controls.update();

        // Animate clouds
        clouds.forEach(cloud => {
            cloud.position.x += 2 * delta; // Slower drift to the right
            if (cloud.position.x > 2000) {
                cloud.position.x = -2000;
            }
            // Billboard effect: always face the camera
            cloud.lookAt(camera.position);
        });

        // Call external update function if provided (for psi particles, etc.)
        if (externalUpdate) {
            externalUpdate(delta);
        }

        // No animation for fog walls
        renderer.render(scene, camera);
    }

    // Function to set external update callback
    function setExternalUpdate(callback) {
        externalUpdate = callback;
    }

    // Content placement function
    const placeContent = () => {
        placeContentFn(scene, skyTexture, mountainTexture, sandTexture, wallLimestoneTextureBase, wallLimestoneRoughnessTexture, wallLimestoneNormalTexture, pyramidGeometry, baseSize, pyramidHeight, extendedBaseSize, clouds, trees, fogMeshes, cloudTexture1, cloudTexture2, cloudTexture3, fogTexture, alphaTexture);
    };

    // Handle window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Reset camera to default position
    function resetCamera() {
        camera.position.set(0, 38 + 200, 500);
        controls.target.set(0, 38, 0);
        controls.update();
    }

    return {
        scene,
        camera,
        renderer,
        controls,
        loadingManager,
        chakraStones,
        chakraLights,
        capstoneLight,
        pillarLights,
        clouds,
        trees,
        fogMeshes,
        clickableObjects,
        placeContent,
        animate: animateFn,
        setExternalUpdate,
        resetCamera
    };
}