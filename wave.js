const PARTICLE_COUNT = 650;
const BLUE_PALETTE = [[35, 95, 215, 175], [95, 175, 255, 190], [165, 235, 255, 210]];
let moonPull = 0.25, waveForce = 0.1, forceBalance = 0;
let moonSize = 80, minSize = 40, maxSize = 220;
let moonImg = new Image(), moonImgLoaded = false, particles = [], moonX, moonY;

moonImg.onload = () => { moonImgLoaded = true; };
moonImg.onerror = () => {
  moonImg = new Image();
  moonImg.onload = () => { moonImgLoaded = true; };
  moonImg.onerror = () => { moonImgLoaded = false; };
  moonImg.src = 'assets/moon_round.jpg';
};
moonImg.src = 'assets/moon_round.png';

function setup() {
  createCanvas(800, 600);
  moonX = width / 2;
  moonY = height / 2 - 50;
  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new WaveParticle(i));
}

function draw() {
  background(15, 20, 40);
  forceBalance = sin(frameCount * 0.01);
  moonPull = map(forceBalance, -1, 1, 0.12, 0.65);
  waveForce = map(forceBalance, -1, 1, 0.55, 0.05);

  moonX = lerp(moonX, mouseX || width / 2, 0.05);
  moonY = lerp(moonY, mouseY || height / 2 - 50, 0.05);

  drawMoonImage(moonX, moonY, moonSize);
  for (let p of particles) {
    p.pullAndAbsorb(moonX, moonY);
    p.update();
    p.display();
  }
}

function drawMoonImage(x, y, size) {
  // 현재 달 크기가 직관적으로 보이도록 얇은 외곽 기준선 표시
  noFill();
  stroke(165, 235, 255, 90);
  strokeWeight(1.5);
  circle(x, y, size + 8);
  noStroke();

  if (moonImgLoaded && moonImg.complete) {
    drawingContext.drawImage(moonImg, x - size / 2, y - size / 2, size, size);
  } else {
    fill(220, 226, 240);
    circle(x, y, size);
  }
}

class WaveParticle {
  constructor(index = 0) {
    this.phaseOffset = index * 0.17 + random(TWO_PI);
    this.reset();
  }
  reset() {
    this.pos = createVector(random(width), random(height * 0.55, height));
    this.baseY = this.pos.y;
    this.vel = createVector(random(-1.2, 1.2), random(-0.4, 0.4));
    this.acc = createVector(0, 0);
    let r = random();
    this.size = r < 0.55 ? random(2, 5) : r < 0.88 ? random(6, 10) : random(11, 16);
    this.col = random(BLUE_PALETTE);
    this.waveAmp = random(6, 18);
    this.waveSpeed = random(0.02, 0.05);
  }
  pullAndAbsorb(mx, my) {
    let dir = p5.Vector.sub(createVector(mx, my), this.pos);
    let d = dir.mag();
    dir.normalize();
    if (d < 420) this.acc.add(dir.mult(moonPull * 1.35));

    // 흡수 반경을 넓혀 입자가 달에 닿을 때 확실히 커지도록 조정
    if (d < moonSize * 0.65) {
      moonSize = min(maxSize, moonSize + moonPull * 1.85);
      this.reset();
    }
  }
  update() {
    this.acc.x += cos(frameCount * this.waveSpeed + this.phaseOffset) * 0.035;
    this.acc.y += sin(frameCount * this.waveSpeed + this.pos.x * 0.015 + this.phaseOffset) * 0.05;
    this.vel.add(this.acc);
    this.vel.mult(0.96);
    this.vel.limit(4.5);
    this.pos.add(this.vel);
    this.acc.mult(0);

    let targetY = constrain(this.baseY + sin(frameCount * 0.02 + this.pos.x * 0.01) * this.waveAmp, height * 0.35, height + 10);
    this.pos.y = lerp(this.pos.y, targetY, 0.04);

    if (this.pos.x < -20) this.pos.x = width + 20;
    if (this.pos.x > width + 20) this.pos.x = -20;
    if (this.pos.y < -20 || this.pos.y > height + 25) this.reset();
  }
  display() {
    noStroke();
    fill(this.col[0], this.col[1], this.col[2], this.col[3]);
    circle(this.pos.x, this.pos.y, this.size);
  }
}
