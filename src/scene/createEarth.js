import * as THREE from "three";

const EARTH_RADIUS = 5.5;

export function createEarth() {
  const loader = new THREE.TextureLoader();
  const day = loader.load("/images/2k_earth_daymap.jpg");
  const night = loader.load("/images/2k_earth_nightmap.jpg");
  const clouds = loader.load("/images/2k_earth_clouds.jpg");
  const specular = loader.load("/images/2k_earth_specular_map.png");

  day.colorSpace = THREE.SRGBColorSpace;
  night.colorSpace = THREE.SRGBColorSpace;
  clouds.colorSpace = THREE.SRGBColorSpace;

  for (const texture of [day, night, clouds, specular]) {
    texture.anisotropy = 8;
  }

  const earth = new THREE.Group();
  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS, 128, 128),
    new THREE.MeshPhongMaterial({
      map: day,
      specularMap: specular,
      specular: new THREE.Color(0x4d5966),
      shininess: 22,
    })
  );

  const nightLayer = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS + 0.005, 128, 128),
    new THREE.MeshBasicMaterial({
      map: night,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      depthWrite: false,
    })
  );

  const cloudLayer = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS + 0.035, 128, 128),
    new THREE.MeshPhongMaterial({
      map: clouds,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS + 0.13, 128, 128),
    new THREE.MeshBasicMaterial({
      color: 0x4d9cff,
      transparent: true,
      opacity: 0.11,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      depthWrite: false,
    })
  );

  earth.add(surface, nightLayer, cloudLayer, atmosphere);
  earth.position.set(0, -7.35, -4.8);
  earth.rotation.set(
    THREE.MathUtils.degToRad(7),
    THREE.MathUtils.degToRad(-74),
    THREE.MathUtils.degToRad(-4)
  );
  earth.userData = { surface, cloudLayer, nightLayer, atmosphere };

  return earth;
}
