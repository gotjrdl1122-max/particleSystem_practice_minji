// 달 이미지 (파일을 직접 열어도 뜨도록 브라우저 기본 Image 사용)
let moonImg = new Image();
let moonImgLoaded = false;
let moonX, moonY, moonSize = 80;

moonImg.onload = () => { moonImgLoaded = true; };
moonImg.onerror = () => {
  // png가 없을 때만 jpg로 폴백
  moonImg = new Image();
  moonImg.onload = () => { moonImgLoaded = true; };
  moonImg.onerror = () => { moonImgLoaded = false; };
  moonImg.src = 'assets/moon_round.jpg';
};
moonImg.src = 'assets/moon_round.png';

let particles = [];

function setup() {
  createCanvas(800, 600);
  moonX = width / 2;
  moonY = height / 2 - 50;
  for (let i = 0; i < 160; i++) particles.push(new WaveParticle());
}

function draw() {
  background(15, 20, 40);
  for (let p of particles) {
    p.update();
    p.display();
  }
  drawMoon();
}

function drawMoon() {
  if (moonImgLoaded && moonImg.complete) {
    drawingContext.drawImage(
      moonImg,
      moonX - moonSize / 2,
      moonY - moonSize / 2,
      moonSize,
      moonSize
    );
  } else {
    noStroke();
    fill(220, 226, 240);
    circle(moonX, moonY, moonSize);
  }
}

class WaveParticle {
  constructor() { this.reset(); }
  reset() {
    this.pos = createVector(random(width), random(height * 0.65, height));
    this.vel = createVector(random(-1, 1), random(-1, 1));
    this.acc = createVector(0, 0);
    this.size = random(4, 9);
  }
  update() {
    this.vel.add(this.acc);
    this.vel.limit(5);
    this.pos.add(this.vel);
    this.acc.mult(0);
    if (this.pos.x < 0 || this.pos.x > width || this.pos.y < 0 || this.pos.y > height) this.reset();
  }
  display() {
    noStroke();
    fill(110, 180, 255, 180);
    circle(this.pos.x, this.pos.y, this.size);
  }
}
