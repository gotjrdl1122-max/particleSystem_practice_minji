// 호흡 스케치: 심장 모양 + 숨 참기
// ↑ 들이쉬기, ↓ 내쉬기, Space 숨 참기

let system; // 파티클들을 담아두는 곳
let attractor; // 끌어당기는 힘 (들이쉴 때 강해짐)
let repeller; // 밀어내는 힘 (내쉴 때 강해짐)
let breath = 0; // -1(내쉼) ~ 1(들이쉼) 사이를 오가는 값

function setup() {
  createCanvas(720, 420);

  // 화면 아래쪽에서 파티클이 태어남
  system = new ParticleSystem(createVector(360, 400));

  // 두 힘 모두 화면 가운데에 있음
  attractor = new Attractor(createVector(360, 210), 0.05);
  repeller = new Repeller(createVector(360, 210), 0.05, 170);
}

function draw() {
  background(0, 30);

  // 스페이스바를 누르고 있으면 숨을 참음
  // (p5 2.x에서는 숫자 32 대신 'Space'라는 이름으로 확인해야 함)
  let holding = keyIsDown('Space');

  if (holding) {
    // 숨 참기: breath 값을 그대로 유지함
  } else if (keyIsDown(UP_ARROW)) {
    breath += 0.02; // ↑ 들이쉬기: breath가 1 쪽으로 감
  } else if (keyIsDown(DOWN_ARROW)) {
    breath -= 0.02; // ↓ 내쉬기: breath가 -1 쪽으로 감
  } else {
    breath = breath * 0.98; // 아무 키도 안 누르면 천천히 원래대로 돌아감
  }
  breath = constrain(breath, -1, 1); // -1 ~ 1 범위를 벗어나지 않게 함

  // 들이쉴 때만 끌어당기는 힘이 세지고, 내쉴 때만 밀어내는 힘이 세짐
  attractor.strength = 0.02 + max(breath, 0) * 0.45;
  repeller.strength = 0.02 + max(-breath, 0) * 0.45;

  // 화면 가운데의 커졌다 작아지는 하트 = 심장
  let r = map(breath, -1, 1, 30, 90); // 들이쉬면 커지고 내쉬면 작아짐
  if (holding) {
    r = r + sin(frameCount * 0.15) * 2; // 숨을 참는 동안 살짝 떨림
  }
  noFill();
  if (holding) {
    stroke(255, 170, 190, 220); // 참는 동안은 더 밝은 분홍
  } else {
    stroke(255, 120, 140, 170);
  }
  strokeWeight(2);
  drawHeart(360, 210, r * 2); // 하트 그리기

  // 힘의 위치 표시 (힘을 직접 눈으로 보여줌)
  attractor.display();
  repeller.display();

  // 매 순간 파티클이 조금씩 생김
  system.addParticle();

  // 각 파티클에 두 힘을 모두 적용
  for (let p of system.particles) {
    p.applyForce(attractor.calculateForce(p));
    p.applyForce(repeller.calculateForce(p));
    if (holding) {
      p.velocity.mult(0.95); // 숨을 참으면 파티클 움직임도 잠잠해짐
    }
  }

  system.run();

  // 지금 숨 상태를 글자로 알려줌
  noStroke();
  fill(200, 220, 255);
  textAlign(CENTER);
  textSize(16);
  if (holding) {
    text("숨 참는 중...", 360, 40);
  } else if (breath > 0.05) {
    text("↑ 들이쉬는 중...", 360, 40);
  } else if (breath < -0.05) {
    text("↓ 내쉬는 중...", 360, 40);
  } else {
    text("방향키로 숨을 조절해 보세요", 360, 40);
  }

  // 아래쪽에 사용 방법 표시
  textSize(13);
  fill(150, 170, 200);
  text("↑ 들이쉬기   /   ↓ 내쉬기   /   Space 숨 참기", 360, 405);
}

// 심장 모양 그리기 (cx, cy = 심장 중심, s = 심장 크기)
// 곡선(bezier) 4개를 이어 붙여서 하트를 그립니다.
function drawHeart(cx, cy, s) {
  let top = cy - s * 0.1; // 위쪽 가운데 오목한 점
  let left = cx - s * 0.5; // 왼쪽 끝
  let right = cx + s * 0.5; // 오른쪽 끝
  let bottom = cy + s * 0.5; // 아래 뾰족한 점

  // 위 가운데 → 왼쪽 볼록
  bezier(cx, top, cx, cy - s * 0.5, left, cy - s * 0.5, left, cy - s * 0.1);
  // 왼쪽 볼록 → 아래 뾰족한 끝
  bezier(left, cy - s * 0.1, left, cy + s * 0.2, cx, cy + s * 0.4, cx, bottom);
  // 아래 뾰족한 끝 → 오른쪽 볼록
  bezier(cx, bottom, cx, cy + s * 0.4, right, cy + s * 0.2, right, cy - s * 0.1);
  // 오른쪽 볼록 → 위 가운데
  bezier(right, cy - s * 0.1, right, cy - s * 0.5, cx, cy - s * 0.5, cx, top);
}

// 파티클 하나 (점 하나)
class Particle {
  constructor(position) {
    this.acceleration = createVector(0, 0);
    this.velocity = createVector(random(-1, 1), random(-1, 0));
    this.position = position.copy();
    this.lifespan = 255;
    this.w = random(4, 10);
  }

  run() {
    this.update();
    this.display();
  }

  // 힘을 받으면 가속도에 더해짐
  applyForce(aForce) {
    this.acceleration.add(aForce);
  }

  update() {
    this.velocity.add(this.acceleration);
    this.position.add(this.velocity);
    this.lifespan -= 2;
    this.acceleration = createVector(0, 0);
  }

  display() {
    noStroke();
    fill(150, 200, 255, this.lifespan);
    ellipse(this.position.x, this.position.y, this.w, this.w);
  }

  isDead() {
    return this.lifespan < 0;
  }
}

// 파티클을 만들고 관리하는 시스템
class ParticleSystem {
  constructor(position) {
    this.origin = position.copy();
    this.particles = [];
  }

  addParticle() {
    this.particles.push(new Particle(this.origin));
  }

  run() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let p = this.particles[i];
      p.run();
      if (p.isDead()) {
        this.particles.splice(i, 1);
      }
    }
  }
}

// 끌어당기는 힘
class Attractor {
  constructor(position, strength) {
    this.position = position.copy();
    this.strength = strength;
  }

  // 파티클을 자기 쪽으로 당기는 힘을 계산
  calculateForce(p) {
    let force = p5.Vector.sub(this.position, p.position);
    force.setMag(this.strength);
    return force;
  }

  display() {
    noFill();
    stroke(120, 200, 255, 150);
    ellipse(this.position.x, this.position.y, 26, 26);
  }
}

// 밀어내는 힘
class Repeller {
  constructor(position, strength, radius) {
    this.position = position.copy();
    this.strength = strength;
    this.radius = radius;
  }

  // 가까이 있는 파티클만 바깥으로 밀어냄
  calculateForce(p) {
    let force = p5.Vector.sub(p.position, this.position);
    let d = force.mag();
    if (d < this.radius) {
      force.setMag(this.strength);
      return force;
    }
    return createVector(0, 0);
  }

  display() {
    noFill();
    stroke(255, 130, 110, 150);
    ellipse(this.position.x, this.position.y, this.radius * 2, this.radius * 2);
  }
}
