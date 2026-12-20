// 파도 스케치 리부트 : 잉크 궤적 & 초신성 하극상
// 기존 달 이미지(assets/moon_round.png)만 유지하고 시각 시스템을 전면 교체했습니다.

const BASE_MOON_SIZE = 84;
const MAX_MOON_SIZE = 158;
const GROWTH_PER_HIT = 0.1;
const MAX_GROWTH_PER_FRAME = 2.6;

let moonPos;
let moonVel;
let moonSize = BASE_MOON_SIZE;
let moonStarted = false;

let isExploding = false;
let explodeTimer = 0;
const EXPLODE_DURATION = 46;

let shockwaves = [];
let filaments = [];

let moonImg = new Image();
moonImg.src = "assets/moon_round.png";

function setup() {
  createCanvas(720, 420);
  moonPos = createVector(width * 0.56, height * 0.4);
  moonVel = createVector(0, 0);

  // 바다를 이루는 흐름 필라멘트(점 대신 궤적을 남기는 입자)
  for (let i = 0; i < 280; i++) {
    let baseX = random(width);
    let baseY = random(height * 0.56, height * 0.98);
    filaments.push({
      pos: createVector(baseX, baseY),
      prev: createVector(baseX, baseY),
      vel: createVector(random(-0.6, 0.6), 0),
      baseY: baseY,
      phase: random(TWO_PI),
      weight: random(1.0, 2.8),
      lenScale: random(0.7, 1.6),
    });
  }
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

  // 1. 다층 배경 그라데이션 + 궤적 잔상
  drawBackdrop(bloat);

  // 2. 달 이동 (하극상: 부풀수록 파도 압력에 밀려 출렁임)
  let targetX = moonStarted ? mouseX : width * 0.5 + sin(frameCount * 0.012) * 165;
  let targetY = moonStarted
    ? constrain(mouseY, 68, height * 0.76)
    : height * 0.42 + cos(frameCount * 0.015) * 28;

  let target = createVector(targetX, targetY);
  let spring = p5.Vector.sub(target, moonPos).mult(0.018);
  let waveLiftForce = isExploding ? -0.55 : -bloat * 0.14;

  moonVel.add(spring);
  moonVel.y += waveLiftForce;
  moonVel.mult(0.87);
  moonPos.add(moonVel);
  moonPos.x = constrain(moonPos.x, 60, width - 60);
  moonPos.y = constrain(moonPos.y, 52, height - 55);

  // 3. 임계점 도달 -> 초신성 전환
  if (!isExploding && moonSize >= MAX_MOON_SIZE) {
    isExploding = true;
    explodeTimer = EXPLODE_DURATION;
    moonVel.y -= 4.2;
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
    }
  }

  // 4. 필라멘트 파도 업데이트 & 렌더 (인력 흡수 -> 초신성 척력)
  let absorbRadius = moonSize * 0.9;
  let frameGrowth = 0;
  let burstProgress = isExploding ? 1 - explodeTimer / EXPLODE_DURATION : 0;

  for (let f of filaments) {
    f.prev.set(f.pos.x, f.pos.y);

    let toMoon = p5.Vector.sub(moonPos, f.pos);
    let distSq = max(toMoon.magSq(), 160);
    let d = sqrt(distSq);
    let dir = toMoon.div(d);

    if (isExploding) {
      // 하극상: 품었던 에너지를 방사형 척력으로 분출
      let repel = (1 - burstProgress * 0.55) * (5200 / distSq);
      repel = constrain(repel, 0.08, 2.4);
      f.vel.add(dir.mult(-repel));
      f.vel.rotate(sin(f.phase + frameCount * 0.1) * 0.03);
    } else {
      // 평소엔 달을 감아 오르는 와류 인력
      let swirl = createVector(-dir.y, dir.x).mult(0.055 * (1 + bloat * 0.8));
      let pull = d < absorbRadius * 2.4 ? 0.16 + bloat * 0.12 : 0.025;
      f.vel.add(dir.mult(pull));
      f.vel.add(swirl);

      if (d < absorbRadius && frameGrowth < MAX_GROWTH_PER_FRAME) {
        let add = min(GROWTH_PER_HIT, MAX_GROWTH_PER_FRAME - frameGrowth);
        moonSize = min(MAX_MOON_SIZE, moonSize + add);
        frameGrowth += add;
        if (random() < 0.04) {
          shockwaves.push({ r: moonSize * 0.52, alpha: 65, hue: "bloat" });
        }
      }
    }

    // 수면 복원력(선 없이 층으로만 유지)
    let waveTargetY =
      f.baseY +
      sin(f.pos.x * 0.011 + frameCount * 0.022 + f.phase) * 24 -
      bloat * 26;
    f.vel.y += (waveTargetY - f.pos.y) * 0.0032;
    f.vel.mult(isExploding ? 0.955 : 0.925);
    f.pos.add(f.vel);

    // 경계 순환
    if (f.pos.x < -20) {
      f.pos.x = width + 15;
      f.prev.x = f.pos.x;
    } else if (f.pos.x > width + 20) {
      f.pos.x = -15;
      f.prev.x = f.pos.x;
    }
    if (f.pos.y > height + 15) {
      f.pos.y = height * 0.65;
      f.prev.y = f.pos.y;
    } else if (f.pos.y < -15) {
      f.pos.y = height * 0.85;
      f.prev.y = f.pos.y;
    }

    // 선분 궤적 드로잉
    let col = getFilamentColor(d / 320, bloat, isExploding, burstProgress);
    stroke(col);
    strokeWeight(f.weight * (isExploding ? 1.25 : 0.95 + bloat * 0.35));
    line(f.prev.x, f.prev.y, f.pos.x, f.pos.y);
  }

  // 5. 달 뒤편 충격파 & 오비탈 링
  drawShockwaves();
  drawMoonWithAura(bloat, isExploding, burstProgress);

  // 6. 미니멀 캡션 (상단 좌측 얇은 타이포)
  drawMinimalHud(bloat, isExploding);
}

function drawBackdrop(bloat) {
  let ctx = drawingContext;
  let grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#050811");
  grad.addColorStop(0.55, bloat > 0.45 ? "#170d1f" : "#0b1629");
  grad.addColorStop(1, "#03050a");

  ctx.save();
  ctx.globalAlpha = isExploding ? 0.16 : 0.24;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function getFilamentColor(normDist, bloat, exploding, burstProgress) {
  let t = constrain(1 - normDist, 0, 1);
  if (exploding) {
    let c = lerpColor(color(255, 115, 70), color(255, 244, 205), 1 - burstProgress);
    c.setAlpha(135 + t * 95);
    return c;
  }
  let cold = lerpColor(color(36, 92, 148), color(120, 224, 235), t);
  let warm = lerpColor(color(138, 44, 96), color(255, 184, 152), t);
  let c = lerpColor(cold, warm, bloat);
  c.setAlpha(75 + t * 115);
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
  let jitter = bloat > 0.5 ? (bloat - 0.5) * 11 : 0;
  let x = moonPos.x + random(-jitter, jitter);
  let y = moonPos.y + random(-jitter, jitter);
  let scaleBoost = exploding ? 1 + sin(burstProgress * PI) * 0.24 : 1;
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

  // 회전 오비탈 링(팽창할수록 기울기·두께 변화)
  push();
  translate(x, y);
  rotate(frameCount * (0.008 + bloat * 0.03));
  noFill();
  stroke(exploding ? color(255, 220, 160, 180) : color(190, 225, 255, 55 + bloat * 90));
  strokeWeight(1 + bloat * 1.4);
  ellipse(0, 0, drawSize * 1.28, drawSize * 0.42);
  pop();

  // 기존 달 이미지 유지
  ctx.save();
  ctx.globalAlpha = exploding ? 0.98 : 0.85 + bloat * 0.14;
  ctx.drawImage(moonImg, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  if (bloat > 0.15 || exploding) {
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = exploding
      ? "rgba(255, 130, 75, 0.35)"
      : `rgba(235, 95, 135, ${bloat * 0.28})`;
    ctx.beginPath();
    ctx.arc(x, y, drawSize * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMinimalHud(bloat, exploding) {
  noStroke();
  textAlign(LEFT, TOP);
  textSize(11);
  fill(210, 225, 245, 130);

  if (!moonStarted) {
    text("MOVE CURSOR · SUMMON THE MOON", 18, 16);
  } else if (exploding) {
    fill(255, 195, 155, 210);
    text("SUPERNOVA · REPELLING THE TIDE", 18, 16);
  } else {
    text(`ABSORBING TIDE · ${Math.round(bloat * 100)}%`, 18, 16);
  }
}
