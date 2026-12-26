import * as THREE from 'three';
const mats = {};
export const mat = c => mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
export const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
