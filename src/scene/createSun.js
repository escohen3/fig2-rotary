import * as THREE from "three";
import { createRadialGlowTexture } from "./createRadialGlowTexture.js";

export function createSun() {
  const texture = new THREE.TextureLoader().load(
    "/images/2k_sun.jpg"
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 64, 64),
    new THREE.MeshBasicMaterial({
      map: texture,
      color: new THREE.Color(2.8, 2.15, 1.35),
      toneMapped: false,
    })
  );
  sun.position.set(7.5, 4.2, -12);

  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture(256),
      color: 0xffb85c,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  sunHalo.position.copy(sun.position);
  sunHalo.scale.set(1.1, 1.1, 1.1);

  return { sun, sunHalo };
}
