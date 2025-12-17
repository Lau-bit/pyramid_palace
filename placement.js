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

    for (let i = 0; i < 4; i++) {
        const angle = baseCornerAngles[i];
        // Base corner position (slightly offset outward for visibility)
        const cornerX = Math.cos(angle) * (pyramidRadius + edgeOffset);
        const cornerZ = Math.sin(angle) * (pyramidRadius + edgeOffset);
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
    }

    // Ground-level base outline - 4 edges forming a square at ground level
    const baseOutlineY = 0.3; // Floating minimally above ground
    for (let i = 0; i < 4; i++) {
        const angle1 = baseCornerAngles[i];
        const angle2 = baseCornerAngles[(i + 1) % 4];

        const corner1 = new THREE.Vector3(
            Math.cos(angle1) * pyramidRadius,
            baseOutlineY,
            Math.sin(angle1) * pyramidRadius
        );
        const corner2 = new THREE.Vector3(
            Math.cos(angle2) * pyramidRadius,
            baseOutlineY,
            Math.sin(angle2) * pyramidRadius
        );

        const direction = new THREE.Vector3().subVectors(corner2, corner1).normalize();
        const length = new THREE.Vector3().subVectors(corner2, corner1).length();
        const midpoint = new THREE.Vector3().addVectors(corner1, corner2).multiplyScalar(0.5);

        const baseEdgeGeometry = new THREE.CylinderGeometry(0.1, 0.1, length, 8);
        const baseEdgeBeam = new THREE.Mesh(baseEdgeGeometry, pyramidOutlineMaterial);
        baseEdgeBeam.position.copy(midpoint);
        const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
        baseEdgeBeam.quaternion.copy(targetQuaternion);
        scene.add(baseEdgeBeam);
    }
}