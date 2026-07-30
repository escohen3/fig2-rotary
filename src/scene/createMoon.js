import * as THREE from "three";

const ORBIT_RADIUS = 13;
const ORBIT_INCLINATION = THREE.MathUtils.degToRad(61);
const ORBIT_SPEED = 0.08;
const ORBIT_START_ANGLE = 2.03;

export function createMoon() {
  const texture = new THREE.TextureLoader().load(
    "/images/2k_moon.jpg"
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 64, 64),
    new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.92,
      metalness: 0,
    })
  );

  moon.position.set(-5.8, 2.8, -10);
  moon.rotation.set(
    THREE.MathUtils.degToRad(8),
    THREE.MathUtils.degToRad(-25),
    THREE.MathUtils.degToRad(-4)
  );

  return moon;
}

export function updateMoonOrbit(moon, earth, elapsed, delta) {
  const angle =
    ORBIT_START_ANGLE + elapsed * ORBIT_SPEED;
  const horizontalDistance =
    Math.sin(angle) *
    ORBIT_RADIUS *
    Math.cos(ORBIT_INCLINATION);

  moon.position.set(
    earth.position.x + Math.cos(angle) * ORBIT_RADIUS,
    earth.position.y +
      Math.sin(angle) *
        ORBIT_RADIUS *
        Math.sin(ORBIT_INCLINATION),
    earth.position.z - horizontalDistance
  );

  moon.rotation.y += delta * 0.012;
}
