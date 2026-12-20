let particles = [];
const NUM_PARTICLES = 450;

let moon;
let shockwaves = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);
  noCursor();

  moon = new Moon(width / 2, height / 2);

  for (let i = 0; i < NUM_PARTICLES; i++) {
    particles.push(new WaveParticle(random(width), random(height)));
  }
}

function draw() {
  // 잔상이 은은하게 남는 깊은 밤바다 배경
  background(225, 45, 7, 22);

  // 폭발 시 충격파(링) 그리기
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    shockwaves[i].update();
    shockwaves[i].display();
    if (shockwaves[i].isDead()) {
      shockwaves.splice(i, 1);
    }
  }

  // 달 업데이트 (마우스 부드럽게 따라감)
  moon.update(mouseX, mouseY);

  // 파티클 업데이트 & 달과의 상호작용
  for (let p of particles) {
    moon.interact(p);
    p.update();
    p.display();
  }

  // 달을 가장 위에 그리기
  moon.display();

  // 하단 미니멀 상태 표시 (발표할 때 상태 변화가 한눈에 보이도록)
  drawStatusHUD();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ==========================================
// 🌕 Moon 클래스 (흡수 -> 과부하 -> 폭발)
// ==========================================
class Moon {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.baseRadius = 26;
    this.maxRadius = 95;
    this.radius = this.baseRadius;
    this.state = "ABSORB"; // "ABSORB" or "EXPLODE"
    this.explodeTimer = 0;
    this.absorbedCount = 0;
  }

  update(tx, ty) {
    // 마우스 위치로 부드럽게 이동 (0이 아닐 때)
    if (tx !== 0 || ty !== 0) {
      let target = createVector(tx, ty);
      this.pos.lerp(target, 0.12);
    }

    if (this.state === "EXPLODE") {
      this.explodeTimer--;
      // 폭발 직후 빠르게 수축
      this.radius = lerp(this.radius, this.baseRadius, 0.12);

      if (this.explodeTimer <= 0) {
        this.state = "ABSORB";
        this.radius = this.baseRadius;
        this.absorbedCount = 0;
      }
    }
  }

  interact(p) {
    let force = p5.Vector.sub(this.pos, p.pos);
    let d = force.mag();
    d = constrain(d, 5, 450);

    if (this.state === "ABSORB") {
      // 1) 끌어당기는 힘 (Attractor)
      let strength = (1.6 * (this.radius / this.baseRadius)) / (d * 0.045);
      strength = constrain(strength, 0, 0.85);
      force.normalize();
      force.mult(strength);
      p.applyForce(force);

      // 2) 달과 충돌하면 흡수 -> 달이 커짐!
      if (d < this.radius * 0.92) {
        this.radius += 0.35; // 요청하신 moonSize += 부분
        this.absorbedCount++;
        p.respawn(this.pos); // 흡수된 파티클은 먼 바다에서 다시 생성

        // 3) 일정 크기 이상 커지면 폭발(초신성)로 전환!
        if (this.radius >= this.maxRadius) {
          this.triggerExplosion();
        }
      }
    } else if (this.state === "EXPLODE") {
      // Repeller: 모든 파티클을 바깥으로 강하게 밀어냄
      let repel = p5.Vector.sub(p.pos, this.pos);
      let dist = max(repel.mag(), 8);
      if (dist < 480) {
        repel.normalize();
        let push = map(dist, 8, 480, 3.8, 0.15);
        repel.mult(push);
        p.applyForce(repel);
        p.excite(); // 폭발할 때 파티클 밝게 빛나도록
      }
    }
  }

  triggerExplosion() {
    this.state = "EXPLODE";
    this.explodeTimer = 55; // 약 1초간 척력 유지
    shockwaves.push(new Shockwave(this.pos.x, this.pos.y, this.maxRadius));

    // 폭발하는 순간 품고 있던 파티클들을 한 번에 방사형으로 뿜어냄
    for (let p of particles) {
      let dir = p5.Vector.sub(p.pos, this.pos);
      if (dir.mag() < 1) dir = p5.Vector.random2D();
      dir.normalize();
      let blast = random(9, 22);
      p.vel = dir.mult(blast);
      p.excite();
    }
  }

  display() {
    push();
    // 임계치에 가까워질수록 과부하 비율 (0 ~ 1)
    let ratio = constrain(
      map(this.radius, this.baseRadius, this.maxRadius, 0, 1),
      0,
      1
    );

    // 과부하 시 미세하게 떨리는 연출
    let shake = this.state === "ABSORB" ? pow(ratio, 3) * 4.5 : 0;
    translate(
      this.pos.x + random(-shake, shake),
      this.pos.y + random(-shake, shake)
    );

    // 은백색(차분함) -> 붉은 주황색(임계/폭발) 컬러 변화
    let hue = lerp(210, 18, pow(ratio, 1.5));
    let sat = lerp(18, 90, ratio);
    let bri = lerp(95, 100, ratio);

    if (this.state === "EXPLODE") {
      hue = 38;
      sat = 40;
      bri = 100;
    }

    // 바깥쪽 글로우 (밤티 안 나게 다층 알파 레이어)
    noStroke();
    for (let i = 4; i >= 1; i--) {
      let r = this.radius * (1 + i * 0.42);
      fill(hue, sat, bri, 5 / i);
      circle(0, 0, r * 2);
    }

    // 달 본체
    fill(hue, sat * 0.55, bri, 95);
    circle(0, 0, this.radius * 2);

    // 달 표면의 얇은 림 라이트
    noFill();
    stroke(hue, sat * 0.3, 100, 50);
    strokeWeight(1.5);
    circle(0, 0, this.radius * 2 - 2);

    pop();
  }
}

// ==========================================
// 🌊 WaveParticle 클래스 (파도 파티클)
// ==========================================
class WaveParticle {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D().mult(random(0.5, 2));
    this.acc = createVector(0, 0);
    this.maxSpeed = 6.5;
    this.size = random(2.2, 4.8);
    this.baseHue = random(185, 215); // 깊은 청록~바다 블루
    this.energy = 0; // 폭발 시 반짝임
  }

  applyForce(force) {
    this.acc.add(force);
  }

  excite() {
    this.energy = 1;
  }

  update() {
    this.vel.add(this.acc);
    // 평상시 속도 제한, 폭발 직후(energy 있을 때)는 빠르게 퍼짐
    let limit = this.energy > 0.1 ? 18 : this.maxSpeed;
    this.vel.limit(limit);
    this.pos.add(this.vel);
    this.acc.mult(0);

    // 자연스러운 저항(감쇠)
    this.vel.mult(0.985);
    this.energy *= 0.94;

    // 화면 밖으로 나가면 부드럽게 반대편에서 등장
    if (this.pos.x < 0) this.pos.x = width;
    if (this.pos.x > width) this.pos.x = 0;
    if (this.pos.y < 0) this.pos.y = height;
    if (this.pos.y > height) this.pos.y = 0;
  }

  respawn(moonPos) {
    // 달에게 먹힌 파티클은 화면 가장자리 랜덤 위치에서 다시 파도로 태어남
    let angle = random(TWO_PI);
    let dist = max(width, height) * 0.52;
    this.pos.set(moonPos.x + cos(angle) * dist, moonPos.y + sin(angle) * dist);
    this.vel = p5.Vector.random2D().mult(random(0.5, 1.5));
  }

  display() {
    noStroke();
    // 폭발 에너지가 있으면 따뜻한 화이트-골드로, 평상시는 청록-블루로 빛남
    let hue = lerp(this.baseHue, 42, this.energy);
    let sat = lerp(65, 20, this.energy);
    let bri = lerp(85, 100, this.energy);
    let alpha = lerp(65, 95, this.energy);

    // 은은한 번짐
    fill(hue, sat, bri, alpha * 0.28);
    circle(this.pos.x, this.pos.y, this.size * 2.8);

    // 코어
    fill(hue, sat, bri, alpha);
    circle(this.pos.x, this.pos.y, this.size);
  }
}

// ==========================================
// 💥 Shockwave 클래스 (폭발 시 퍼지는 파동 링)
// ==========================================
class Shockwave {
  constructor(x, y, startR) {
    this.x = x;
    this.y = y;
    this.r = startR;
    this.alpha = 85;
  }

  update() {
    this.r += 16;
    this.alpha -= 2.4;
  }

  display() {
    noFill();
    stroke(35, 35, 100, this.alpha);
    strokeWeight(map(this.alpha, 0, 85, 0.5, 4));
    circle(this.x, this.y, this.r * 2);
  }

  isDead() {
    return this.alpha <= 0;
  }
}

// ==========================================
// 하단 미니멀 상태 표시 (HUD)
// ==========================================
function drawStatusHUD() {
  let ratio = constrain(
    map(moon.radius, moon.baseRadius, moon.maxRadius, 0, 1),
    0,
    1
  );
  push();
  noStroke();
  textFont("sans-serif");
  textSize(12);
  textAlign(LEFT, BOTTOM);

  let label =
    moon.state === "EXPLODE"
      ? "STATE : SUPERNOVA (REPELLER)"
      : `STATE : ABSORBING  |  MASS ${Math.round(ratio * 100)}%`;

  fill(0, 0, 100, 55);
  text(label, 24, height - 24);
  pop();
}
