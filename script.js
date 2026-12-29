const wishes = [
  "Chúc mừng năm mới 2027",
  "An khang thịnh vượng",
  "Vạn sự như ý",
  "Sức khỏe dồi dào",
  "Gia đình luôn hạnh phúc",
  "Công việc thuận lợi",
  "Tiền vào như nước",
];

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const wishEl = document.getElementById("wish");
const dotsEl = document.getElementById("dots");
const stage = document.querySelector(".stage");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const sampler = document.createElement("canvas");
const sampleCtx = sampler.getContext("2d", { willReadFrequently: true });

const particles = [];
const fireworks = [];
const sparks = [];
const flashes = [];
const stars = [];
const transitions = ["assemble", "morph", "cascade", "spiral"];

let width = 0;
let height = 0;
let dpr = 1;
let wishIndex = 0;
let phase = "gather";
let phaseTime = 0;
let phaseDuration = 2.2;
let lastTime = 0;
let running = false;
let frameId = 0;
let fireworkIn = 0.2;
let resizeTimer = 0;
let lastTransition = "";
let pendingTransition = "assemble";

function random(min, max) {
  return min + Math.random() * (max - min);
}

function isPhoneLandscape() {
  return width > height && height <= 540;
}

function viewportSize() {
  const view = window.visualViewport;
  return {
    width: Math.round(view ? view.width : window.innerWidth),
    height: Math.round(view ? view.height : window.innerHeight),
  };
}

function syncLayoutClass() {
  document.documentElement.classList.toggle("is-phone-landscape", isPhoneLandscape());
}

function resize() {
  const size = viewportSize();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = size.width;
  height = size.height;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  syncLayoutClass();
  seedStars();
}

function seedStars() {
  stars.length = 0;
  const count = Math.round((width * height) / 16000);
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random(0, width),
      y: random(0, height),
      size: random(0.5, 1.5),
      phase: random(0, Math.PI * 2),
      speed: random(1.1, 2.6),
    });
  }
}

function renderDots() {
  if (dotsEl.childElementCount !== wishes.length) {
    dotsEl.replaceChildren();
    wishes.forEach(() => {
      const dot = document.createElement("span");
      dot.className = "dot";
      dotsEl.appendChild(dot);
    });
  }

  Array.from(dotsEl.children).forEach((dot, index) => {
    dot.classList.toggle("is-active", index === wishIndex % wishes.length);
  });
}

function wrapWish(text, maxWidth, fontSize) {
  sampleCtx.font = `700 ${fontSize}px "Be Vietnam Pro", sans-serif`;
  if (sampleCtx.measureText(text).width <= maxWidth) return [text];

  const words = text.split(" ");
  const lines = [];
  let current = "";
  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (sampleCtx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);

  if (lines.length === 2) {
    let best = lines;
    let bestScore = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const first = words.slice(0, i).join(" ");
      const second = words.slice(i).join(" ");
      const firstWidth = sampleCtx.measureText(first).width;
      const secondWidth = sampleCtx.measureText(second).width;
      if (firstWidth <= maxWidth && secondWidth <= maxWidth) {
        const score = Math.abs(firstWidth - secondWidth);
        if (score < bestScore) {
          bestScore = score;
          best = [first, second];
        }
      }
    }
    return best;
  }

  return lines;
}

function sampleChar(char, originX, originY, fontSize, charIndex, gap, points) {
  const charWidth = sampleCtx.measureText(char).width;
  if (char === " " || charWidth < 1) return charWidth;

  const left = Math.max(0, Math.floor(originX - 3));
  const top = Math.max(0, Math.floor(originY - fontSize * 0.85));
  const boxW = Math.min(sampler.width - left, Math.ceil(charWidth + 8));
  const boxH = Math.min(sampler.height - top, Math.ceil(fontSize * 1.5));
  const pixels = sampleCtx.getImageData(left, top, boxW, boxH).data;
  const cx = originX + charWidth / 2;
  const cy = originY;

  for (let y = 0; y < boxH; y += gap) {
    for (let x = 0; x < boxW; x += gap) {
      if (pixels[(y * boxW + x) * 4 + 3] > 140) {
        points.push({
          x: left + x,
          y: top + y,
          cx,
          cy,
          charIndex,
        });
      }
    }
  }

  return charWidth;
}

function sampleWish(text) {
  const landscape = isPhoneLandscape();
  const maxWidth = width * (landscape ? 0.72 : 0.86);
  const maxFont = landscape
    ? Math.min(46, height * 0.145)
    : Math.min(58, width * 0.105);
  let fontSize = Math.max(22, maxFont);
  let lines = wrapWish(text, maxWidth, fontSize);

  while (
    fontSize > 20 &&
    (lines.length > (landscape ? 2 : 3) ||
      lines.some((line) => {
        sampleCtx.font = `700 ${fontSize}px "Be Vietnam Pro", sans-serif`;
        return sampleCtx.measureText(line).width > maxWidth;
      }))
  ) {
    fontSize -= 2;
    lines = wrapWish(text, maxWidth, fontSize);
  }

  const lineHeight = fontSize * 1.22;
  sampler.width = Math.ceil(width);
  sampler.height = Math.ceil(height);
  sampleCtx.font = `700 ${fontSize}px "Be Vietnam Pro", sans-serif`;
  sampleCtx.textAlign = "left";
  sampleCtx.textBaseline = "middle";
  sampleCtx.fillStyle = "#fff";

  const topPad = landscape ? 58 : 108;
  const bottomPad = landscape ? 64 : 92;
  const centerY = (topPad + (height - bottomPad)) / 2;
  const startY = centerY - ((lines.length - 1) * lineHeight) / 2;
  const gap = 3;
  const points = [];
  let charIndex = 0;

  lines.forEach((line, lineIndex) => {
    const lineWidth = sampleCtx.measureText(line).width;
    let cursorX = width / 2 - lineWidth / 2;
    const lineY = startY + lineIndex * lineHeight;

    Array.from(line).forEach((char) => {
      sampleCtx.clearRect(0, 0, sampler.width, sampler.height);
      sampleCtx.fillText(char, cursorX, lineY);
      cursorX += sampleChar(char, cursorX, lineY, fontSize, charIndex, gap, points);
      if (char !== " ") charIndex += 1;
    });
  });

  return points;
}

function setWishCaption(text) {
  wishEl.classList.remove("is-in");
  wishEl.textContent = text;
  window.requestAnimationFrame(() => {
    wishEl.classList.add("is-in");
  });
}

function pickTransition() {
  const pool = particles.length
    ? transitions
    : transitions.filter((name) => name !== "morph");
  let next = pool[Math.floor(Math.random() * pool.length)];
  if (next === lastTransition) {
    next = pool[(pool.indexOf(next) + 1) % pool.length];
  }
  lastTransition = next;
  return next;
}

function startPose(point, mode) {
  if (mode === "assemble") {
    return {
      x: point.cx + random(-18, 18),
      y: point.cy + random(-24, 28),
      delay: point.charIndex * 0.07 + random(0, 0.06),
      spin: random(0.6, 1.4) * (Math.random() < 0.5 ? -1 : 1),
    };
  }

  if (mode === "cascade") {
    return {
      x: point.x + random(-36, 36),
      y: point.y - random(90, Math.min(240, height * 0.34)),
      delay: (point.x / Math.max(width, 1)) * 0.42 + random(0, 0.08),
      spin: random(0.2, 0.8),
    };
  }

  const angle = random(0, Math.PI * 2);
  const radius = random(Math.min(width, height) * 0.22, Math.min(width, height) * 0.46);
  return {
    x: width / 2 + Math.cos(angle) * radius,
    y: height / 2 + Math.sin(angle) * radius * 0.78,
    delay: (point.x / Math.max(width, 1)) * 0.32 + random(0, 0.1),
    spin: random(1.1, 2.1) * (Math.random() < 0.5 ? -1 : 1),
  };
}

function makeParticle(point, mode) {
  const pose = startPose(point, mode);
  return {
    x: pose.x,
    y: pose.y,
    sx: pose.x,
    sy: pose.y,
    tx: point.x,
    ty: point.y,
    vx: 0,
    vy: 0,
    delay: pose.delay,
    spin: pose.spin,
    size: random(1.2, 2.05),
    hue: random(38, 52),
    twinkle: random(0, Math.PI * 2),
  };
}

function maxDelay() {
  return particles.reduce((max, particle) => Math.max(max, particle.delay), 0);
}

function morphWish(points) {
  const sources = particles
    .slice()
    .sort((a, b) => a.x - b.x || a.y - b.y);
  const targets = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const next = [];
  const shared = Math.min(sources.length, targets.length);

  for (let i = 0; i < shared; i += 1) {
    const particle = sources[i];
    const point = targets[i];
    particle.sx = particle.x;
    particle.sy = particle.y;
    particle.tx = point.x;
    particle.ty = point.y;
    particle.delay = random(0, 0.28);
    particle.spin = random(0.4, 1.1) * (Math.random() < 0.5 ? -1 : 1);
    next.push(particle);
  }

  for (let i = shared; i < targets.length; i += 1) {
    const donor = sources[i % Math.max(sources.length, 1)];
    const particle = makeParticle(targets[i], "assemble");
    if (donor) {
      particle.x = donor.x;
      particle.y = donor.y;
      particle.sx = donor.x;
      particle.sy = donor.y;
    }
    next.push(particle);
  }

  for (let i = shared; i < sources.length; i += 1) {
    const leftover = sources[i];
    sparks.push({
      x: leftover.x,
      y: leftover.y,
      vx: random(-80, 80),
      vy: random(-90, 20),
      life: random(0.45, 0.8),
      hue: leftover.hue,
      size: leftover.size,
      trail: false,
      crackle: false,
    });
  }

  particles.length = 0;
  next.forEach((particle) => particles.push(particle));
  phase = "morph";
  phaseTime = 0;
  phaseDuration = 1.35 + maxDelay();
}

function spawnWish(mode) {
  const text = wishes[wishIndex % wishes.length];
  const points = sampleWish(text);
  setWishCaption(text);
  renderDots();

  if (mode === "morph" && particles.length) {
    morphWish(points);
    launchSalvo(2);
    return;
  }

  particles.length = 0;
  points.forEach((point) => {
    particles.push(makeParticle(point, mode === "morph" ? "assemble" : mode));
  });

  phase = "gather";
  phaseTime = 0;
  phaseDuration = 1.45 + maxDelay();
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function updateParticles(dt) {
  particles.forEach((particle) => {
    particle.twinkle += dt * 5;

    if (phase === "gather" || phase === "morph") {
      const local = Math.max(0, phaseTime - particle.delay);
      const travel = phase === "morph" ? 1.05 : 1.2;
      const t = Math.min(1, local / travel);
      const e = easeOutCubic(t);
      const swirl = (1 - e) * particle.spin;
      const mx = particle.sx + (particle.tx - particle.sx) * e;
      const my = particle.sy + (particle.ty - particle.sy) * e;
      const dx = mx - particle.tx;
      const dy = my - particle.ty;
      const ang = swirl * (1 - e) * 1.6;
      particle.x = particle.tx + dx * Math.cos(ang) - dy * Math.sin(ang);
      particle.y = particle.ty + dx * Math.sin(ang) + dy * Math.cos(ang);
    } else if (phase === "hold") {
      const follow = 1 - Math.exp(-16 * dt);
      particle.x += (particle.tx - particle.x) * follow;
      particle.y += (particle.ty - particle.y) * follow;
      const wave = Math.sin(particle.twinkle + particle.tx * 0.04);
      particle.x += wave * 0.08;
      particle.y += Math.cos(particle.twinkle * 0.7) * 0.06;
    } else {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 46 * dt;
      particle.vx *= Math.exp(-0.35 * dt);
    }
  });
}

function releaseParticles() {
  particles.forEach((particle) => {
    const angle = Math.atan2(particle.y - height / 2, particle.x - width / 2) + random(-0.4, 0.4);
    const speed = random(70, 220);
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed - 40;
  });
  phase = "release";
  phaseTime = 0;
  phaseDuration = 0.85;
}

function fireworkHue() {
  return Math.random() < 0.22 ? random(330, 358) : random(8, 54);
}

function launchFirework(tx, ty) {
  const kinds = ["burst", "ring", "willow", "palm", "peony", "crackle"];
  const targetX = tx == null ? random(width * 0.14, width * 0.86) : tx;
  const targetY = ty == null
    ? random(height * 0.07, isPhoneLandscape() ? height * 0.22 : height * 0.24)
    : ty;
  fireworks.push({
    x: targetX + random(-42, 42),
    y: height + 12,
    tx: targetX,
    ty: targetY,
    speed: random(300, 470),
    hue: fireworkHue(),
    kind: kinds[Math.floor(Math.random() * kinds.length)],
    trail: [],
    angle: -Math.PI / 2,
  });
}

function launchSalvo(count) {
  for (let i = 0; i < count; i += 1) launchFirework();
}

function pushSpark(spark) {
  if (sparks.length > 520) sparks.shift();
  sparks.push(spark);
}

function explode(firework) {
  const mobile = width < 600;
  flashes.push({
    x: firework.tx,
    y: firework.ty,
    life: 0.3,
    hue: firework.hue,
  });

  if (firework.kind === "palm") {
    const arms = mobile ? 8 : 11;
    for (let i = 0; i < arms; i += 1) {
      const angle = -Math.PI / 2 + (i - (arms - 1) / 2) * 0.22;
      const speed = random(120, 210);
      pushSpark({
        x: firework.tx,
        y: firework.ty,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: random(1.3, 1.9),
        hue: firework.hue + random(-8, 10),
        size: random(2.1, 3.2),
        trail: true,
        crackle: false,
      });
    }
    return;
  }

  const count =
    firework.kind === "peony"
      ? mobile ? 70 : 96
      : firework.kind === "ring"
        ? mobile ? 48 : 64
        : mobile ? 58 : 88;

  for (let i = 0; i < count; i += 1) {
    const angle =
      firework.kind === "ring"
        ? (Math.PI * 2 * i) / count
        : random(0, Math.PI * 2);
    const speed =
      firework.kind === "willow"
        ? random(34, 120)
        : firework.kind === "ring"
          ? random(80, 128)
          : firework.kind === "peony"
            ? random(40, 160)
            : random(50, 190);
    pushSpark({
      x: firework.tx,
      y: firework.ty,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life:
        firework.kind === "willow" || firework.kind === "peony"
          ? random(1.2, 1.9)
          : random(0.9, 1.5),
      hue: firework.hue + random(-12, 18),
      size: random(1.8, 3.4),
      trail: firework.kind === "willow" || firework.kind === "peony",
      crackle: firework.kind === "crackle" && i % 3 === 0,
      popped: false,
    });
  }
}

function popCrackle(spark) {
  for (let i = 0; i < 6; i += 1) {
    const angle = random(0, Math.PI * 2);
    const speed = random(20, 70);
    pushSpark({
      x: spark.x,
      y: spark.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(0.25, 0.45),
      hue: spark.hue + random(8, 24),
      size: random(1.1, 1.8),
      trail: false,
      crackle: false,
    });
  }
}

function updateFireworks(dt) {
  fireworkIn -= dt;
  if (fireworkIn <= 0) {
    launchSalvo(Math.random() < 0.22 ? 2 : 1);
    fireworkIn = random(0.55, 1.15);
  }

  for (let i = fireworks.length - 1; i >= 0; i -= 1) {
    const firework = fireworks[i];
    firework.trail.push({ x: firework.x, y: firework.y, life: 0.22 });
    if (firework.trail.length > 10) firework.trail.shift();

    const dx = firework.tx - firework.x;
    const dy = firework.ty - firework.y;
    const dist = Math.hypot(dx, dy) || 1;
    firework.angle = Math.atan2(dy, dx);
    firework.x += (dx / dist) * firework.speed * dt;
    firework.y += (dy / dist) * firework.speed * dt;
    if (dist < 10) {
      explode(firework);
      fireworks.splice(i, 1);
    }
  }

  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    const spark = sparks[i];
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += (spark.trail ? 16 : 34) * dt;
    spark.vx *= Math.exp(-0.18 * dt);
    spark.life -= dt;
    if (spark.crackle && !spark.popped && spark.life < 0.38) {
      spark.popped = true;
      popCrackle(spark);
    }
    if (spark.life <= 0) sparks.splice(i, 1);
  }

  for (let i = flashes.length - 1; i >= 0; i -= 1) {
    flashes[i].life -= dt;
    if (flashes[i].life <= 0) flashes.splice(i, 1);
  }
}

function drawRocket(firework) {
  const scale = width < 600 ? 0.62 : 0.76;
  ctx.save();
  ctx.translate(firework.x, firework.y);
  ctx.rotate(firework.angle + Math.PI / 2);
  ctx.scale(scale, scale);

  ctx.strokeStyle = "#d0893f";
  ctx.lineWidth = 2.1;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(1.4, 15);
  ctx.lineTo(4.2, 29);
  ctx.stroke();

  ctx.strokeStyle = "#6a5344";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-1.2, 15.5);
  ctx.quadraticCurveTo(-10, 23, -5.5, 31);
  ctx.quadraticCurveTo(-1.5, 36, -7.5, 38.5);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 214, 96, 0.95)";
  ctx.beginPath();
  ctx.arc(-7.5, 38.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-5.4, -9);
  ctx.lineTo(5.4, -9);
  ctx.quadraticCurveTo(6.2, -9, 6.2, -7.2);
  ctx.lineTo(6.2, 13.4);
  ctx.quadraticCurveTo(6.2, 15.4, 4.4, 15.4);
  ctx.lineTo(-4.4, 15.4);
  ctx.quadraticCurveTo(-6.2, 15.4, -6.2, 13.4);
  ctx.lineTo(-6.2, -7.2);
  ctx.quadraticCurveTo(-6.2, -9, -5.4, -9);
  ctx.closePath();
  ctx.clip();

  const stripes = ["#f4f1ea", "#e2182d", "#f4f1ea", "#e2182d", "#f4f1ea", "#e2182d", "#f4f1ea"];
  stripes.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(-7, -9 + index * 3.5, 14, 3.6);
  });
  ctx.restore();

  ctx.fillStyle = "#e2182d";
  ctx.beginPath();
  ctx.moveTo(0, -23.5);
  ctx.lineTo(7.1, -9.2);
  ctx.lineTo(-7.1, -9.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.moveTo(-1.4, -21);
  ctx.lineTo(1.6, -11);
  ctx.lineTo(-2.8, -11);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawStars(dt) {
  stars.forEach((star) => {
    star.phase += star.speed * dt;
    const alpha = 0.22 + Math.abs(Math.sin(star.phase)) * 0.58;
    ctx.fillStyle = `rgba(255, 236, 200, ${alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

function draw(dt) {
  ctx.clearRect(0, 0, width, height);
  drawStars(dt);

  fireworks.forEach((firework) => {
    firework.trail.forEach((point, index) => {
      const alpha = (index + 1) / firework.trail.length;
      ctx.fillStyle = `hsla(${firework.hue}, 100%, 72%, ${alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    });
    drawRocket(firework);
  });

  flashes.forEach((flash) => {
    const t = 1 - flash.life / 0.3;
    ctx.strokeStyle = `hsla(${flash.hue}, 100%, 78%, ${flash.life * 2.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, 8 + t * 32, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.shadowColor = "rgba(255, 170, 90, 0.9)";
  ctx.shadowBlur = 12;
  sparks.forEach((spark) => {
    if (spark.trail) {
      ctx.strokeStyle = `hsla(${spark.hue}, 100%, 70%, ${Math.max(spark.life * 0.45, 0)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(spark.x, spark.y);
      ctx.lineTo(spark.x - spark.vx * 0.035, spark.y - spark.vy * 0.035);
      ctx.stroke();
    }
    ctx.fillStyle = `hsla(${spark.hue}, 100%, 68%, ${Math.max(spark.life, 0)})`;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  if (phase === "hold") {
    ctx.fillStyle = "rgba(255, 206, 110, 0.06)";
    ctx.beginPath();
    ctx.ellipse(width / 2, height * (isPhoneLandscape() ? 0.5 : 0.48), width * 0.38, 54, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowColor = "rgba(255, 214, 120, 0.95)";
  ctx.shadowBlur = phase === "hold" ? 7 : 8;
  particles.forEach((particle) => {
    const glow = phase === "hold" ? 0.78 + Math.abs(Math.sin(particle.twinkle)) * 0.22 : 0.96;
    ctx.fillStyle = `hsla(${particle.hue}, 100%, 74%, ${glow})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}

function beginNextWish() {
  wishIndex += 1;
  pendingTransition = pickTransition();
  if (pendingTransition === "morph") {
    spawnWish("morph");
    return;
  }
  releaseParticles();
}

function stepPhase(dt) {
  phaseTime += dt;
  if ((phase === "gather" || phase === "morph") && phaseTime > phaseDuration) {
    phase = "hold";
    phaseTime = 0;
    launchSalvo(2);
  } else if (phase === "hold" && phaseTime > 2.45) {
    beginNextWish();
  } else if (phase === "release" && phaseTime > phaseDuration) {
    spawnWish(pendingTransition);
  }
}

function tick(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  updateFireworks(dt);
  updateParticles(dt);
  stepPhase(dt);
  draw(dt);
  frameId = window.requestAnimationFrame(tick);
}

function showReducedMotion() {
  running = false;
  wishEl.textContent = wishes[0];
  wishEl.classList.add("is-in");
  renderDots();
  resize();
  ctx.clearRect(0, 0, width, height);
}

function start() {
  if (reducedMotion.matches) {
    showReducedMotion();
    return;
  }
  if (running) return;
  running = true;
  lastTime = performance.now();
  spawnWish(pickTransition());
  frameId = window.requestAnimationFrame(tick);
}

function boot() {
  resize();
  start();
}

function handleViewportChange() {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    resize();
    fireworks.length = 0;
    sparks.length = 0;
    flashes.length = 0;
    if (!reducedMotion.matches && running) spawnWish("assemble");
    if (reducedMotion.matches) showReducedMotion();
  }, 140);
}

stage.addEventListener("pointerdown", (event) => {
  if (reducedMotion.matches || !running) return;
  const rect = canvas.getBoundingClientRect();
  launchFirework(event.clientX - rect.left, Math.max(40, event.clientY - rect.top));
});

window.addEventListener("resize", handleViewportChange);
window.addEventListener("orientationchange", () => {
  handleViewportChange();
  window.setTimeout(handleViewportChange, 280);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", handleViewportChange);
}

reducedMotion.addEventListener("change", () => {
  if (frameId) window.cancelAnimationFrame(frameId);
  running = false;
  particles.length = 0;
  fireworks.length = 0;
  sparks.length = 0;
  flashes.length = 0;
  boot();
});

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(boot);
} else {
  boot();
}
