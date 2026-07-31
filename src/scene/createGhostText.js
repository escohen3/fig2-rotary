import * as THREE from "three";
import { GHOST_MESSAGES } from "../content/ghostMessages.js";

const TEXTURE_WIDTH = 1024;
const TEXTURE_HEIGHT = 768;
const MAX_LINE_WIDTH = 360;
const LIFETIME = 3.6;
const FADE_IN_DURATION = 0.15;
const FADE_OUT_DURATION = 0.15;
const SUPERSEDED_FADE_DURATION = 0.15;

function wrapText(context, text) {
  const words = text.split(" ");
  const lines = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;

    if (
      context.measureText(candidate).width > MAX_LINE_WIDTH &&
      line
    ) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) lines.push(line);
  return lines;
}

function createTextTexture(message) {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_WIDTH;
  canvas.height = TEXTURE_HEIGHT;

  const context = canvas.getContext("2d");
  context.clearRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT);
  context.fillStyle = "rgba(231, 242, 248, 0.94)";
  context.font =
    '400 12px "SFMono-Regular", Consolas, "Liberation Mono", monospace';
  context.textBaseline = "top";

  const lines = wrapText(context, message.body);
  const lineHeight = 17;
  const headingHeight = 24;
  const textHeight = lines.length * lineHeight + headingHeight;
  const startY = Math.max(34, (TEXTURE_HEIGHT - textHeight) / 2);

  context.fillStyle = "rgba(137, 218, 238, 0.78)";
  context.font =
    '600 12px "SFMono-Regular", Consolas, "Liberation Mono", monospace';
  context.fillText(
    message.recipient.toUpperCase(),
    (TEXTURE_WIDTH - MAX_LINE_WIDTH) / 2,
    startY
  );

  context.fillStyle = "rgba(231, 242, 248, 0.94)";
  context.font =
    '400 12px "SFMono-Regular", Consolas, "Liberation Mono", monospace';
  for (let index = 0; index < lines.length; index += 1) {
    context.fillText(
      lines[index],
      (TEXTURE_WIDTH - MAX_LINE_WIDTH) / 2,
      startY + headingHeight + index * lineHeight
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

function createGhost(message, position, startedAt) {
  const texture = createTextTexture(message);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);

  sprite.position.copy(position);
  sprite.position.y -= 0.6;
  sprite.position.z += 0.08;
  sprite.scale.set(2.1, 1.58, 1);
  sprite.renderOrder = 20;
  sprite.userData.startedAt = startedAt;
  sprite.userData.supersededAt = null;
  sprite.userData.supersededOpacity = 0;

  return sprite;
}

function fadeOpacity(age) {
  if (age < FADE_IN_DURATION) {
    return age / FADE_IN_DURATION;
  }

  const fadeOutStartedAt = LIFETIME - FADE_OUT_DURATION;
  if (age > fadeOutStartedAt) {
    return Math.max(
      0,
      1 - (age - fadeOutStartedAt) / FADE_OUT_DURATION
    );
  }

  return 1;
}

export function createGhostTextSystem(scene) {
  const ghosts = [];
  let passageIndex = Math.floor(
    Math.random() * GHOST_MESSAGES.length
  );

  function spawn(position, elapsed) {
    for (const ghost of ghosts) {
      if (ghost.userData.supersededAt === null) {
        ghost.userData.supersededAt = elapsed;
        ghost.userData.supersededOpacity =
          ghost.material.opacity;
      }
    }

    const message = GHOST_MESSAGES[passageIndex];
    passageIndex =
      (passageIndex + 1) % GHOST_MESSAGES.length;

    const ghost = createGhost(message, position, elapsed);
    ghosts.push(ghost);
    scene.add(ghost);
  }

  function update(elapsed) {
    for (let index = ghosts.length - 1; index >= 0; index -= 1) {
      const ghost = ghosts[index];
      const age = elapsed - ghost.userData.startedAt;
      const supersededAt = ghost.userData.supersededAt;

      if (supersededAt !== null) {
        const supersededAge = elapsed - supersededAt;

        if (supersededAge >= SUPERSEDED_FADE_DURATION) {
          scene.remove(ghost);
          ghost.material.map.dispose();
          ghost.material.dispose();
          ghosts.splice(index, 1);
          continue;
        }

        ghost.material.opacity =
          ghost.userData.supersededOpacity *
          (1 - supersededAge / SUPERSEDED_FADE_DURATION);
        continue;
      }

      if (age >= LIFETIME) {
        scene.remove(ghost);
        ghost.material.map.dispose();
        ghost.material.dispose();
        ghosts.splice(index, 1);
        continue;
      }

      ghost.material.opacity = fadeOpacity(age) * 0.72;
      ghost.position.y += 0.00015;
    }
  }

  return { spawn, update };
}
