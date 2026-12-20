const PARTICLE_COUNT = 650;
const BLUE_PALETTE = [[35, 95, 215, 175], [95, 175, 255, 190], [165, 235, 255, 210]];
let moonPull = 0.25, waveForce = 0.1, forceBalance = 0, pushForce = 1.8;
let moonSize = 80, targetMoonSize = 80, minSize = 40, maxSize = 220;
let isExploding = false, explosionTimer = 0;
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
  createCanvas(windowWidth, windowHeight);
  moonX = width / 2; moonY = height / 2 - 50;
  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new WaveParticle(i));
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(15, 20, 40, 65);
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
  moonY = lerp(moonY, mouseY || height / 2 - 50, 0.05);
  if (!isExploding) {
    moonSize = lerp(moonSize, targetMoonSize, 0.04);
  }

  drawMoon();
  for (let p of particles) { p.interact(moonX, moonY); p.update(); p.display(); }
  drawUI();
}

function drawMoon() {
  if (isExploding) return;
  push(); translate(moonX, moonY); noStroke();
  if (waveForce > moonPull) { fill(120, 190, 255, 70); circle(0, 0, moonSize * 1.15); }
  if (moonImgLoaded && moonImg.complete) drawingContext.drawImage(moonImg, -moonSize / 2, -moonSize / 2, moonSize, moonSize);
  else { fill(220, 226, 240); circle(0, 0, moonSize); }
  pop();
}

function drawUI() {
  fill(255); textSize(14);
  let mode = isExploding ? '폭발 중 (달 소멸)' : waveForce > moonPull ? '파도 우세 (깎임)' : '달 우세 (흡수)';
  text(`상태: ${mode}`, 20, 30);
  text(`달 인력: ${nf(moonPull, 1, 2)} / 파도 힘: ${nf(waveForce, 1, 2)}`, 20, 50);
  text(`달 크기: ${floor(moonSize)} / ${maxSize}`, 20, 70);
}

class WaveParticle {
  constructor(index = 0) { this.phaseOffset = index * 0.17 + random(TWO_PI); this.reset(); }
  reset() {
    this.pos = createVector(random(width), random(height * 0.55, height)); this.baseY = this.pos.y;
    this.vel = createVector(random(-1.2, 1.2), random(-0.4, 0.4)); this.acc = createVector(0, 0);
    let r = random(); this.size = r < 0.55 ? random(2, 5) : r < 0.88 ? random(6, 10) : random(11, 16);
    this.col = random(BLUE_PALETTE); this.waveAmp = random(6, 18); this.waveSpeed = random(0.02, 0.05);
  }
  interact(mx, my) {
    let dir = p5.Vector.sub(createVector(mx, my), this.pos);
    let d = dir.mag(); dir.normalize();
    if (isExploding) { this.acc.add(dir.mult(-pushForce)); return; }
    if (d < 420) this.acc.add(dir.copy().mult((moonPull - waveForce * 0.35) * 1.2));
    if (d < moonSize * 0.55) {
      if (waveForce > moonPull) { targetMoonSize = max(minSize, targetMoonSize - 0.16); this.vel.mult(-0.85); }
      else {
        targetMoonSize = min(maxSize, targetMoonSize + 0.18);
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
    this.acc.x += cos(frameCount * this.waveSpeed + this.phaseOffset) * 0.035;
    this.acc.y += sin(frameCount * this.waveSpeed + this.pos.x * 0.015 + this.phaseOffset) * 0.05;
    this.vel.add(this.acc); this.vel.mult(0.96); this.vel.limit(4.5);
    this.pos.add(this.vel); this.acc.mult(0);
    let targetY = constrain(this.baseY + sin(frameCount * 0.02 + this.pos.x * 0.01) * this.waveAmp, height * 0.35, height + 10);
    this.pos.y = lerp(this.pos.y, targetY, 0.04);
    if (this.pos.x < -20) this.pos.x = width + 20; if (this.pos.x > width + 20) this.pos.x = -20;
    if (this.pos.y < -20 || this.pos.y > height + 25) this.reset();
  }
  display() {
    noStroke();
    if (isExploding) fill(255, 180, 100, this.col[3]);
    else if (waveForce > moonPull) fill(min(255, this.col[0] + 55), min(255, this.col[1] + 45), 255, this.col[3]);
    else fill(this.col[0], this.col[1], this.col[2], this.col[3]);
    circle(this.pos.x, this.pos.y, this.size);
  }
}
