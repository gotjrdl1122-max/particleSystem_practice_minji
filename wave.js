const PARTICLE_COUNT = 1800;
const LOW_WAVE_THRESHOLD = 1100; // 이보다 적으면 파도 반작용(침식) 우세

const BLUE_PALETTE = [
  [25, 78, 195, 165],   // 깊은 바다 층
  [75, 165, 250, 195],  // 중간 파도 층
  [185, 242, 255, 230]  // 물마루·포말 층
];

let particles = [], moonImg = new Image(), moonImgLoaded = false;
let moonX, moonY, moonSize = 90, targetMoonSize = 90, minSize = 36, maxSize = 240;
let isExploding = false, explosionTimer = 0;
let moonPull = 0.5, waveForce = 0.2, activeCount = PARTICLE_COUNT;
let pushForce = 2.6;

moonImg.onload = () => { moonImgLoaded = true; };
moonImg.onerror = () => {
  moonImg = new Image();
  moonImg.onload = () => { moonImgLoaded = true; };
  moonImg.onerror = () => { moonImgLoaded = false; };
  moonImg.src = 'assets/moon_round.jpg';
};
moonImg.src = 'assets/moon_round.png';

function setup() {
  createCanvas(windowWidth, windowHeight);
  moonX = width / 2;
  moonY = height * 0.34;
  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new WaveParticle(i));
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(12, 18, 36, 72);

  // 1. 화면상 활성 파도 개수 집계
  activeCount = 0;
  for (let p of particles) {
    if (p.absorbedTimer <= 0) activeCount++;
  }

  // 2. 조건 기반 힘 계산 (시간이 아니라 개수·크기 기준)
  let ratio = activeCount / PARTICLE_COUNT; // 0.0 ~ 1.0
  let sizePressure = map(moonSize, minSize, maxSize, 0.0, 0.45);

  if (activeCount < LOW_WAVE_THRESHOLD) {
    // 파도 개수가 줄면 남은 파도의 반작용(침식)이 커짐
    waveForce = constrain(0.65 + (1 - ratio) * 0.8 + sizePressure * 0.4, 0.1, 1.35);
    moonPull = constrain(0.25 + ratio * 0.35, 0.08, 0.65);
  } else {
    // 파도가 충분하면 달의 집착(인력·흡수)이 커짐
    moonPull = constrain(0.45 + ratio * 0.75, 0.1, 1.3);
    waveForce = constrain(0.15 + sizePressure * 0.5, 0.08, 0.75);
  }

  // 3. 폭발 타이머 및 복귀
  if (isExploding) {
    explosionTimer--;
    if (explosionTimer <= 0) {
      isExploding = false;
      targetMoonSize = 90;
    }
  }

  moonX = lerp(moonX, mouseX || width / 2, 0.05);
  moonY = lerp(moonY, mouseY || height * 0.34, 0.05);
  if (!isExploding) {
    moonSize = lerp(moonSize, targetMoonSize, 0.075);
  }

  drawMoon();
  for (let p of particles) {
    p.interact(moonX, moonY);
    p.update();
    p.display();
  }
  drawUI();
}

function drawMoon() {
  if (isExploding) return;
  push();
  translate(moonX, moonY);
  noStroke();
  if (waveForce > moonPull) {
    fill(110, 210, 255, 95);
    circle(0, 0, moonSize * 1.22);
  } else if (moonPull > 0.85) {
    fill(210, 225, 255, 60);
    circle(0, 0, moonSize * 1.12);
  }
  if (moonImgLoaded && moonImg.complete) {
    drawingContext.drawImage(moonImg, -moonSize / 2, -moonSize / 2, moonSize, moonSize);
  } else {
    fill(220, 226, 240);
    circle(0, 0, moonSize);
  }
  pop();
}

function drawUI() {
  fill(255);
  textSize(14);
  let mode = isExploding
    ? '폭발 (임계점 초과·소멸)'
    : waveForce > moonPull
      ? '파도 반작용 우세 (달 깎는 중)'
      : '달 집착 우세 (파도 흡수 중)';
  text(`서사 상태: ${mode}`, 20, 30);
  text(`활성 파도: ${activeCount} / ${PARTICLE_COUNT} (기준 ${LOW_WAVE_THRESHOLD})`, 20, 50);
  text(`달 인력: ${nf(moonPull, 1, 2)} / 파도 힘: ${nf(waveForce, 1, 2)}`, 20, 70);
  text(`달 크기: ${floor(moonSize)} / ${maxSize}`, 20, 90);
}

class WaveParticle {
  constructor(index = 0) {
    this.index = index;
    this.layer = index % 3;
    this.absorbedTimer = 0;
    this.reset(true);
  }

  reset(initial = false) {
    let bandStart = height * (0.56 + this.layer * 0.12);
    let bandEnd = min(height, bandStart + height * 0.16);
    this.pos = createVector(random(-40, width + 40), random(bandStart, bandEnd));
    this.baseY = this.pos.y;
    this.vel = createVector(0.9 + this.layer * 0.45, 0);
    this.acc = createVector(0, 0);

    let r = random();
    this.size = (this.layer === 2 && r > 0.65) ? random(4.5, 9.5) : (r < 0.6 ? random(2, 4.5) : random(5, 10));
    this.col = BLUE_PALETTE[this.layer];
    this.waveAmp = 16 + this.layer * 9;
    this.freq = 0.0075 + this.layer * 0.002;
    this.speed = 0.032 + this.layer * 0.012;
    this.crestBoost = 0;
    this.erodeSplash = 0;
    if (!initial) this.absorbedTimer = 0;
  }

  interact(mx, my) {
    if (this.absorbedTimer > 0) return;

    let toMoon = p5.Vector.sub(createVector(mx, my), this.pos);
    let d = toMoon.mag();
    if (d < 0.001) return;
    let dir = toMoon.copy().normalize();

    if (isExploding) {
      this.acc.add(dir.mult(-pushForce * 1.35));
      return;
    }

    let pullRange = height * 0.62 + this.layer * 70;
    if (d < pullRange && moonPull > waveForce * 0.5) {
      let falloff = pow(1 - d / pullRange, 1.35);
      this.acc.add(dir.copy().mult(moonPull * falloff * (0.28 + this.layer * 0.06)));
    }

    if (waveForce > moonPull && d < height * 0.52) {
      this.acc.add(dir.copy().mult(waveForce * 0.085 * (1 + this.layer * 0.25)));
    }

    if (d < moonSize * 0.62) {
      if (waveForce > moonPull) {
        targetMoonSize = max(minSize, targetMoonSize - waveForce * 0.22);
        this.vel = dir.copy().mult(-6.5);
        this.vel.y -= 2.8;
        this.erodeSplash = 1.0;
      } else {
        targetMoonSize = min(maxSize, targetMoonSize + moonPull * 0.16);
        this.absorbedTimer = floor(random(120, 260)); // 화면에서 잠시 빠져 개수를 줄임
        if (targetMoonSize >= maxSize) {
          isExploding = true;
          explosionTimer = 45;
          moonSize = 0;
          targetMoonSize = 0;
          for (let p of particles) p.absorbedTimer = 0; // 폭발 시 파도 전원 복귀
        }
      }
    }
  }

  update() {
    if (this.absorbedTimer > 0) {
      this.absorbedTimer--;
      if (this.absorbedTimer === 0) this.reset(true);
      return;
    }

    this.acc.x += 0.045 + this.layer * 0.02;
    let wavePhase = frameCount * this.speed + this.pos.x * this.freq;
    let targetY = constrain(this.baseY + sin(wavePhase) * this.waveAmp, height * 0.35, height + 10);

    this.crestBoost = map(sin(wavePhase), 0.35, 1.0, 0, 1, true);
    this.erodeSplash = max(0, this.erodeSplash - 0.05);

    let pullRatio = constrain((moonPull - waveForce) / 0.8, 0, 1);
    this.acc.y += (targetY - this.pos.y) * lerp(0.055, 0.015, pullRatio);

    this.vel.add(this.acc);
    this.vel.mult(0.945);
    this.vel.limit(7.8);
    this.pos.add(this.vel);
    this.acc.mult(0);

    if (this.pos.x > width + 30) {
      this.pos.x = -30;
      this.baseY = constrain(this.baseY + random(-14, 14), height * 0.55, height);
    } else if (this.pos.x < -40) {
      this.pos.x = width + 20;
    } else if (this.pos.y < -40 || this.pos.y > height + 50) {
      this.reset(true);
    }
  }

  display() {
    if (this.absorbedTimer > 0) return;
    noStroke();
    if (isExploding) {
      fill(255, 185, 110, this.col[3]);
    } else if (this.erodeSplash > 0.1) {
      fill(225, 248, 255, 245);
    } else if (waveForce > moonPull) {
      fill(min(255, this.col[0] + 55), min(255, this.col[1] + 45), 255, this.col[3]);
    } else {
      let r = lerp(this.col[0], 220, this.crestBoost * 0.55);
      let g = lerp(this.col[1], 248, this.crestBoost * 0.55);
      let b = lerp(this.col[2], 255, this.crestBoost * 0.4);
      fill(r, g, b, this.col[3]);
    }
    circle(this.pos.x, this.pos.y, this.size);
  }
}
