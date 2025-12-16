// File 3: props.js (Props and assets)
import * as THREE from 'three';

// Procedural cloud textures (replacing failed external loads)
export function createCloudTexture(variant = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height); // Transparent background
    context.fillStyle = 'white';
    context.globalAlpha = 0.8; // Slight transparency for softness
    if (variant === 1) {
        // Cloud 1: Basic puffy cloud with separate puffs to avoid connecting lines
        context.beginPath();
        context.arc(90, 110, 45, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(130, 110, 55, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(170, 110, 45, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(110, 80, 35, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(150, 80, 35, 0, Math.PI * 2);
        context.fill();
    } else if (variant === 2) {
        // Cloud 2: Slightly elongated with separate puffs
        context.beginPath();
        context.arc(70, 100, 40, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(110, 100, 50, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(150, 100, 40, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(90, 70, 30, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(130, 70, 30, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(130, 130, 25, 0, Math.PI * 2);
        context.fill();
    } else {
        // Cloud 3: More clustered with separate puffs
        context.beginPath();
        context.arc(100, 90, 50, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(140, 90, 60, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(180, 90, 50, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(120, 60, 40, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(160, 60, 40, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.arc(80, 110, 30, 0, Math.PI * 2);
        context.fill();
    }
    context.globalAlpha = 1;
    return new THREE.CanvasTexture(canvas);
}

// Procedural fog texture
export function createFogTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    const imageData = context.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < imageData.data.length; i += 4) {
        const value = 255 * (0.5 + 0.5 * Math.random()); // Gray noise
        imageData.data[i] = value;     // r
        imageData.data[i + 1] = value; // g
        imageData.data[i + 2] = value; // b
        imageData.data[i + 3] = 255 * (0.3 + 0.2 * Math.random()); // Less dense alpha
    }
    context.putImageData(imageData, 0, 0);
    return new THREE.CanvasTexture(canvas);
}

// Create alpha texture for vertical fade-out
export function createAlphaTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, 'white'); // Bottom: opaque
    gradient.addColorStop(0.9, 'white'); // 90% height: still opaque
    gradient.addColorStop(1.0, 'black'); // Top: transparent
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1);
    return texture;
}

// Create chessboard texture
export function createChessboardTexture(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    const tileSize = size / 8; // 8x8 chessboard
    context.fillStyle = '#ffffff'; // White
    context.fillRect(0, 0, size, size);
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            if ((row + col) % 2 === 1) {
                context.fillStyle = '#000000'; // Black
                context.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
            }
        }
    }
    return new THREE.CanvasTexture(canvas);
}

// Function to create a material with custom repeat
export function createMaterial(length, height, textureBase) {
    const tex = textureBase.clone();
    const repeatX = Math.round(length / 5);
    const repeatY = height / 5;
    tex.repeat.set(repeatX, repeatY);
    return new THREE.MeshLambertMaterial({
        map: tex,
        side: THREE.DoubleSide
    });
}

// Function to create a simple tree
export function createTree() {
    const trunkGeometry = new THREE.CylinderGeometry(2, 3, 10, 8);
    const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    const leavesGeometry = new THREE.ConeGeometry(15, 20, 8);
    const leavesMaterial = new THREE.MeshLambertMaterial({ color: 0x228B22 });
    const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
    leaves.position.y = 20;
    leaves.castShadow = true;
    leaves.receiveShadow = true;

    const tree = new THREE.Group();
    tree.add(trunk);
    tree.add(leaves);
    tree.scale.set(0.5, 0.5, 0.5);
    return tree;
}

// Function to compute subtle ground height
export function getGroundHeight(x, z) {
    const flatRadius = 500;
    const dist = Math.sqrt(x * x + z * z);
    if (dist <= flatRadius) return 0;
    const amplitude = 6;
    const nx = x * 0.01;
    const nz = z * 0.01;
    return amplitude * (
        0.4 * Math.sin(nx * Math.PI) * Math.cos(nz * Math.PI) +
        0.3 * Math.sin(nx * 2.3 * Math.PI + 1.2) * Math.cos(nz * 1.7 * Math.PI + 2.1) +
        0.3 * Math.sin(nx * 3.5 * Math.PI + 0.8) * Math.cos(nz * 2.9 * Math.PI + 1.5)
    );
}