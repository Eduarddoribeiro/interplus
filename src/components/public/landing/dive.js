/*
 * Mergulho da página inicial: a rolagem move uma câmera que entra no
 * escudo de cada foto e sai na cena seguinte. Mexe direto no estilo
 * dos elementos, para não redesenhar o React a cada quadro.
 */
const DIVE = 0.85; // telas de rolagem de cada mergulho
const PHONE = 821;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const ease = (value) => value * value * (3 - 2 * value);
const sum = (list) => list.reduce((total, item) => total + item, 0);

// Passo atual e quanto já andou dentro dele
function stepAt(steps, position) {
  let index = 0;
  let inside = position;
  while (index < steps.length - 1 && inside >= steps[index]) {
    inside -= steps[index];
    index += 1;
  }
  return { index, inside };
}

/**
 * root: elemento alto da página, com .lp-stage dentro.
 * onShirtStep(passo): mudou a estampa (0 = idade).
 * onScene({ scene, step, diving }): mudou a cena.
 */
export function createDive(root, { scenes, fabric, still, onShirtStep, onScene }) {
  const stage = root.querySelector(".lp-stage");
  const layers = [...stage.querySelectorAll(".lp-scene")];
  const buttons = [...stage.querySelectorAll(".lp-target")];
  const ring = stage.querySelector(".lp-ring");
  const clock = stage.querySelector(".lp-clock");
  const clockMask = clock.querySelector("mask circle");
  const texts = [...stage.querySelectorAll(".lp-text")].map((element) => ({
    element,
    scene: Number(element.dataset.scene),
    steps: element.dataset.steps ? element.dataset.steps.split(",").map(Number) : null,
  }));

  const last = scenes.length - 1;
  const shirt = scenes.findIndex((scene) => scene.id === "camisa");
  const lesson = scenes.findIndex((scene) => scene.id === "aula");
  const holds = scenes.map((scene) => sum(scene.steps));
  const starts = scenes.map((_, index) => sum(holds.slice(0, index)) + index * DIVE);
  const total = starts[last] + holds[last];
  root.style.height = `${(total + 1) * 100}svh`;

  let width = 0;
  let height = 0;
  let frames = [];
  let position = null;
  let shirtStep = 0;
  let notified = "";
  let request = 0;

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    frames = scenes.map((scene, index) => {
      if (!scene.photo) return { x: width / 2, y: height / 2, radius: 14, fabric: true };

      const [photoWidth, photoHeight] = scene.size;
      const [crestX, crestY, crestRadius] = scene.crest;
      const area = width < PHONE ? width : width * 0.66;
      const scale = Math.max(area / photoWidth, height / photoHeight);
      const w = photoWidth * scale;
      const h = photoHeight * scale;
      const left = width - area + clamp(area / 2 - scene.focusX * w, area - w, 0);
      const top = clamp(height * 0.44 - crestY * h, height - h, 0);

      Object.assign(layers[index].querySelector(".lp-photo").style, {
        left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px`,
      });

      return { x: left + crestX * w, y: top + crestY * h, radius: Math.max(crestRadius * w, 9), left, top, w, h, area, areaLeft: width - area };
    });
  }

  // Enquadramento da cena antes do mergulho: escala e deslocamento
  function framing(index, local) {
    const frame = frames[index];
    const { camera, steps } = scenes[index];
    if (frame.fabric) return { scale: 1, x: 0, y: 0, step: 0 };
    if (!camera) {
      const scale = 1 + 0.05 * clamp(local / holds[index]);
      return { scale, x: frame.x * (1 - scale), y: frame.y * (1 - scale), step: 0 };
    }

    const { index: step, inside } = stepAt(steps, local);
    const travel = step < camera.length - 1 ? ease(clamp((inside / steps[step] - 0.55) / 0.45)) : 0;
    const from = camera[step];
    const to = camera[Math.min(step + 1, camera.length - 1)];
    const scale = mix(from[2], to[2], travel);
    const focusX = frame.left + mix(from[0], to[0], travel) * frame.w;
    const focusY = frame.top + mix(from[1], to[1], travel) * frame.h;

    return {
      scale,
      x: clamp(frame.areaLeft + frame.area / 2 - focusX * scale, width - (frame.left + frame.w) * scale, frame.areaLeft - frame.left * scale),
      y: clamp(height * 0.39 - focusY * scale, height - (frame.top + frame.h) * scale, -frame.top * scale),
      step: step + travel,
    };
  }

  function update(now) {
    const box = root.getBoundingClientRect();
    if (box.bottom < -20) return;

    const target = clamp(-box.top / height, 0, total);
    position = position == null || still ? target : mix(position, target, 0.2);
    if (Math.abs(position - target) < 0.0005) position = target;

    let index = 0;
    while (index < last && position >= starts[index + 1]) index += 1;

    const local = position - starts[index];
    const dive = index < last ? clamp((local - holds[index]) / DIVE) : 0;
    const eased = ease(dive);
    const frame = frames[index];
    const rest = framing(index, Math.min(local, holds[index]));
    const { index: step, inside } = stepAt(scenes[index].steps, local);

    layers.forEach((layer, item) => {
      layer.style.visibility = item === index || (item === index + 1 && dive > 0) ? "visible" : "hidden";
    });
    layers[index].style.clipPath = "none";
    ring.style.visibility = "hidden";

    // A câmera leva o escudo até o centro enquanto aproxima
    const crestX = frame.x * rest.scale + rest.x;
    const crestY = frame.y * rest.scale + rest.y;
    const zoom = still || frame.fabric ? 1 : (4.2 / Math.sqrt(rest.scale)) ** (eased * dive);
    const scale = rest.scale * zoom;
    const centerX = mix(crestX, width / 2, eased);
    const centerY = mix(crestY, height / 2, eased);

    if (!frame.fabric) {
      layers[index].firstElementChild.style.transform = `translate(${centerX - frame.x * scale}px,${centerY - frame.y * scale}px) scale(${scale})`;
      layers[index].style.setProperty("--shade", 1 - clamp(dive * 3));
    }

    if (dive > 0) {
      const opening = frame.radius * scale;
      const radius = dive < 0.3
        ? opening * ease(dive / 0.3)
        : opening * (Math.hypot(width, height) / opening) ** (((dive - 0.3) / 0.7) ** 1.25);
      const next = layers[index + 1];

      next.style.clipPath = `circle(${radius}px at ${centerX}px ${centerY}px)`;
      next.style.setProperty("--shade", clamp(dive * 4 - 3));
      if (!frames[index + 1].fabric) {
        const nextZoom = still ? 1 : mix(1.5, 1, eased);
        const start = framing(index + 1, 0);
        next.firstElementChild.style.transform =
          `translate(${(width / 2) * (1 - nextZoom) + start.x * nextZoom}px,${(height / 2) * (1 - nextZoom) + start.y * nextZoom}px) scale(${nextZoom * start.scale})`;
      }

      ring.style.visibility = "visible";
      ring.style.transform = `translate(${centerX}px,${centerY}px) scale(${radius / 50})`;
      ring.style.borderWidth = `${Math.min(40, 175 / Math.max(radius, 1))}px`;
    }

    updateTexts(index, step, inside, dive);

    buttons.forEach((button) => {
      const visible = Number(button.dataset.scene) === index && dive < 0.04 && (!scenes[index].camera || rest.step > 2.9);
      button.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      button.style.transform = `translate(${crestX}px,${crestY}px)`;
      button.style.setProperty("--inset", `${38 - clamp(frame.radius * rest.scale * 1.22, 17, 60)}px`);
    });

    updateClock(index, local, rest, dive, crestX, crestY);

    if (index === shirt || (index === shirt - 1 && dive > 0)) {
      const nextStep = index === shirt ? step : 0;
      if (nextStep !== shirtStep) {
        const direction = nextStep > shirtStep ? -1 : 1;
        shirtStep = nextStep;
        onShirtStep(nextStep, direction);
      }
      fabric.draw(now);
    }

    const scene = scenes[dive > 0.8 ? index + 1 : index].id;
    const key = `${scene}:${dive > 0.8 ? 0 : step}:${box.bottom < height - 40}`;
    if (key !== notified) {
      notified = key;
      onScene({ scene, step: dive > 0.8 ? 0 : step, past: box.bottom < height - 40 });
    }
  }

  // Cada texto entra e sai nas bordas do próprio passo
  function updateTexts(index, step, inside, dive) {
    const leaving = 1 - clamp(dive * 3.4);

    texts.forEach(({ element, scene, steps }) => {
      let opacity = 0;

      if (scene === index && !steps) opacity = leaving;
      else if (scene === index && steps.includes(step)) {
        const at = steps.indexOf(step);
        const entering = step === 0 || at > 0 ? 1 : clamp(inside / 0.1);
        const isLastStep = step === scenes[index].steps.length - 1;
        const going = at < steps.length - 1 ? 1 : clamp((scenes[index].steps[step] - inside) / 0.1);
        opacity = Math.min(entering, isLastStep ? leaving : going);
      } else if (scene === index + 1 && (!steps || steps[0] === 0)) opacity = clamp(dive * 5 - 4);

      element.style.opacity = opacity;
      element.style.visibility = opacity > 0.01 ? "visible" : "hidden";
      element.style.transform = `translateY(${(1 - opacity) * 16}px)`;
    });
  }

  // Cronômetro da aula: enquadra a foto e, no fim, fecha no escudo
  function updateClock(index, local, rest, dive, crestX, crestY) {
    const inLesson = index === lesson && dive < 0.05;
    const visible = inLesson || (index === lesson - 1 && dive > 0.75);
    clock.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;

    const closing = inLesson ? clamp(rest.step - 2) : 0;
    const frame = frames[lesson];
    const radius = mix(Math.min(frame.area * 0.42, height * 0.27), 38, ease(closing));
    const x = mix(frame.areaLeft + frame.area / 2, crestX, closing);
    const y = mix(height * 0.37, crestY, closing);

    clock.style.transform = `translate(${x}px,${y}px) scale(${radius / 95})`;
    clock.style.opacity = inLesson ? 1 - clamp((closing - 0.8) * 5) : clamp(dive * 4 - 3);
    clockMask.style.strokeDasharray = `${inLesson ? clamp(local / holds[lesson]) * 60 : 0} 60`;
  }

  function scrollToPosition(value) {
    window.scrollTo({
      top: root.getBoundingClientRect().top + window.scrollY + value * height,
      behavior: still ? "instant" : "smooth",
    });
  }

  const loop = (now) => {
    update(now);
    request = requestAnimationFrame(loop);
  };

  measure();
  request = requestAnimationFrame(loop);

  return {
    measure,

    goTo(sceneId, step = 0) {
      const index = scenes.findIndex((scene) => scene.id === sceneId);
      const { steps } = scenes[index];
      if (step >= steps.length) return scrollToPosition(starts[index + 1] + 0.1);
      return scrollToPosition(starts[index] + sum(steps.slice(0, step)) + Math.min(0.25, steps[step] / 2));
    },

    goToNext(index) {
      scrollToPosition(starts[index + 1] + 0.1);
    },

    destroy() {
      cancelAnimationFrame(request);
    },
  };
}
