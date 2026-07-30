import * as THREE from "three";
import { createRadialGlowTexture } from "./createRadialGlowTexture.js";

export function createSatelliteBeacon() {
  const beacon = new THREE.Group();

  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 20, 20),
    new THREE.MeshBasicMaterial({
      color: 0xff1208,
      toneMapped: false,
    })
  );

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture(64),
      color: 0xff1808,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  glow.scale.set(0.28, 0.28, 0.28);

  const light = new THREE.PointLight(0xff1608, 0.2, 1.2, 2);

  beacon.add(glow, lens, light);
  beacon.userData = { glow, lens, light };
  beacon.visible = false;

  return beacon;
}

export function updateSatelliteBeacon(beacon, satellite, elapsed) {
  satellite.getWorldPosition(beacon.position);

  // Camera-facing panel, slightly above the satellite's center.
  beacon.position.x -= 0.0;
  beacon.position.y += -0.06;
  beacon.position.z += 0.0;
  beacon.visible = true;

  const pulse = Math.pow(
    Math.max(0, Math.sin(elapsed * Math.PI * 2.35)),
    12
  );

  beacon.userData.glow.material.opacity =
    0.12 + pulse * 0.78;
  beacon.userData.glow.scale.setScalar(
    0.22 + pulse * 0.16
  );
  beacon.userData.lens.scale.setScalar(0.9 + pulse * 0.3);
  beacon.userData.light.intensity = 0.15 + pulse * .4;
}
