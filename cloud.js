// ======================================================
// 구름 스케치 1단계
// 입자들이 가운데로 모였다가(끌어당김),
// 가까운 입자들은 바깥으로 밀리면서(밀어냄)
// 구름 덩어리처럼 보글보글 흘러가는 화면
// ======================================================

let system;         // 입자들을 담아두는 시스템
let attractor;      // 끌어당기는 힘
let repeller;       // 구름 모양을 둥글게 잡아주는 밀어내는 힘
let mouseRepeller;  // 마우스를 따라다니는 밀어내는 힘

function setup() {
  createCanvas(720, 420);

  // 구름의 중심 위치
  system = new ParticleSystem(createVector(width / 2, height / 2));

  // 1) 끌어당기는 힘: 입자를 구름 가운데로 살짝 모으기
  attractor = new Attractor(createVector(width / 2, height / 2), 0.045);

  // 2) 밀어내는 힘: 중심에 너무 가까운 입자를 바깥으로 밀어내기
  //    (그래서 구름이 한 점에 뭉치지 않고 둥글게 부풀어 오름)
  repeller = new Repeller(createVector(width / 2, height / 2), 0.12, 30);

  // 3) 마우스용 밀어내는 힘: 처음에는 화면 밖에 두어 구름에 영향을 주지 않음
  mouseRepeller = new Repeller(createVector(-1000, -1000), 0.35, 90);

  // 시작할 때 입자를 미리 만들어 둠
  for (let i = 0; i < 150; i++) {
    system.addParticle();
  }
}

function draw() {
  // 하늘색 배경을 살짝만 덮어서 이전 입자가 은은하게 남도록 함
  background(135, 190, 235, 60);

  // 힘의 중심이 천천히 움직이게 함
  attractor.update();
  repeller.update();

  // 마우스가 화면 안에 있으면 그 위치로 밀어내는 힘을 옮김
  if (mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
    mouseRepeller.position.set(mouseX, mouseY);
  } else {
    mouseRepeller.position.set(-1000, -1000); // 화면 밖이면 구름에 영향 없음
  }

  // 3프레임마다 입자를 하나씩 새로 추가해 구름이 계속 살아 있게 함
  if (frameCount % 3 === 0) {
    system.addParticle();
  }

  // 모든 입자에 끌어당기는 힘과 밀어내는 힘들을 함께 적용
  for (let p of system.particles) {
    p.applyForce(attractor.calculateForce(p));
    p.applyForce(repeller.calculateForce(p));
    p.applyForce(mouseRepeller.calculateForce(p));
  }

  system.run();
}

// ---------------- 입자 하나 ----------------
class Particle {
  constructor(position) {
    this.acceleration = createVector(0, 0);
    this.velocity = createVector(random(-0.5, 0.5), random(-0.5, 0.5));

    // 중심 근처의 랜덤한 곳에서 태어나도록 살짝 흩어 놓음
    this.position = position.copy();
    this.position.x += random(-70, 70);
    this.position.y += random(-50, 50);

    this.lifespan = 255;          // 수명 (서서히 사라짐)
    this.size = random(22, 48);   // 구름 방울 크기
  }

  run() {
    this.update();
    this.display();
  }

  // 입자에 힘을 더해 줌
  applyForce(force) {
    this.acceleration.add(force);
  }

  update() {
    // 아주 작은 랜덤 움직임을 더해 구름이 살아 있는 느낌을 줌
    this.velocity.x += random(-0.01, 0.01);
    this.velocity.y += random(-0.01, 0.01);

    this.velocity.add(this.acceleration);
    this.velocity.mult(0.96);     // 마찰: 너무 빨라지지 않게 함
    this.position.add(this.velocity);

    this.lifespan -= 0.7;         // 천천히 사라짐
    this.acceleration.set(0, 0);  // 다음 프레임을 위해 힘 초기화
  }

  display() {
    noStroke();
    // 흰색 구름 방울 (수명이 줄수록 투명해짐)
    fill(255, this.lifespan * 0.22);
    circle(this.position.x, this.position.y, this.size);
  }

  isDead() {
    return this.lifespan < 0;
  }
}

// ---------------- 입자들을 관리하는 시스템 ----------------
class ParticleSystem {
  constructor(position) {
    this.origin = position.copy();
    this.particles = [];
  }

  addParticle() {
    this.particles.push(new Particle(this.origin));
  }

  run() {
    // 뒤에서부터 지우면 배열이 밀려도 안전함
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let p = this.particles[i];
      p.run();

      if (p.isDead()) {
        this.particles.splice(i, 1);
      }
    }
  }
}

// ---------------- 끌어당기는 힘 ----------------
class Attractor {
  constructor(position, strength) {
    this.position = position.copy();
    this.strength = strength;
    this.baseX = position.x;
  }

  update() {
    // 구름 중심이 아주 천천히 좌우로 흔들림
    this.position.x = this.baseX + sin(frameCount * 0.01) * 30;
  }

  calculateForce(p) {
    // 입자 → 중심 방향의 힘을 만듦
    let force = p5.Vector.sub(this.position, p.position);
    force.setMag(this.strength);
    return force;
  }
}

// ---------------- 밀어내는 힘 ----------------
class Repeller {
  constructor(position, strength, radius) {
    this.position = position.copy();
    this.strength = strength;
    this.radius = radius; // 이 거리 안에 있는 입자만 밀어냄
    this.baseX = position.x;
  }

  update() {
    // 끌어당기는 힘과 같은 속도로 함께 흔들림
    this.position.x = this.baseX + sin(frameCount * 0.01) * 30;
  }

  calculateForce(p) {
    // 중심 → 입자 방향의 힘을 만듦 (끌어당김과 반대 방향)
    let force = p5.Vector.sub(p.position, this.position);
    let d = force.mag();

    if (d < this.radius) {
      // 중심에 아주 가까우면 약하게, 반경에 가까워질수록 세게 밀기
      // (그래서 입자가 가운데를 완전히 비우지 않고 구름처럼 채워짐)
      force.setMag(this.strength * (d / this.radius));
      return force;
    }

    // 반경 밖에 있으면 미는 힘 없음
    return createVector(0, 0);
  }
}
