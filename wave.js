const PARTICLE_COUNT = 1800;
const BLUE_PALETTE = [
  [25, 78, 195, 165],   // 깊은 바다 층
  [75, 165, 250, 195],  // 중간 파도 층
  [185, 242, 255, 230]  // 물마루·포말 층
];

let particles = [], moonImg = new Image(), moonImgLoaded = false;
let moonX, moonY, moonSize = 80, targetMoonSize = 80, minSize = 40, maxSize = 220;
let isExploding = false, explosionTimer = 0;
let moonPull = 0.25, waveForce = 0.1, forceBalance = 0, pushForce = 1.8;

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

  forceBalance = sin(frameCount * 0.01);
  moonPull = map(forceBalance, -1, 1, 0.12, 0.65);
  waveForce = map(forceBalance, -1, 1, 0.55, 0.05);

  if (isExploding) {
    explosionTimer--;
    if (explosionTimer <= 0) {
      isExploding = false;
      targetMoonSize = 80;
    }
  }

  moonX = lerp(moonX, mouseX || width / 2, 0.05);
  moonY = lerp(moonY, mouseY || height * 0.34, 0.05);
  if (!isExploding) {
    moonSize = lerp(moonSize, targetMoonSize, 0.04);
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
    fill(120, 190, 255, 70);
    circle(0, 0, moonSize * 1.15);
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
  let mode = isExploding ? '폭발 중 (달 소멸)' : waveForce > moonPull ? '파도 우세 (깎임)' : '달 우세 (흡수)';
  text(`상태: ${mode}`, 20, 30);
  text(`달 인력: ${nf(moonPull, 1, 2)} / 파도 힘: ${nf(waveForce, 1, 2)}`, 20, 50);
  text(`달 크기: ${floor(moonSize)} / ${maxSize}`, 20, 70);
}

class WaveParticle {
  constructor(index = 0) {
    this.index = index;
    this.layer = index % 3; // 0: 깊은 층, 1: 중간 층, 2: 수면·포말 층
    this.reset();
  }

  reset() {
    let bandStart = height * (0.56 + this.layer * 0.12);
    let bandEnd = min(height, bandStart + height * 0.16);
    this.pos = createVector(random(-40, width + 40), random(bandStart, bandEnd));
    this.baseY = this.pos.y;

    this.vel = createVector(0.9 + this.layer * 0.45, 0);
    this.acc = createVector(0, 0);

    let r = random();
    if (this.layer === 2 && r > 0.65) {
      this.size = random(4.5, 9.5); // 물마루 쪽 강조 입자
    } else {
      this.size = r < 0.6 ? random(2, 4.5) : random(5, 10);
    }

    this.col = BLUE_PALETTE[this.layer];
    this.waveAmp = 16 + this.layer * 9;
    this.freq = 0.0075 + this.layer * 0.002;
    this.speed = 0.032 + this.layer * 0.012;
    this.crestBoost = 0;
  }

  interact(mx, my) {
    let dir = p5.Vector.sub(createVector(mx, my), this.pos);
    let d = dir.mag();
    if (d < 0.001) return;
    dir.normalize();

    if (isExploding) {
      this.acc.add(dir.mult(-pushForce * 1.25));
      return;
    }

    // 달 근처에서는 파도 층이 휘어지며 끌려가게 함
    let pullRange = 260 + this.layer * 75;
    if (d < pullRange) {
      let pullWeight = map(d, 0, pullRange, 1.0, 0.0);
      let net = (moonPull - waveForce * 0.3) * pullWeight * 0.85;
      this.acc.add(dir.mult(net));
    }

    if (d < moonSize * 0.55) {
      if (waveForce > moonPull) {
        targetMoonSize = max(minSize, targetMoonSize - 0.06);
        this.vel.x *= -0.7;
        this.vel.y -= 1.8;
      } else {
        targetMoonSize = min(maxSize, targetMoonSize + 0.07);
        this.reset();
        if (targetMoonSize >= maxSize) {
          isExploding = true;
          explosionTimer = 45;
          moonSize = 0;
          targetMoonSize = 0;
        }
      }
    }
  }

  update() {
    // 진행 방향(오른쪽 너울)
    let flowX = 0.045 + this.layer * 0.02;
    this.acc.x += flowX;

    // 사인파 마루 계산 (파도 능선 위치)
    let wavePhase = frameCount * this.speed + this.pos.x * this.freq;
    let waveOffset = sin(wavePhase) * this.waveAmp;
    let targetY = constrain(this.baseY + waveOffset, height * 0.42, height + 10);

    // 현재 위치가 마루(crest)에 가까울수록 하이라이트
    this.crestBoost = map(sin(wavePhase), 0.35, 1.0, 0, 1, true);

    // 파도 궤도로 부드럽게 복원
    let springY = (targetY - this.pos.y) * 0.055;
    this.acc.y += springY;

    this.vel.add(this.acc);
    this.vel.mult(0.94);
    this.vel.limit(5.2);
    this.pos.add(this.vel);
    this.acc.mult(0);

    if (this.pos.x > width + 30) {
      this.pos.x = -30;
      this.baseY = constrain(this.baseY + random(-14, 14), height * 0.55, height);
    } else if (this.pos.x < -40) {
      this.pos.x = width + 20;
    }
  }

  display() {
    noStroke();
    if (isExploding) {
      fill(255, 185, 110, this.col[3]);
    } else if (waveForce > moonPull) {
      let r = min(255, this.col[0] + 55);
      let g = min(255, this.col[1] + 45);
      fill(r, g, 255, this.col[3]);
    } else {
      let r = lerp(this.col[0], 220, this.crestBoost * 0.55);
      let g = lerp(this.col[1], 248, this.crestBoost * 0.55);
      let b = lerp(this.col[2], 255, this.crestBoost * 0.4);
      fill(r, g, b, this.col[3]);
    }
    circle(this.pos.x, this.pos.y, this.size);
  }
}
