// Modified: placement.js (Content placement and helpers)
import * as THREE from 'three';
import { createCloudTexture, createFogTexture, createAlphaTexture, createMaterial, createTree, getGroundHeight, createChessboardTexture } from './props.js';

export function placeContentFn(scene, skyTexture, mountainTexture, sandTexture, wallLimestoneTextureBase, wallLimestoneRoughnessTexture, wallLimestoneNormalTexture, pyramidGeometry, baseSize, pyramidHeight, extendedBaseSize, clouds, trees, fogMeshes, cloudTexture1, cloudTexture2, cloudTexture3, fogTexture, alphaTexture) {
    const islandSize = extendedBaseSize;
    const pyramidRadius = baseSize / Math.sqrt(2);

    // Create finite skybox mesh for world-fixed background with parallax
    const skyGeometry = new THREE.SphereGeometry(5000, 64, 32); // Increased segments for smoother seam
    const skyMaterial = new THREE.MeshBasicMaterial({
        map: skyTexture,
        side: THREE.BackSide
    });
    const skybox = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(skybox);

    // Create alpha map for mountain layer (clipped band around horizon)
    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = 512;
    alphaCanvas.height = 256;
    const alphaCtx = alphaCanvas.getContext('2d');
    const currentBandHeight = 0.3;
    const newBandHeight = 0.2;
    const bandCenter = 0.47;
    const halfNewBand = newBandHeight / 2;
    const bandStart = (bandCenter - halfNewBand) * 256;
    const bandEnd = (bandCenter + halfNewBand) * 256;
    const bandHeight = bandEnd - bandStart;
    const fadeHeight = 0.1 * bandHeight;
    alphaCtx.fillStyle = 'black';
    alphaCtx.fillRect(0, 0, 512, bandStart);
    alphaCtx.fillRect(0, bandEnd, 512, 256 - bandEnd);
    // Top part of band: solid white
    alphaCtx.fillStyle = 'white';
    alphaCtx.fillRect(0, bandStart, 512, bandHeight - fadeHeight);
    // Bottom fade part: gradient from white to black
    const gradient = alphaCtx.createLinearGradient(0, bandEnd - fadeHeight, 0, bandEnd);
    gradient.addColorStop(0, 'white');
    gradient.addColorStop(1, 'black');
    alphaCtx.fillStyle = gradient;
    alphaCtx.fillRect(0, bandEnd - fadeHeight, 512, fadeHeight);
    const alphaTextureMountain = new THREE.CanvasTexture(alphaCanvas);
    alphaTextureMountain.wrapS = alphaTextureMountain.wrapT = THREE.RepeatWrapping;
    alphaTextureMountain.repeat.set(1, 1);

    // Create mountain skybox layer
    const mountainGeometry = new THREE.SphereGeometry(4400, 64, 32);
    const mountainMaterial = new THREE.MeshBasicMaterial({
        map: mountainTexture,
        alphaMap: alphaTextureMountain,
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false
    });
    const mountainBox = new THREE.Mesh(mountainGeometry, mountainMaterial);
    mountainBox.renderOrder = -1;
    scene.add(mountainBox);

    // Disable scene background to prevent fallback color
    scene.background = null;

    // Prepare fog texture and walls
    fogTexture.wrapS = THREE.RepeatWrapping;
    fogTexture.wrapT = THREE.RepeatWrapping;
    const wallHeight = 120;
    const wallWidth = islandSize;
    fogTexture.repeat.set(wallWidth / 100, wallHeight / 50);
    const fogMaterial = new THREE.MeshBasicMaterial({
        map: fogTexture,
        alphaMap: alphaTexture,
        transparent: true,
        opacity: 0.4, // Partially transparent
        color: 0xf0f8ff, // Light misty color
        side: THREE.DoubleSide,
        depthWrite: false
    });
    // Create fog walls on edges
    const fogWallGeometry = new THREE.PlaneGeometry(wallWidth, wallHeight);
    // North wall (z = islandSize/2)
    const northFog = new THREE.Mesh(fogWallGeometry, fogMaterial);
    northFog.position.set(0, wallHeight / 2, islandSize / 2);
    northFog.rotation.y = 0;
    scene.add(northFog);
    fogMeshes.push(northFog);
    // South wall (z = -islandSize/2)
    const southFog = new THREE.Mesh(fogWallGeometry, fogMaterial);
    southFog.position.set(0, wallHeight / 2, -islandSize / 2);
    southFog.rotation.y = Math.PI;
    scene.add(southFog);
    fogMeshes.push(southFog);
    // East wall (x = islandSize/2)
    const eastFog = new THREE.Mesh(fogWallGeometry, fogMaterial);
    eastFog.position.set(islandSize / 2, wallHeight / 2, 0);
    eastFog.rotation.y = -Math.PI / 2;
    scene.add(eastFog);
    fogMeshes.push(eastFog);
    // West wall (x = -islandSize/2)
    const westFog = new THREE.Mesh(fogWallGeometry, fogMaterial);
    westFog.position.set(-islandSize / 2, wallHeight / 2, 0);
    westFog.rotation.y = Math.PI / 2;
    scene.add(westFog);
    fogMeshes.push(westFog);

    // Sand island with subtle geometry
    sandTexture.wrapS = sandTexture.wrapT = THREE.RepeatWrapping;
    sandTexture.repeat.set(islandSize / 10, islandSize / 10); // Smaller tiles for sand detail
    const islandMaterial = new THREE.MeshLambertMaterial({ map: sandTexture });
    const islandGeometry = new THREE.PlaneGeometry(islandSize, islandSize, 200, 200);
    const positions = islandGeometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const world_z = positions.getY(i);
        const height = getGroundHeight(x, world_z);
        positions.setZ(i, -height);
    }
    positions.needsUpdate = true;
    islandGeometry.computeVertexNormals();
    const islandMesh = new THREE.Mesh(islandGeometry, islandMaterial);
    islandMesh.rotation.x = -Math.PI / 2;
    islandMesh.position.y = 0;
    islandMesh.receiveShadow = true;
    scene.add(islandMesh);

    // Add clouds (using cloud textures from props)
    const cloudGeometry = new THREE.PlaneGeometry(1, 1);
    const cloudTextures = [cloudTexture1, cloudTexture2, cloudTexture3];
    for (let i = 0; i < 30; i++) {
        const cloudTex = cloudTextures[i % 3];
        const cloudMaterial = new THREE.MeshBasicMaterial({
            map: cloudTex,
            transparent: true,
            // alphaTest: 0.1, // Removed to allow soft edges
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
        cloud.position.set(
            Math.random() * 4000 - 2000,
            240 + Math.random() * 240, // Increased altitude
            Math.random() * 1200 - 600 // Adjusted z range
        );
        const scale = 160 + Math.random() * 240; // Adjusted scales
        cloud.scale.set(scale, scale, scale);
        // Initial rotation
        cloud.rotation.y = Math.random() * Math.PI * 2;
        cloud.renderOrder = 0;
        scene.add(cloud);
        clouds.push(cloud);
    }

    // Add low floating clouds below the island
    for (let i = 0; i < 15; i++) {
        const cloudTex = cloudTextures[i % 3];
        const cloudMaterial = new THREE.MeshBasicMaterial({
            map: cloudTex,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
        cloud.position.set(
            Math.random() * 2000 - 1000,
            -300 + Math.random() * 100,
            Math.random() * 1200 - 600
        );
        const scale = 100 + Math.random() * 200;
        cloud.scale.set(scale, scale, scale);
        cloud.rotation.y = Math.random() * Math.PI * 2;
        cloud.renderOrder = 0;
        scene.add(cloud);
        clouds.push(cloud);
    }

    // Chessboard floor inside the pyramid
    const floorChessboardTexture = createChessboardTexture();
    const floorMaterial = new THREE.MeshLambertMaterial({ map: floorChessboardTexture });
    const floorGeometry = new THREE.PlaneGeometry(baseSize - 0.1, baseSize - 0.1);
    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0.05; // Slight offset to avoid z-fighting
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Inside chalice, copying the outside obelisk chalice shape, with open top
    const radiusTop = 3;
    const radiusBottom = 1.5;
    const height = 3;
    const radialSegments = 16;
    const insideCollectorMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xFFD700,
        metalness: 1.0,
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.0,
        envMapIntensity: 1.0,
        emissive: 0xFFD700,
        emissiveIntensity: 0.3
    });

    // Side walls with open ends
    const sideGeometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, 1, true);
    const sideMesh = new THREE.Mesh(sideGeometry, insideCollectorMaterial);
    sideMesh.castShadow = true;
    sideMesh.receiveShadow = true;

    // Bottom cap
    const bottomGeometry = new THREE.CircleGeometry(radiusBottom, radialSegments);
    const bottomMesh = new THREE.Mesh(bottomGeometry, insideCollectorMaterial);
    bottomMesh.rotation.x = -Math.PI / 2;
    bottomMesh.position.y = -height / 2;
    bottomMesh.castShadow = true;
    bottomMesh.receiveShadow = true;

    // Group them
    const insideChaliceGroup = new THREE.Group();
    insideChaliceGroup.add(sideMesh);
    insideChaliceGroup.add(bottomMesh);
    insideChaliceGroup.position.set(0, 1.5, 0); // Center the group
    scene.add(insideChaliceGroup);

    // Pyramid outer shell - Custom material for realistic alignment and PBR
    const tileSize = 2; // Approximate size of casing stones in world units
    const pyramidTex = wallLimestoneTextureBase.clone();
    pyramidTex.wrapS = THREE.RepeatWrapping;
    pyramidTex.wrapT = THREE.RepeatWrapping;
    const repeatX = Math.round((2 * Math.PI * pyramidRadius) / tileSize);
    const repeatY = Math.round(pyramidHeight / tileSize);
    pyramidTex.repeat.set(repeatX, repeatY);
    pyramidTex.rotation = 0; // No rotation for natural vertical alignment on sloped faces

    const pyramidRoughTex = wallLimestoneRoughnessTexture.clone();
    pyramidRoughTex.wrapS = THREE.RepeatWrapping;
    pyramidRoughTex.wrapT = THREE.RepeatWrapping;
    pyramidRoughTex.repeat.set(repeatX, repeatY);
    pyramidRoughTex.rotation = 0;

    const pyramidNormalTex = wallLimestoneNormalTexture.clone();
    pyramidNormalTex.wrapS = THREE.RepeatWrapping;
    pyramidNormalTex.wrapT = THREE.RepeatWrapping;
    pyramidNormalTex.repeat.set(repeatX, repeatY);
    pyramidNormalTex.rotation = 0;

    const pyramidMat = new THREE.MeshStandardMaterial({
        map: pyramidTex,
        roughnessMap: pyramidRoughTex,
        normalMap: pyramidNormalTex,
        normalScale: new THREE.Vector2(1, 1),
        side: THREE.DoubleSide
    });
    const pyramid = new THREE.Mesh(pyramidGeometry, pyramidMat);
    pyramid.position.set(0, pyramidHeight / 2, 0);
    pyramid.rotation.y = Math.PI / 4; // Align faces with base
    pyramid.receiveShadow = true;
    scene.add(pyramid);

    // Capstone: Shiny gold pyramidal top to stand out
    const capstoneHeight = 16;
    const capstonePositionY = pyramidHeight + 1 - capstoneHeight / 2;
    const attachmentY = capstonePositionY - capstoneHeight / 2;
    const radiusScale = 1 - attachmentY / pyramidHeight;
    const capstoneRadius = pyramidRadius * radiusScale + 0.1; // Tiny bit bigger than the pyramid's radius at attachment point
    const capstoneGeometry = new THREE.CylinderGeometry(0, capstoneRadius, capstoneHeight, 4, 1, true);
    const capstoneMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xFFD700, // Gold color
        metalness: 1.0,
        roughness: 0.0, // Even lower roughness for more shine
        clearcoat: 1.0,
        clearcoatRoughness: 0.0,
        reflectivity: 1.0,
        envMapIntensity: 2.5, // Increased for brighter reflections
        emissive: 0xFFD700,
        emissiveIntensity: 0.8 // Increased for brighter glow
    });
    const capstone = new THREE.Mesh(capstoneGeometry, capstoneMaterial);
    capstone.position.set(0, capstonePositionY, 0);
    capstone.rotation.y = Math.PI / 4; // Align with pyramid
    capstone.castShadow = true;
    capstone.receiveShadow = true;
    scene.add(capstone);

    // Add larger glow aura around capstone
    const glowGeometry = new THREE.SphereGeometry(capstoneRadius * 0.8, 32, 32); // Reduced size
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xFFD700,
        transparent: true,
        opacity: 0.1, // Reduced opacity
        emissive: 0xFFD700,
        emissiveIntensity: 1.0, // Increased brightness
        side: THREE.DoubleSide
    });
    const capstoneGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    capstoneGlow.position.set(0, capstonePositionY, 0); // Center at capstone center (intersection point)
    scene.add(capstoneGlow);

    // Add large white glow sphere (always visible, matching no-mode pillar light color)
    const whiteGlowGeometry = new THREE.SphereGeometry(35, 32, 32);
    const whiteGlowMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide
    });
    const capstoneWhiteGlow = new THREE.Mesh(whiteGlowGeometry, whiteGlowMaterial);
    capstoneWhiteGlow.position.set(0, capstonePositionY, 0);
    scene.add(capstoneWhiteGlow);

    // Vertical energy line: white light beam through chakras, capstone, and infinitely high
    const beamStartY = pyramidHeight; // Start from the main pyramid's apex at y=100
    const beamHeight = 9900; // Adjusted to extend upwards to approximately y=10000
    const energyLineGeometry = new THREE.CylinderGeometry(0.2, 0.2, beamHeight, 8);
    const energyLineMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.8
    });
    const energyLine = new THREE.Mesh(energyLineGeometry, energyLineMaterial);
    energyLine.position.set(0, beamStartY + beamHeight / 2, 0);
    scene.add(energyLine);

    // Add 4 pillars near the corners with crystals and decorations
    const pillarGeometry = new THREE.CylinderGeometry(4, 6, 60, 8); // radiusTop=4 to match chalice bottom=4, radiusBottom=6, height=60, 8 segments for octagonal
    const pillarTexture = wallLimestoneTextureBase.clone();
    pillarTexture.wrapS = THREE.RepeatWrapping;
    pillarTexture.wrapT = THREE.RepeatWrapping;
    pillarTexture.repeat.set(6, 12); // Adjusted for bottom radius 6 and height
    const pillarMaterial = new THREE.MeshLambertMaterial({ map: pillarTexture });
    const crystalGeometry = new THREE.OctahedronGeometry(8);
    const crystalMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x87CEEB, // Sky blue tint
        transmission: 0.9,
        ior: 1.5,
        thickness: 0.5,
        roughness: 0.1,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0,
        emissive: 0x87CEEB,
        emissiveIntensity: 0.3 // Increased for glowing effect
    });
    const baseGeometry = new THREE.CylinderGeometry(12, 12, 2, 32); // Increased segments to 32 for circular base
    const baseMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xFFD700,
        emissive: 0xFFD700,
        emissiveIntensity: 0.2
    });
    const angles = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
    const pillarDistance = (baseSize / Math.sqrt(2)) + 40; // Slightly outside the corners
    const pillarTops = [];
    const capstonePos = new THREE.Vector3(0, capstonePositionY, 0);
    for (let i = 0; i < 4; i++) {
        const angle = angles[i];
        const x = Math.cos(angle) * pillarDistance;
        const z = Math.sin(angle) * pillarDistance;
        const groundHeight = getGroundHeight(x, z);
        // Add golden base
        const base = new THREE.Mesh(baseGeometry, baseMaterial);
        base.position.set(x, groundHeight + 1, z);
        base.castShadow = true;
        base.receiveShadow = true;
        scene.add(base);
        const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
        pillar.position.set(x, 30 + groundHeight, z); // Adjusted center for lower height (60/2=30)
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        scene.add(pillar);

        // Add energy collector (chalice-like reflector)
        const collectorGeometry = new THREE.CylinderGeometry(8, 4, 6, 16); // Smaller and more subtle
        const collectorMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xFFD700,
            metalness: 1.0,
            roughness: 0.1,
            clearcoat: 1.0,
            clearcoatRoughness: 0.0,
            envMapIntensity: 1.0,
            emissive: 0xFFD700,
            emissiveIntensity: 0.3
        });
        const collector = new THREE.Mesh(collectorGeometry, collectorMaterial);
        collector.position.set(x, 60 + groundHeight + 3, z);
        collector.castShadow = true;
        collector.receiveShadow = true;
        scene.add(collector);

        // Add crystal top
        const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
        crystal.position.set(x, 60 + groundHeight + 9, z);
        crystal.castShadow = false;
        scene.add(crystal);

        // Add glow sphere around crystal to make it look like light source
        const crystalGlowGeometry = new THREE.SphereGeometry(12, 16, 16);
        const crystalGlowMaterial = new THREE.MeshBasicMaterial({
            color: 0x87CEEB,
            transparent: true,
            opacity: 0.15,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.BackSide
        });
        const crystalGlow = new THREE.Mesh(crystalGlowGeometry, crystalGlowMaterial);
        crystalGlow.position.set(x, 60 + groundHeight + 9, z);
        scene.add(crystalGlow);

        // Store pillar top position for energy grid, offset higher within the crystal
        const crystalTopY = 60 + groundHeight + 9 + 4;
        pillarTops.push(new THREE.Vector3(x, crystalTopY, z));
    }

    // Form energy grid: connect each pillar top to capstone
    const energyBeamMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.6, // Increased brightness
        transparent: true,
        opacity: 0.7
    });
    for (let i = 0; i < 4; i++) {
        const start = pillarTops[i];
        const end = capstonePos;
        const direction = new THREE.Vector3().subVectors(end, start).normalize();
        const length = new THREE.Vector3().subVectors(end, start).length();
        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        const beamGeometry = new THREE.CylinderGeometry(0.1, 0.1, length, 8);
        const beam = new THREE.Mesh(beamGeometry, energyBeamMaterial);
        beam.position.copy(midpoint);
        // Align cylinder Y-axis with direction
        const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
        beam.quaternion.copy(targetQuaternion);
        scene.add(beam);
    }

    // Metallic containment circle - symbolic boundary around the 4 pillars
    // Creates a low wall/ring encircling the entire sacred structure
    // Lowered to slightly intersect with ground
    const containmentRadius = pillarDistance + 25; // Slightly larger than pillar positions
    const containmentThickness = 2;
    const containmentGeometry = new THREE.TorusGeometry(containmentRadius, containmentThickness / 2, 4, 64);
    const containmentMaterial = new THREE.MeshStandardMaterial({
        color: 0x8a8a8a,      // Aged silver/iron color
        metalness: 0.85,
        roughness: 0.4,
        envMapIntensity: 0.5
    });
    const containmentRing = new THREE.Mesh(containmentGeometry, containmentMaterial);
    containmentRing.rotation.x = Math.PI / 2; // Lay flat
    containmentRing.position.y = -0.3; // Slightly intersecting with ground
    containmentRing.castShadow = true;
    containmentRing.receiveShadow = true;
    scene.add(containmentRing);

    // Add a second, slightly higher ring for visual depth (like ancient metalwork)
    const containmentRing2Geometry = new THREE.TorusGeometry(containmentRadius, containmentThickness / 3, 4, 64);
    const containmentRing2 = new THREE.Mesh(containmentRing2Geometry, containmentMaterial);
    containmentRing2.rotation.x = Math.PI / 2;
    containmentRing2.position.y = 0.8; // Just above ground
    containmentRing2.castShadow = true;
    containmentRing2.receiveShadow = true;
    scene.add(containmentRing2);

    // White energy line outlines for the main pyramid
    // Material matching the capstone-pillar energy beams
    const pyramidOutlineMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.7
    });

    // Pyramid edge energy lines - 4 edges from base corners to apex
    // The pyramid is rotated 45 degrees, so corners are at angles 45, 135, 225, 315 degrees
    const baseCornerAngles = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
    const edgeOffset = 0.5; // Offset slightly above pyramid surface

    // Add metallic contact points at pyramid corners where energy lines touch
    const contactMaterial = new THREE.MeshStandardMaterial({
        color: 0xc0c0c0,
        metalness: 1.0,
        roughness: 0.1,
        emissive: 0x404040,
        emissiveIntensity: 0.3
    });

    for (let i = 0; i < 4; i++) {
        const angle = baseCornerAngles[i];
        // Match the energy line position exactly
        const cornerX = Math.cos(angle) * (pyramidRadius + edgeOffset);
        const cornerZ = Math.sin(angle) * (pyramidRadius + edgeOffset);

        // Base corner position for energy line (matching contact point)
        const baseCorner = new THREE.Vector3(cornerX, edgeOffset, cornerZ);

        // Apex position (slightly offset upward)
        const apexOffset = new THREE.Vector3(0, pyramidHeight + edgeOffset * 0.5, 0);

        // Create edge beam
        const direction = new THREE.Vector3().subVectors(apexOffset, baseCorner).normalize();
        const length = new THREE.Vector3().subVectors(apexOffset, baseCorner).length();
        const midpoint = new THREE.Vector3().addVectors(baseCorner, apexOffset).multiplyScalar(0.5);

        const edgeGeometry = new THREE.CylinderGeometry(0.1, 0.1, length, 8);
        const edgeBeam = new THREE.Mesh(edgeGeometry, pyramidOutlineMaterial);
        edgeBeam.position.copy(midpoint);
        const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
        edgeBeam.quaternion.copy(targetQuaternion);
        scene.add(edgeBeam);

        // Metallic contact sphere at corner (at same position as energy line base)
        const contactGeometry = new THREE.SphereGeometry(1.5, 16, 16);
        const contact = new THREE.Mesh(contactGeometry, contactMaterial);
        contact.position.set(cornerX, edgeOffset, cornerZ);
        contact.castShadow = true;
        scene.add(contact);
    }

    // Ground-level metal connector paths between the 4 pillars
    // Create flat metallic structures connecting all pillars in a square pattern
    const pathWidth = 3; // Width of the connector path
    const pathHeight = 0.4; // Thickness of the metal path
    const pathY = 0.2; // Height above ground
    const connectorMaterial = new THREE.MeshStandardMaterial({
        color: 0x5a5a5a,        // Dark metallic gray
        metalness: 0.9,
        roughness: 0.3,
        envMapIntensity: 0.7,
        emissive: 0x222222,
        emissiveIntensity: 0.1
    });

    // Create connectors between adjacent pillars (forming a square)
    for (let i = 0; i < 4; i++) {
        const angle1 = angles[i];
        const angle2 = angles[(i + 1) % 4];

        const x1 = Math.cos(angle1) * pillarDistance;
        const z1 = Math.sin(angle1) * pillarDistance;
        const x2 = Math.cos(angle2) * pillarDistance;
        const z2 = Math.sin(angle2) * pillarDistance;

        const groundHeight1 = getGroundHeight(x1, z1);
        const groundHeight2 = getGroundHeight(x2, z2);
        const avgGroundHeight = (groundHeight1 + groundHeight2) / 2;

        const start = new THREE.Vector3(x1, avgGroundHeight + pathY, z1);
        const end = new THREE.Vector3(x2, avgGroundHeight + pathY, z2);

        const direction = new THREE.Vector3().subVectors(end, start).normalize();
        const length = new THREE.Vector3().subVectors(end, start).length();
        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

        // Create flat box geometry for the path
        const pathGeometry = new THREE.BoxGeometry(pathWidth, pathHeight, length);
        const connectorPath = new THREE.Mesh(pathGeometry, connectorMaterial);
        connectorPath.position.copy(midpoint);

        // Rotate to align with connection direction
        // Calculate rotation to align Z-axis with direction
        const yaw = Math.atan2(direction.x, direction.z);
        connectorPath.rotation.y = yaw;

        connectorPath.castShadow = true;
        connectorPath.receiveShadow = true;
        scene.add(connectorPath);

        // Add decorative edge trim (brighter metallic strips on sides)
        const trimWidth = 0.3;
        const trimHeight = pathHeight + 0.1;
        const trimMaterial = new THREE.MeshStandardMaterial({
            color: 0xa0a0a0,
            metalness: 1.0,
            roughness: 0.1,
            envMapIntensity: 1.0,
            emissive: 0x404040,
            emissiveIntensity: 0.2
        });

        // Left trim
        const trimGeometry = new THREE.BoxGeometry(trimWidth, trimHeight, length);
        const leftTrim = new THREE.Mesh(trimGeometry, trimMaterial);
        leftTrim.position.copy(midpoint);
        leftTrim.position.x += Math.cos(yaw - Math.PI / 2) * (pathWidth / 2 + trimWidth / 2);
        leftTrim.position.z += Math.sin(yaw - Math.PI / 2) * (pathWidth / 2 + trimWidth / 2);
        leftTrim.rotation.y = yaw;
        leftTrim.castShadow = true;
        scene.add(leftTrim);

        // Right trim
        const rightTrim = new THREE.Mesh(trimGeometry, trimMaterial);
        rightTrim.position.copy(midpoint);
        rightTrim.position.x += Math.cos(yaw + Math.PI / 2) * (pathWidth / 2 + trimWidth / 2);
        rightTrim.position.z += Math.sin(yaw + Math.PI / 2) * (pathWidth / 2 + trimWidth / 2);
        rightTrim.rotation.y = yaw;
        rightTrim.castShadow = true;
        scene.add(rightTrim);
    }

    // PCB-like spiritual-digital circuitry patterns at ground level
    // Create circuit traces, pads, and connection nodes OUTSIDE the pyramid only
    const circuitY = 0.15; // Slightly below main paths
    const traceWidth = 0.4;
    const traceHeight = 0.15;
    const pyramidExclusionRadius = pyramidRadius + 5; // Keep circuit outside pyramid base

    // Circuit trace material (copper-like)
    const traceMaterial = new THREE.MeshStandardMaterial({
        color: 0xb87333,        // Copper color
        metalness: 0.95,
        roughness: 0.2,
        envMapIntensity: 0.8,
        emissive: 0x442200,
        emissiveIntensity: 0.15
    });

    // Circuit pad material (gold-like for contacts)
    const padMaterial = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        metalness: 1.0,
        roughness: 0.1,
        envMapIntensity: 1.0,
        emissive: 0x664400,
        emissiveIntensity: 0.2
    });

    // Add radial traces from pyramid corner contact points to pillars
    for (let i = 0; i < 4; i++) {
        const angle = angles[i];
        const x = Math.cos(angle) * pillarDistance;
        const z = Math.sin(angle) * pillarDistance;

        // Start from pyramid corner contact point (matching baseCornerAngles)
        const cornerAngle = baseCornerAngles[i];
        const startX = Math.cos(cornerAngle) * (pyramidRadius + edgeOffset);
        const startZ = Math.sin(cornerAngle) * (pyramidRadius + edgeOffset);
        const start = new THREE.Vector3(startX, circuitY, startZ);
        const end = new THREE.Vector3(x, circuitY, z);

        const direction = new THREE.Vector3().subVectors(end, start).normalize();
        const length = new THREE.Vector3().subVectors(end, start).length();
        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

        // Main trace
        const traceGeometry = new THREE.BoxGeometry(traceWidth, traceHeight, length);
        const trace = new THREE.Mesh(traceGeometry, traceMaterial);
        trace.position.copy(midpoint);
        const yaw = Math.atan2(direction.x, direction.z);
        trace.rotation.y= yaw;
        trace.castShadow = true;
        scene.add(trace);

        // Add parallel traces for multi-layer circuit effect
        for (let offset of [-1.2, 1.2]) {
            const parallelTrace = new THREE.Mesh(traceGeometry, traceMaterial);
            parallelTrace.position.copy(midpoint);
            parallelTrace.position.x += Math.cos(yaw - Math.PI / 2) * offset;
            parallelTrace.position.z += Math.sin(yaw - Math.PI / 2) * offset;
            parallelTrace.rotation.y = yaw;
            parallelTrace.castShadow = true;
            scene.add(parallelTrace);
        }

        // Add connection pads along the trace
        for (let t = 0.2; t <= 0.8; t += 0.3) {
            const padPos = new THREE.Vector3().lerpVectors(start, end, t);
            const padGeometry = new THREE.CylinderGeometry(0.6, 0.6, 0.25, 16);
            const pad = new THREE.Mesh(padGeometry, padMaterial);
            pad.position.copy(padPos);
            pad.position.y += 0.05;
            pad.rotation.x = Math.PI / 2;
            pad.castShadow = true;
            scene.add(pad);
        }
    }

    // Add circular traces at different radii (like circuit rings)
    // Only create rings that are outside the pyramid exclusion zone
    const circuitRings = [pyramidExclusionRadius + 10, pyramidExclusionRadius + 40, pyramidExclusionRadius + 70];
    for (let radius of circuitRings) {
        const ringSegments = 64;
        const ringGeometry = new THREE.TorusGeometry(radius, traceWidth / 2, 4, ringSegments);
        const ring = new THREE.Mesh(ringGeometry, traceMaterial);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = circuitY;
        ring.castShadow = true;
        scene.add(ring);

        // Add pads at cardinal points (all outside pyramid)
        for (let i = 0; i < 8; i++) {
            const padAngle = (i / 8) * Math.PI * 2;
            const padX = Math.cos(padAngle) * radius;
            const padZ = Math.sin(padAngle) * radius;
            const padGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.3, 12);
            const pad = new THREE.Mesh(padGeometry, padMaterial);
            pad.position.set(padX, circuitY + 0.1, padZ);
            pad.rotation.x = Math.PI / 2;
            pad.castShadow = true;
            scene.add(pad);
        }
    }

    // Diagonal interconnect traces removed to clean up the circuit pattern

    // Node material for processing nodes
    const nodeMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,        // Dark silicon-like
        metalness: 0.3,
        roughness: 0.6,
        emissive: 0x0a0a0a,
        emissiveIntensity: 0.1
    });

    // Add corner processing nodes (like smaller ICs at pillar bases)
    for (let i = 0; i < 4; i++) {
        const angle = angles[i];
        const x = Math.cos(angle) * pillarDistance;
        const z = Math.sin(angle) * pillarDistance;

        const nodeSize = 8;
        const nodeGeometry = new THREE.BoxGeometry(nodeSize, 0.4, nodeSize);
        const cornerNode = new THREE.Mesh(nodeGeometry, nodeMaterial);
        cornerNode.position.set(x, circuitY + 0.15, z);
        cornerNode.rotation.y = Math.PI / 4;
        cornerNode.castShadow = true;
        cornerNode.receiveShadow = true;
        scene.add(cornerNode);

        // Add pin connections around the corner nodes
        const pinCount = 16;
        for (let j = 0; j < pinCount; j++) {
            const pinAngle = (j / pinCount) * Math.PI * 2;
            const pinRadius = nodeSize / 2 + 0.8;
            const pinX = x + Math.cos(pinAngle) * pinRadius;
            const pinZ = z + Math.sin(pinAngle) * pinRadius;

            const pinGeometry = new THREE.BoxGeometry(0.3, 0.2, 0.6);
            const pin = new THREE.Mesh(pinGeometry, padMaterial);
            pin.position.set(pinX, circuitY + 0.1, pinZ);
            pin.rotation.y = pinAngle;
            pin.castShadow = true;
            scene.add(pin);
        }
    }

    // Add via connections (small vertical connectors) - only outside pyramid
    // Place vias at strategic positions along circuit rings
    const viaAngles = [0, Math.PI/4, Math.PI/2, 3*Math.PI/4, Math.PI, 5*Math.PI/4, 3*Math.PI/2, 7*Math.PI/4];
    const viaRadius = pyramidExclusionRadius + 25;

    for (let viaAngle of viaAngles) {
        const vx = Math.cos(viaAngle) * viaRadius;
        const vz = Math.sin(viaAngle) * viaRadius;

        const viaGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12);
        const via = new THREE.Mesh(viaGeometry, padMaterial);
        via.position.set(vx, circuitY + 0.15, vz);
        via.castShadow = true;
        scene.add(via);

        // Add glow effect for active vias
        const viaGlowGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.1, 12);
        const viaGlowMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.3,
            emissive: 0x00ffff,
            emissiveIntensity: 0.5
        });
        const viaGlow = new THREE.Mesh(viaGlowGeometry, viaGlowMaterial);
        viaGlow.position.set(vx, circuitY + 0.35, vz);
        scene.add(viaGlow);
    }

    // Add wiring from pillars to outermost circuit ring (beyond containment circle)
    const outermostRingRadius = circuitRings[circuitRings.length - 1]; // Get the last/outermost ring
    const wireY = 0.25; // Slightly above ground
    const wireMaterial = new THREE.MeshStandardMaterial({
        color: 0x404040,
        metalness: 0.8,
        roughness: 0.4,
        emissive: 0x101010,
        emissiveIntensity: 0.1
    });

    for (let i = 0; i < 4; i++) {
        const angle = angles[i];
        const pillarX = Math.cos(angle) * pillarDistance;
        const pillarZ = Math.sin(angle) * pillarDistance;
        const ringX = Math.cos(angle) * outermostRingRadius;
        const ringZ = Math.sin(angle) * outermostRingRadius;

        const start = new THREE.Vector3(pillarX, wireY, pillarZ);
        const end = new THREE.Vector3(ringX, wireY, ringZ);

        const direction = new THREE.Vector3().subVectors(end, start).normalize();
        const length = new THREE.Vector3().subVectors(end, start).length();
        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

        // Create cable/wire geometry
        const wireGeometry = new THREE.CylinderGeometry(0.3, 0.3, length, 12);
        const wire = new THREE.Mesh(wireGeometry, wireMaterial);
        wire.position.copy(midpoint);

        // Rotate cylinder to align with direction vector
        // Cylinder is created along Y-axis, need to rotate to point from pillar to ring
        wire.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            direction
        );

        wire.castShadow = true;
        scene.add(wire);

        // Add metallic connector at outermost ring end
        const connectorGeometry = new THREE.SphereGeometry(0.8, 12, 12);
        const connector = new THREE.Mesh(connectorGeometry, contactMaterial);
        connector.position.set(ringX, wireY, ringZ);
        connector.castShadow = true;
        scene.add(connector);
    }
}