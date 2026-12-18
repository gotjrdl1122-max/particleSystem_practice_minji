// 호흡 스케치 (최소 표현)
// ↑ 들이쉬기, ↓ 내쉬기, Space 숨 참기
// 화면에는 심장 윤곽선 하나와 그 둘레의 작은 점들만 남깁니다.
// 글자, 게이지바, 힘의 범위 원은 모두 덜어냈습니다.

let system; // 파티클들을 담아두는 곳
let attractor; // 끌어당기는 힘 (들이쉴 때 강해짐)
let repeller; // 밀어내는 힘 (내쉴 때 강해짐)
let breath = 0; // -1(내쉼) ~ 1(들이쉼) 사이를 오가는 값
let holdTime = 0; // 숨을 참은 시간 (프레임 단위)
const MAX_HOLD = 300; // 60프레임 × 5초 = 300
const CX = 360; // 심장 중심 x
const CY = 210; // 심장 중심 y

function setup() {
  createCanvas(720, 420);
  strokeCap(ROUND);

  // 파티클은 심장 둘레에서 태어남
  system = new ParticleSystem(createVector(CX, CY));

  // 두 힘 모두 심장 중심에 있음
  attractor = new Attractor(createVector(CX, CY), 0.05);
  repeller = new Repeller(createVector(CX, CY), 0.05, 170);
}

function draw() {
  // 잔상 없이 매 프레임 깨끗하게 지움
  background(8, 10, 14);

  // --- 호흡 입력 ---
  // 스페이스바를 누르고 있으면 숨을 참음
  // (p5 2.x에서는 숫자 32 대신 'Space'라는 이름으로 확인해야 함)
  let holding = keyIsDown('Space');

  if (holding) {
    holdTime += 1; // breath 값을 그대로 유지한 채 참은 시간만 늘림
  } else if (keyIsDown(UP_ARROW)) {
    breath += 0.02; // ↑ 들이쉬기
    holdTime = 0;
  } else if (keyIsDown(DOWN_ARROW)) {
    breath -= 0.02; // ↓ 내쉬기
    holdTime = 0;
  } else {
    breath = breath * 0.98; // 아무 키도 안 누르면 천천히 원래대로
    holdTime = 0;
  }
  breath = constrain(breath, -1, 1);

  // 들이쉴 때만 끌어당기는 힘이, 내쉴 때만 밀어내는 힘이 세짐
  attractor.strength = 0.02 + max(breath, 0) * 0.45;
  repeller.strength = 0.02 + max(-breath, 0) * 0.45;

  // --- 심장 ---
  let r = map(breath, -1, 1, 30, 90); // 들이쉬면 커지고 내쉬면 작아짐

  if (holding) {
    r += sin(frameCount * 0.35) * 0.7; // 숨을 참는 동안 미세한 떨림
    if (holdTime >= MAX_HOLD) {
      r += sin(frameCount * 0.25) * 2; // 5초가 지나면 조금 더 크게 울림
    }
  }

  // 들이쉴수록 따뜻한 분홍, 내쉴수록 차가운 푸른 회색
  let t = (breath + 1) / 2;
  let cr = lerp(120, 255, t);
  let cg = lerp(150, 185, t);
  let cb = lerp(185, 195, t);

  // 숨을 참는 동안에는 게이지바 대신 윤곽선이 서서히 밝아짐
  // 5초가 되면 가장 밝고 따뜻한 빛이 됨
  let holdProgress = constrain(holdTime / MAX_HOLD, 0, 1);
  let alpha = holding ? lerp(120, 255, holdProgress) : 160;
  if (holding && holdTime >= MAX_HOLD) {
    cg = lerp(cg, 240, 0.6);
    cb = lerp(cb, 230, 0.6);
  }

  noFill();
  stroke(cr, cg, cb, alpha);
  strokeWeight(1.4);
  drawHeart(CX, CY, r * 2);

  // --- 파티클 ---
  // 심장 테두리에서 조금씩만 태어나게 해서 점의 밀도를 낮춤
  if (frameCount % 3 === 0 && system.particles.length < 140) {
    let angle = random(TWO_PI);
    let distance = r * 0.9 + random(0, 8);
    system.addParticle(
      createVector(
        CX + cos(angle) * distance,
        CY + sin(angle) * distance
      )
    );
  }

  for (let p of system.particles) {
    p.applyForce(attractor.calculateForce(p));
    p.applyForce(repeller.calculateForce(p));
    if (holding) {
      p.velocity.mult(0.93); // 숨을 참으면 점들의 움직임도 잠잠해짐
    }
  }

  system.run();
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

// 파티클 하나 (작은 점 하나)
class Particle {
  constructor(position) {
    this.acceleration = createVector(0, 0);
    this.velocity = createVector(random(-0.3, 0.3), random(-0.3, 0.3));
    this.position = position.copy();
    this.lifespan = 255;
    this.w = random(1.2, 2.8); // 점을 작고 고르게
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
    this.velocity.mult(0.92); // 마찰
    this.position.add(this.velocity);
    this.lifespan -= 1.6;
    this.acceleration = createVector(0, 0);
  }

  display() {
    // 점들도 심장과 같은 색 온도를 아주 옅게 나눠 가짐
    let t = (breath + 1) / 2;
    noStroke();
    fill(
      lerp(130, 235, t),
      lerp(160, 192, t),
      lerp(195, 200, t),
      this.lifespan * 0.6
    );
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

  addParticle(position) {
    // 위치를 넘겨주면 그 자리에서, 안 넘기면 origin에서 태어남
    if (position) {
      this.particles.push(new Particle(position));
    } else {
      this.particles.push(new Particle(this.origin));
    }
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
}
