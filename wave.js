// 파도 스케치 리부트 : 잉크 궤적 & 초신성 하극상 (바다 실루엣 복원 + 950 파티클 + 달 무회전)

const BASE_MOON_SIZE = 84;
const MAX_MOON_SIZE = 158;
const MIN_MOON_SIZE = 54;
const GROWTH_PER_HIT = 0.06;
const MAX_GROWTH_PER_FRAME = 2.6;
const FILAMENT_COUNT = 950;

let moonPos;
let moonVel;
let moonSize = BASE_MOON_SIZE;
let moonStarted = false;

let tidePressure = 0;
let moonSquash = 0;

let isExploding = false;
let explodeTimer = 0;
const EXPLODE_DURATION = 46;

let shockwaves = [];
let filaments = [];

let moonImg = new Image();
moonImg.src = "assets/moon_round.png";

function setup() {
  createCanvas(windowWidth, windowHeight);
  moonPos = createVector(width * 0.56, height * 0.36);
  moonVel = createVector(0, 0);

  for (let i = 0; i < FILAMENT_COUNT; i++) {
    let baseX = random(width);
    let baseY = random(height * 0.52, height * 1.0);
    filaments.push({
      pos: createVector(baseX, baseY),
      prev: createVector(baseX, baseY),
      vel: createVector(random(-0.8, 0.8), 0),
      baseY: baseY,
      phase: random(TWO_PI),
      weight: random(0.8, 2.4),
      layer: random(0.4, 1.0),
    });
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function mouseMoved() {
  moonStarted = true;
}

function draw() {
  if (!moonImg.complete) return;

  let bloat = constrain(
    (moonSize - BASE_MOON_SIZE) / (MAX_MOON_SIZE - BASE_MOON_SIZE),
    0,
    1
  );
  let moonMass = lerp(1.0, 4.2, bloat);

  drawBackdrop(bloat);
  drawSeaLayers(bloat); // 1. 바다 층 먼저 렌더

  // 2. 달 이동 (무회전 유지, 커서 복원력 + 파도 반작용)
  let targetX = moonStarted ? mouseX : width * 0.5 + sin(frameCount * 0.012) * 165;
  let targetY = moonStarted
    ? constrain(mouseY, 68, height * 0.68)
    : height * 0.36 + cos(frameCount * 0.015) * 24;

  let target = createVector(targetX, targetY);
  let springStrength = moonStarted ? 0.009 : 0.016;
  let spring = p5.Vector.sub(target, moonPos).mult(springStrength);
  let waveLiftForce = isExploding ? -0.65 : -bloat * 0.16;

  moonVel.add(spring);
  moonVel.y += waveLiftForce;
  moonVel.mult(isExploding ? 0.93 : 0.89);
  moonPos.add(moonVel);
  moonPos.x = constrain(moonPos.x, 60, width - 60);
  moonPos.y = constrain(moonPos.y, 52, height * 0.78);

  // 3. 임계점 도달 -> 초신성 전환
  if (!isExploding && moonSize >= MAX_MOON_SIZE) {
    isExploding = true;
    explodeTimer = EXPLODE_DURATION;
    moonVel.y -= 4.8;
    moonVel.x += random(-2.2, 2.2);
    shockwaves.push({ r: moonSize * 0.5, alpha: 230, hue: "nova" });
    shockwaves.push({ r: moonSize * 0.25, alpha: 180, hue: "ember" });
  }

  if (isExploding) {
    explodeTimer--;
    if (explodeTimer % 9 === 0) {
      shockwaves.push({ r: moonSize * 0.55, alpha: 150, hue: "nova" });
    }
    if (explodeTimer <= 0) {
      isExploding = false;
      moonSize = BASE_MOON_SIZE;
      tidePressure = 0;
    }
  }

  // 4. 필라멘트 파도 <-> 달 양방향 상호작용
  let absorbRadius = moonSize * 0.9;
  let frameGrowth = 0;
  let framePressure = 0;
  let reactionAccum = createVector(0, 0);
  let burstProgress = isExploding ? 1 - explodeTimer / EXPLODE_DURATION : 0;

  for (let f of filaments) {
    f.prev.set(f.pos.x, f.pos.y);

    let toMoon = p5.Vector.sub(moonPos, f.pos);
    let distSq = max(toMoon.magSq(), 160);
    let d = sqrt(distSq);
    let dir = toMoon.div(d);

    if (isExploding) {
      let repel = (1 - burstProgress * 0.55) * (5800 / distSq);
      repel = constrain(repel, 0.08, 2.6);
      f.vel.add(dir.copy().mult(-repel));
      f.vel.rotate(sin(f.phase + frameCount * 0.1) * 0.025);

      if (d < absorbRadius * 1.4) {
        reactionAccum.add(dir.copy().mult(-0.018 / moonMass));
      }
    } else {
      let swirl = createVector(-dir.y, dir.x).mult(0.045 * (1 + bloat * 0.7));
      let pull = d < absorbRadius * 2.1 ? 0.13 + bloat * 0.1 : 0.018;
      f.vel.add(dir.copy().mult(pull));
      f.vel.add(swirl);

      if (d < absorbRadius) {
        let speed = f.vel.mag();
        framePressure += speed * f.weight;
        reactionAccum.add(f.vel.copy().mult(0.02 / moonMass));

        let tideDominates = framePressure > 110 && bloat < 0.72;
        if (tideDominates) {
          moonSize = max(MIN_MOON_SIZE, moonSize - 0.025);
          moonSquash = lerp(moonSquash, -0.22, 0.15);
        } else if (frameGrowth < MAX_GROWTH_PER_FRAME) {
          let add = min(GROWTH_PER_HIT, MAX_GROWTH_PER_FRAME - frameGrowth);
          moonSize = min(MAX_MOON_SIZE, moonSize + add);
          frameGrowth += add;
          moonSquash = lerp(moonSquash, 0.16, 0.12);

          if (random() < 0.015) {
            shockwaves.push({ r: moonSize * 0.52, alpha: 60, hue: "bloat" });
          }
        }
        f.vel.add(dir.copy().mult(-0.2));
      }
    }

    // 바다 수면 복원력 (하단 바다를 유지하도록 살짝 강하게)
    let waveTargetY =
      f.baseY +
      sin(f.pos.x * 0.01 + frameCount * 0.022 + f.phase) * 20 -
      bloat * 22;
    f.vel.y += (waveTargetY - f.pos.y) * 0.008;
    f.vel.mult(isExploding ? 0.95 : 0.915);
    f.pos.add(f.vel);

    if (f.pos.x < -20) {
      f.pos.x = width + 15;
      f.prev.x = f.pos.x;
    } else if (f.pos.x > width + 20) {
      f.pos.x = -15;
      f.prev.x = f.pos.x;
    }
    if (f.pos.y > height + 15) {
      f.pos.y = height * 0.62;
      f.prev.y = f.pos.y;
    } else if (f.pos.y < -15) {
      f.pos.y = height * 0.85;
      f.prev.y = f.pos.y;
    }

    let col = getFilamentColor(d / 340, bloat, isExploding, burstProgress, f.layer);
    stroke(col);
    strokeWeight(f.weight * (isExploding ? 1.2 : 0.85 + bloat * 0.3));
    line(f.prev.x, f.prev.y, f.pos.x, f.pos.y);
  }

  moonVel.add(reactionAccum.limit(1.4));
  tidePressure = lerp(tidePressure, framePressure, 0.12);
  moonSquash *= 0.9;

  drawShockwaves();
  drawMoonWithAura(bloat, isExploding, burstProgress);
  drawMinimalHud(bloat, isExploding, tidePressure > 110);
}

function drawBackdrop(bloat) {
  let ctx = drawingContext;
  let grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#050811");
  grad.addColorStop(0.52, bloat > 0.45 ? "#180d20" : "#0b172b");
  grad.addColorStop(1, "#03060c");

  ctx.save();
  ctx.globalAlpha = isExploding ? 0.18 : 0.28;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawSeaLayers(bloat) {
  // 수평선과 3개 파도 레이어로 바다 경계를 명확히 잡음
  const layers = [
    { yRatio: 0.56, amp: 14, freq: 0.008, speed: 0.015, col: color(14, 34, 58, 70) },
    { yRatio: 0.68, amp: 20, freq: 0.011, speed: 0.022, col: color(10, 26, 48, 95) },
    { yRatio: 0.82, amp: 26, freq: 0.013, speed: 0.028, col: color(7, 18, 36, 125) },
  ];

  noStroke();
  for (let i = 0; i < layers.length; i++) {
    let l = layers[i];
    let c = isExploding
      ? lerpColor(l.col, color(120, 45, 35, 95), 0.5)
      : lerpColor(l.col, color(68, 28, 62, 95), bloat * 0.45);
    fill(c);

    beginShape();
    vertex(0, height);
    for (let x = 0; x <= width; x += 24) {
      let lift = bloat * 24 + (isExploding ? 36 : 0);
      let y =
        height * l.yRatio -
        lift +
        sin(x * l.freq + frameCount * l.speed + i * 1.7) * l.amp;
      vertex(x, y);
    }
    vertex(width, height);
    endShape(CLOSE);
  }
}

function getFilamentColor(normDist, bloat, exploding, burstProgress, layer) {
  let t = constrain(1 - normDist, 0, 1);
  if (exploding) {
    let c = lerpColor(color(255, 115, 70), color(255, 244, 205), 1 - burstProgress);
    c.setAlpha(110 + t * 105);
    return c;
  }
  let cold = lerpColor(color(28, 82, 138), color(120, 224, 235), t);
  let warm = lerpColor(color(138, 44, 96), color(255, 184, 152), t);
  let c = lerpColor(cold, warm, bloat);
  c.setAlpha((55 + t * 95) * layer);
  return c;
}

function drawShockwaves() {
  noFill();
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    let s = shockwaves[i];
    if (s.hue === "nova") {
      stroke(255, 185, 130, s.alpha);
      strokeWeight(2.2);
    } else if (s.hue === "ember") {
      stroke(255, 95, 110, s.alpha);
      strokeWeight(1.2);
    } else {
      stroke(235, 165, 195, s.alpha);
      strokeWeight(1.0);
    }
    ellipse(moonPos.x, moonPos.y, s.r * 2, s.r * 2);

    s.r += s.hue === "nova" ? 9.5 : 4.2;
    s.alpha *= 0.93;
    if (s.alpha < 4) shockwaves.splice(i, 1);
  }
}

function drawMoonWithAura(bloat, exploding, burstProgress) {
  let ctx = drawingContext;
  let jitter = bloat > 0.5 ? (bloat - 0.5) * 9 : 0;
  let x = moonPos.x + random(-jitter, jitter);
  let y = moonPos.y + random(-jitter, jitter);
  let scaleBoost = exploding ? 1 + sin(burstProgress * PI) * 0.22 : 1;
  let drawSize = moonSize * scaleBoost;

  // 후광
  let auraR = drawSize * (exploding ? 1.55 : 0.95 + bloat * 0.45);
  let g = ctx.createRadialGradient(x, y, drawSize * 0.15, x, y, auraR);
  if (exploding) {
    g.addColorStop(0, "rgba(255, 245, 210, 0.55)");
    g.addColorStop(0.5, "rgba(255, 105, 65, 0.25)");
    g.addColorStop(1, "rgba(255, 105, 65, 0)");
  } else {
    g.addColorStop(0, `rgba(${Math.round(lerp(150, 255, bloat))}, ${Math.round(lerp(220, 145, bloat))}, 255, 0.26)`);
    g.addColorStop(1, "rgba(20, 40, 80, 0)");
  }
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, auraR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 회전 오비탈 링 (달 본체는 회전하지 않음)
  push();
  translate(x, y);
  rotate(frameCount * (0.008 + bloat * 0.03));
  noFill();
  stroke(exploding ? color(255, 220, 160, 180) : color(190, 225, 255, 55 + bloat * 90));
  strokeWeight(1 + bloat * 1.4);
  ellipse(0, 0, drawSize * 1.28, drawSize * 0.42);
  pop();

  // 기존 달 이미지 유지 (회전 없이 축 찌그러짐만 반영)
  let sx = 1 + moonSquash * 0.14;
  let sy = 1 - moonSquash * 0.14;

  ctx.save();
  translate(x, y);
  scale(sx, sy);
  ctx.globalAlpha = exploding ? 0.98 : 0.85 + bloat * 0.14;
  ctx.drawImage(moonImg, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  if (bloat > 0.15 || exploding) {
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = exploding
      ? "rgba(255, 130, 75, 0.35)"
      : `rgba(235, 95, 135, ${bloat * 0.28})`;
    ctx.beginPath();
    ctx.arc(0, 0, drawSize * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMinimalHud(bloat, exploding, tideSurging) {
  noStroke();
  textAlign(LEFT, TOP);
  textSize(11);
  fill(210, 225, 245, 130);

  if (!moonStarted) {
    text("MOVE CURSOR · SUMMON THE MOON", 18, 16);
  } else if (exploding) {
    fill(255, 195, 155, 210);
    text("SUPERNOVA · MOON REPELLING TIDE", 18, 16);
  } else if (tideSurging) {
    fill(145, 225, 255, 215);
    text(`TIDE > MOON · ERODING ${Math.round(bloat * 100)}%`, 18, 16);
  } else {
    text(`ABSORBING TIDE · ${Math.round(bloat * 100)}%`, 18, 16);
  }
}
