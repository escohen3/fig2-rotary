import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
} from "postprocessing";
import { createEarth } from "./createEarth.js";
import {
  createLaserBeam,
  createLaserImpact,
  getRandomVisibleEarthDirection,
  updateLaserPulse,
} from "./laserRelay.js";
import { createStarField } from "./createStarField.js";
import { createSun } from "./createSun.js";
import {
  createMoon,
  updateMoonOrbit,
} from "./createMoon.js";
import {
  createSatelliteBeacon,
  updateSatelliteBeacon,
} from "./createSatelliteBeacon.js";
import { createGhostTextSystem } from "./createGhostText.js";
import { disposeMaterial } from "./disposeMaterial.js";

const MODEL_PATH = "/models/satellite3.glb";
const EARTH_RADIUS = 5.5;

const clampPixelRatio = () =>
  Math.min(window.devicePixelRatio || 1, 2);

export function createSatelliteScene(mount) {

    // --------------------------------------------------
    // Scene
    // --------------------------------------------------

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x010205);
    const ghostText = createGhostTextSystem(scene);

    const camera = new THREE.PerspectiveCamera(
      36,
      mount.clientWidth / mount.clientHeight,
      0.01,
      250
    );

    /*
     * Camera sits above the Earth and looks slightly down.
     * Satellite remains near the upper-center of frame.
     */
    camera.position.set(0, 2.1, 8.8);

    const cinematicTarget = new THREE.Vector3(
      0,
      0.5,
      -0.35
    );

    camera.lookAt(cinematicTarget);

    // --------------------------------------------------
    // Renderer
    // --------------------------------------------------

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });

    renderer.setSize(
      mount.clientWidth,
      mount.clientHeight
    );

    renderer.setPixelRatio(clampPixelRatio());

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    mount.appendChild(renderer.domElement);

    // --------------------------------------------------
    // Controls
    // --------------------------------------------------

    const controls = new OrbitControls(
      camera,
      renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.045;

    controls.enablePan = false;
    controls.enableZoom = true;

    controls.minDistance = 3.2;
    controls.maxDistance = 14;

    /*
     * Prevent the user from rotating completely underneath
     * the Earth/satellite composition.
     */
    controls.minPolarAngle =
      THREE.MathUtils.degToRad(20);

    controls.maxPolarAngle =
      THREE.MathUtils.degToRad(125);

    controls.rotateSpeed = 0.42;
    controls.zoomSpeed = 0.65;

    controls.target.copy(cinematicTarget);
    controls.enabled = false;
    controls.update();

    const enableControls = () => {
      controls.enabled = true;
    };

    renderer.domElement.addEventListener(
      "pointerdown",
      enableControls,
      { once: true }
    );

    renderer.domElement.addEventListener(
      "wheel",
      enableControls,
      {
        once: true,
        passive: true,
      }
    );

    // --------------------------------------------------
    // Lighting
    // --------------------------------------------------

    /*
     * Minimal ambient light keeps the shadowed side readable
     * without flattening the planet.
     */
    const ambientLight = new THREE.AmbientLight(
      0x9eb6cf,
      0.025
    );

    scene.add(ambientLight);

    /*
     * Sunlight from camera-right.
     *
     * Because the light comes predominantly from the side,
     * Earth receives a strong 50/50 light-dark division.
     */
    const sunlight = new THREE.DirectionalLight(
      0xfff1d7,
      8.2
    );

    sunlight.position.set(12, 1.5, 1);
    scene.add(sunlight);

    /*
     * Aim the sunlight toward Earth rather than the origin.
     */
    const sunlightTarget = new THREE.Object3D();
    sunlightTarget.position.set(0, -7.35, -4.8);

    scene.add(sunlightTarget);
    sunlight.target = sunlightTarget;

    /*
     * Weak blue bounce from Earth onto the satellite.
     */
    const earthBounce = new THREE.DirectionalLight(
      0x4f88cf,
      0.34
    );

    earthBounce.position.set(0, -8, 4);
    scene.add(earthBounce);

    /*
     * Very subtle edge separation on the satellite.
     */
    const rimLight = new THREE.DirectionalLight(
      0x91a8d4,
      0.16
    );

    rimLight.position.set(-7, 4, -9);
    scene.add(rimLight);

    // --------------------------------------------------
    // Stars
    // --------------------------------------------------

    const stars = createStarField();
    scene.add(stars);

    // --------------------------------------------------
    // Earth
    // --------------------------------------------------

    const earth = createEarth();
    scene.add(earth);

    // --------------------------------------------------
// Laser relay system
// --------------------------------------------------

const incomingLaser = createLaserBeam();
const outgoingLaser = createLaserBeam();

scene.add(incomingLaser);
scene.add(outgoingLaser);

const incomingEarthImpact = createLaserImpact();
const outgoingEarthImpact = createLaserImpact();
const satelliteLaserImpact = createLaserImpact();

scene.add(incomingEarthImpact);
scene.add(outgoingEarthImpact);
scene.add(satelliteLaserImpact);

const laserState = {
  burstStartedAt: Number.NEGATIVE_INFINITY,
  nextBurstAt: THREE.MathUtils.randFloat(2, 4),
  missesSatellite: false,
  textEmitted: false,
  missOffset: new THREE.Vector3(),
  uplinkDirection: new THREE.Vector3(),
  downlinkDirection: new THREE.Vector3(),
};

for (const effect of [
  incomingLaser,
  outgoingLaser,
  incomingEarthImpact,
  outgoingEarthImpact,
  satelliteLaserImpact,
]) {
  effect.visible = false;
}

    // --------------------------------------------------
    // Visible Sun
    // --------------------------------------------------

    const { sun, sunHalo } = createSun();
    const moon = createMoon();
    scene.add(sun, sunHalo, moon);

    // --------------------------------------------------
    // Postprocessing
    // --------------------------------------------------

    const composer = new EffectComposer(renderer);

    const renderPass = new RenderPass(scene, camera);

    const bloomEffect = new BloomEffect({
      intensity: 1.1,
      luminanceThreshold: 1.18,
      luminanceSmoothing: 0.26,
      mipmapBlur: true,
    });

    const bloomPass = new EffectPass(
      camera,
      bloomEffect
    );

    composer.addPass(renderPass);
    composer.addPass(bloomPass);

    composer.setSize(
      mount.clientWidth,
      mount.clientHeight
    );

    // --------------------------------------------------
    // Satellite
    // --------------------------------------------------

    const loader = new GLTFLoader();
    const satelliteBeacon = createSatelliteBeacon();
    scene.add(satelliteBeacon);

    let satellite = null;
    let modelLoaded = false;
    let animationFrameId = null;

    loader.load(
      MODEL_PATH,

      (gltf) => {
        satellite = gltf.scene;

        satellite.traverse((object) => {
          if (!object.isMesh) return;

          object.frustumCulled = true;

          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material) => {
            if (!material) return;

            material.side = THREE.DoubleSide;

            if ("metalness" in material) {
              material.metalness = Math.min(
                material.metalness,
                0.5
              );
            }

            if ("roughness" in material) {
              material.roughness = Math.max(
                material.roughness,
                0.42
              );
            }

            if (material.map) {
              material.map.colorSpace =
                THREE.SRGBColorSpace;
            }

            material.needsUpdate = true;
          });
        });

        const box = new THREE.Box3().setFromObject(
          satellite
        );

        const center = box.getCenter(
          new THREE.Vector3()
        );

        const size = box.getSize(
          new THREE.Vector3()
        );

        satellite.position.sub(center);

        const largestDimension = Math.max(
          size.x,
          size.y,
          size.z
        );

        /*
         * Slightly smaller than the prior version.
         * This places the satellite near the upper-center
         * rather than dominating the scene.
         */
        satellite.scale.setScalar(
          2.65 / largestDimension
        );

        satellite.rotation.set(
          THREE.MathUtils.degToRad(-7),
          THREE.MathUtils.degToRad(-22),
          THREE.MathUtils.degToRad(-9)
        );

        /*
         * Raise the satellite above the Earth.
         */
        satellite.position.set(0, 1.55, -0.25);

        scene.add(satellite);

        modelLoaded = true;
      },

      (event) => {
        if (!event.total) return;

        const percentage = Math.round(
          (event.loaded / event.total) * 100
        );

        console.log(
          `Satellite loading: ${percentage}%`
        );
      },

      (error) => {
        console.error(
          "Could not load satellite.glb:",
          error
        );
      }
    );

    // --------------------------------------------------
    // Animation
    // --------------------------------------------------

    const clock = new THREE.Clock();

    const cameraStart = new THREE.Vector3(
      0,
      2.1,
      8.8
    );

const satelliteLaserPoint = new THREE.Vector3();
const earthIncomingPoint = new THREE.Vector3();
const earthOutgoingPoint = new THREE.Vector3();
const missedLaserDirection = new THREE.Vector3();

const localIncomingPoint = new THREE.Vector3();
const localOutgoingPoint = new THREE.Vector3();

const earthSurfaceRadius = EARTH_RADIUS + 0.09;

    function animate() {
      animationFrameId =
        requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      // Stars should feel nearly stationary.
      stars.rotation.y = elapsed * 0.0015;

      // Earth rotates slowly beneath the satellite.
      earth.userData.surface.rotation.y +=
        delta * 0.018;

      earth.userData.nightLayer.rotation.y +=
        delta * 0.018;

      earth.userData.cloudLayer.rotation.y +=
        delta * 0.0225;

      // Subtle sun shimmer.
      sun.scale.setScalar(
        1 + Math.sin(elapsed * 0.8) * 0.01
      );
      sun.rotation.y += delta * 0.04;
      updateMoonOrbit(moon, earth, elapsed, delta);

      sunHalo.material.opacity =
        0.15 +
        Math.sin(elapsed * 0.8) * 0.018;

      if (satellite && modelLoaded) {
        /*
         * Slow station-keeping drift.
         * Avoids the showroom-spin feeling.
         */
        satellite.rotation.y += delta * 0.024;

        satellite.rotation.x =
          THREE.MathUtils.degToRad(-7) +
          Math.sin(elapsed * 0.11) * 0.008;

        satellite.rotation.z =
          THREE.MathUtils.degToRad(-9) +
          Math.sin(elapsed * 0.08) * 0.006;

        satellite.position.x =
          Math.sin(elapsed * 0.09) * 0.025;

        satellite.position.y =
          1.55 +
          Math.sin(elapsed * 0.12) * 0.018;

        updateSatelliteBeacon(
          satelliteBeacon,
          satellite,
          elapsed
        );
      }

      if (!controls.enabled) {
        /*
         * Camera drifts while maintaining the downward,
         * Earth-below composition.
         */
        camera.position.x =
          cameraStart.x +
          Math.sin(elapsed * 0.065) * 0.1;

        camera.position.y =
          cameraStart.y +
          Math.sin(elapsed * 0.055) * 0.045;

        camera.position.z =
          cameraStart.z +
          Math.cos(elapsed * 0.045) * 0.08;

        camera.lookAt(cinematicTarget);
      } else {
        controls.update();
      }

      // --------------------------------------------------
      // Discrete Earth → satellite → Earth message bursts
      // --------------------------------------------------

      if (satellite && modelLoaded) {
        if (elapsed >= laserState.nextBurstAt) {
          laserState.burstStartedAt = elapsed;
          laserState.nextBurstAt =
            elapsed + THREE.MathUtils.randFloat(2, 4);
          laserState.missesSatellite = Math.random() < 0.25;
          laserState.textEmitted = false;

          const missSide = Math.random() < 0.5 ? -1 : 1;
          laserState.missOffset.set(
            missSide * THREE.MathUtils.randFloat(0.65, 0.95),
            THREE.MathUtils.randFloat(-0.15, 0.3),
            0
          );

          laserState.uplinkDirection.copy(
            getRandomVisibleEarthDirection(earth, camera)
          );
          laserState.downlinkDirection.copy(
            getRandomVisibleEarthDirection(earth, camera)
          );

          let attempts = 0;
          while (
            laserState.uplinkDirection.angleTo(
              laserState.downlinkDirection
            ) < THREE.MathUtils.degToRad(28) &&
            attempts < 20
          ) {
            laserState.downlinkDirection.copy(
              getRandomVisibleEarthDirection(earth, camera)
            );
            attempts += 1;
          }
        }

        localIncomingPoint
          .copy(laserState.uplinkDirection)
          .multiplyScalar(earthSurfaceRadius);
        localOutgoingPoint
          .copy(laserState.downlinkDirection)
          .multiplyScalar(earthSurfaceRadius);

        earthIncomingPoint.copy(localIncomingPoint);
        earthOutgoingPoint.copy(localOutgoingPoint);
        earth.localToWorld(earthIncomingPoint);
        earth.localToWorld(earthOutgoingPoint);

        // Hits target the body; misses travel visibly beside it.
        satellite.getWorldPosition(satelliteLaserPoint);
        satelliteLaserPoint.y -= 0.32;

        if (laserState.missesSatellite) {
          satelliteLaserPoint.add(laserState.missOffset);
          missedLaserDirection
            .subVectors(
              satelliteLaserPoint,
              earthIncomingPoint
            )
            .normalize();
          satelliteLaserPoint.addScaledVector(
            missedLaserDirection,
            12
          );
        }

        const burstElapsed =
          elapsed - laserState.burstStartedAt;
        const pulseDuration = 0.3;
        const trailDuration = 0.11;
        const relayDelay = 0.34;

        updateLaserPulse(
          incomingLaser,
          earthIncomingPoint,
          satelliteLaserPoint,
          burstElapsed,
          pulseDuration,
          trailDuration
        );
        if (laserState.missesSatellite) {
          outgoingLaser.visible = false;
        } else {
          updateLaserPulse(
            outgoingLaser,
            satelliteLaserPoint,
            earthOutgoingPoint,
            burstElapsed - relayDelay,
            pulseDuration,
            trailDuration
          );
        }

        incomingEarthImpact.visible =
          burstElapsed >= 0 && burstElapsed < 0.16;
        incomingEarthImpact.position.copy(earthIncomingPoint);

        satelliteLaserImpact.visible =
          !laserState.missesSatellite &&
          burstElapsed >= relayDelay - 0.08 &&
          burstElapsed < relayDelay + 0.14;
        satelliteLaserImpact.position.copy(satelliteLaserPoint);

        if (
          !laserState.missesSatellite &&
          !laserState.textEmitted &&
          burstElapsed >= relayDelay
        ) {
          ghostText.spawn(satelliteLaserPoint, elapsed);
          laserState.textEmitted = true;
        }

        const downlinkArrival =
          relayDelay + pulseDuration;
        outgoingEarthImpact.visible =
          !laserState.missesSatellite &&
          burstElapsed >= downlinkArrival - 0.04 &&
          burstElapsed < downlinkArrival + 0.18;
        outgoingEarthImpact.position.copy(earthOutgoingPoint);

        const impactPulse =
          0.9 + Math.sin(elapsed * 28) * 0.16;
        incomingEarthImpact.scale.setScalar(impactPulse);
        outgoingEarthImpact.scale.setScalar(impactPulse);
        satelliteLaserImpact.scale.setScalar(impactPulse);
      }

      ghostText.update(elapsed);
      composer.render(delta);
    }

    animate();

    // --------------------------------------------------
    // Resize
    // --------------------------------------------------

    function handleResize() {
      const width = mount.clientWidth;
      const height = mount.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
      renderer.setPixelRatio(clampPixelRatio());

      composer.setSize(width, height);
    }

    window.addEventListener(
      "resize",
      handleResize
    );

    // --------------------------------------------------
    // Cleanup
    // --------------------------------------------------

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      window.removeEventListener(
        "resize",
        handleResize
      );

      renderer.domElement.removeEventListener(
        "pointerdown",
        enableControls
      );

      renderer.domElement.removeEventListener(
        "wheel",
        enableControls
      );

      controls.dispose();
      composer.dispose();

      scene.traverse((object) => {
        if (
          object.isMesh ||
          object.isPoints
        ) {
          object.geometry?.dispose();

          const materials = Array.isArray(
            object.material
          )
            ? object.material
            : [object.material];

          materials.forEach(disposeMaterial);
        }

        if (object.isSprite) {
          disposeMaterial(object.material);
        }
      });

      renderer.dispose();

      if (
        renderer.domElement.parentNode === mount
      ) {
        mount.removeChild(renderer.domElement);
      }
    };
}
