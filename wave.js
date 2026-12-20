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
const PARTICLE_COUNT = 650; // 기존 160개에서 대폭 증가

// 파란색 기반 3가지 톤 (딥 블루, 스카이 블루, 시안/포말 블루)
const BLUE_PALETTE = [
  [35, 95, 215, 175],   // 1. 깊은 바다 블루
  [95, 175, 255, 190],  // 2. 밝은 파도 블루
  [165, 235, 255, 210]  // 3. 물거품 시안
];

function setup() {
  createCanvas(800, 600);
  moonX = width / 2;
  moonY = height / 2 - 50;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(new WaveParticle(i));
  }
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
  constructor(index = 0) {
    this.phaseOffset = index * 0.17 + random(TWO_PI);
    this.reset();
  }

  reset() {
    this.pos = createVector(random(width), random(height * 0.55, height));
    this.baseY = this.pos.y;
    this.vel = createVector(random(-1.2, 1.2), random(-0.4, 0.4));
    this.acc = createVector(0, 0);

    // 크기 편차를 크게 주어 앞뒤 깊이감 표현
    let r = random();
    if (r < 0.55) this.size = random(2, 5);       // 잔물결 입자
    else if (r < 0.88) this.size = random(6, 10); // 중간 파도 입자
    else this.size = random(11, 16);              // 큰 포말·너울 입자

    // 파란색 기반 3가지 색 중 선택
    this.col = random(BLUE_PALETTE);
    this.waveAmp = random(6, 18);     // 일렁임 높이
    this.waveSpeed = random(0.02, 0.05);
  }

  update() {
    // 실제 파도처럼 좌우 너울과 상하 일렁임을 acc에 더해줌
    let waveX = cos(frameCount * this.waveSpeed + this.phaseOffset) * 0.035;
    let waveY = sin(frameCount * this.waveSpeed + this.pos.x * 0.015 + this.phaseOffset) * 0.05;

    this.acc.x += waveX;
    this.acc.y += waveY;

    this.vel.add(this.acc);
    this.vel.mult(0.96); // 물속 저항감으로 부드러운 감속
    this.vel.limit(4.5);

    this.pos.add(this.vel);
    this.acc.mult(0);

    // 수면 기준선에서 크게 벗어나지 않도록 살짝 복원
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
