import * as THREE from "three";
import { createRadialGlowTexture } from "./createRadialGlowTexture.js";

function createStarLayer({
  count,
  size,
  opacity,
  intensity,
  colors,
}) {
  const positions = new Float32Array(count * 3);
  const vertexColors = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const radius = THREE.MathUtils.randFloat(30, 100);
    const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    const index = i * 3;

    positions[index] =
      radius * Math.sin(phi) * Math.cos(theta);
    positions[index + 1] = radius * Math.cos(phi);
    positions[index + 2] =
      radius * Math.sin(phi) * Math.sin(theta);

    const color = colors[
      Math.floor(Math.random() * colors.length)
    ];
    const brightness = THREE.MathUtils.randFloat(0.72, 1);

    vertexColors[index] = color.r * intensity * brightness;
    vertexColors[index + 1] =
      color.g * intensity * brightness;
    vertexColors[index + 2] =
      color.b * intensity * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3)
  );
  geometry.setAttribute(
    "color",
    new THREE.BufferAttribute(vertexColors, 3)
  );

  const material = new THREE.PointsMaterial({
    map: createRadialGlowTexture(32),
    size,
    vertexColors: true,
    sizeAttenuation: true,
    transparent: true,
    opacity,
    alphaTest: 0.025,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  return new THREE.Points(geometry, material);
}

export function createStarField(count = 7200) {
  const starField = new THREE.Group();

  const neutral = [
    new THREE.Color(0xe8efff),
    new THREE.Color(0xffffff),
  ];
  const varied = [
    new THREE.Color(0xb9d5ff),
    new THREE.Color(0xffffff),
    new THREE.Color(0xffe0b5),
  ];

  starField.add(
    createStarLayer({
      count: Math.floor(count * 0.78),
      size: 0.065,
      opacity: 0.72,
      intensity: 1.1,
      colors: neutral,
    }),
    createStarLayer({
      count: Math.floor(count * 0.19),
      size: 0.12,
      opacity: 0.95,
      intensity: 1.65,
      colors: varied,
    }),
    createStarLayer({
      count: Math.floor(count * 0.03),
      size: 0.22,
      opacity: 1,
      intensity: 2.5,
      colors: varied,
    })
  );

  return starField;
}
