// 파도 스케치 1단계
// 끌어당기는 힘(Attractor)이 물을 위로 끌어올리며 좌우로 움직여서 파도가 만들어지고,
// 밀어내는 힘(Repeller)이 오른쪽 해안에서 파도를 부딪히며 튕겨냅니다.

let system; // 파티클들을 담아두는 곳 (바다)
let attractor; // 끌어당기는 힘: 물을 위로 끌어올려 파도의 봉우리를 만듦
let repeller; // 밀어내는 힘: 해안에 부딪힌 물을 튕겨냄

function setup() {
  createCanvas(720, 420);

  // 파티클은 바다 아래쪽(수면)에서 태어남
  system = new ParticleSystem(createVector(360, 405));

  // 끌어당기는 힘: 수면 위(하늘 쪽)에 있고, draw에서 좌우로 움직임
  attractor = new Attractor(createVector(360, 230), 0.045);

  // 밀어내는 힘: 오른쪽 아래(해안가)에 위치
  repeller = new Repeller(createVector(660, 380), 0.2, 120);
}

function draw() {
  background(5, 20, 45, 40); // 어두운 바다 배경, 살짝만 지워서 잔상이 남게 함

  // 1. 끌어당기는 힘을 좌우로 천천히 움직임 -> 파도가 밀려왔다 밀려나는 느낌
  attractor.position.x = 360 + sin(frameCount * 0.02) * 200;
  attractor.position.y = 230 + sin(frameCount * 0.03) * 15; // 위아래로 살짝 출렁임

  attractor.display();
  repeller.display();

  // 2. 해수면(아래쪽) 여기저기에서 새 파티클이 태어남
  for (let i = 0; i < 6; i++) {
    let pos = createVector(random(width), 405);
    let vel = createVector(random(-0.3, 0.3), random(-1.5, -0.5));
    system.addParticle(pos, vel);
  }

  // 3. 모든 파티클에 힘을 적용
  for (let p of system.particles) {
    p.applyForce(createVector(0.035, 0)); // 파도가 오른쪽으로 흘러가는 힘
    p.applyForce(attractor.calculateForce(p)); // 위로 끌어당김
    p.applyForce(repeller.calculateForce(p)); // 해안 근처면 튕겨냄
  }

  // 4. 파티클을 움직이고 그림
  system.run();

  // 안내 글자
  noStroke();
  fill(180, 210, 240, 220);
  textAlign(CENTER);
  textSize(14);
  text(
    "파도 1단계 : 파란 원(끌어당김)이 파도를 끌어올리고, 빨간 원(밀어냄)이 부딪혀 튕겨냅니다",
    width / 2,
    30
  );
}

// 파티클 하나 (물방울 하나)
class Particle {
  constructor(position, velocity) {
    this.acceleration = createVector(0, 0);
    this.velocity = velocity.copy();
    this.position = position.copy();
    this.lifespan = 255; // 수명: 255에서 시작해서 0이 되면 사라짐
    this.w = random(3, 7); // 물방울 크기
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
    this.velocity.mult(0.95); // 물의 저항: 속도가 조금씩 줄어듦
    this.position.add(this.velocity);
    this.lifespan -= 1; // 서서히 투명해지며 사라짐
    this.acceleration = createVector(0, 0);
  }

  display() {
    noStroke();
    fill(120, 200, 255, this.lifespan); // 파란 물방울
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

  // 위치와 속도를 넘겨주면 그 자리에서 새 파티클이 태어남
  addParticle(position, velocity) {
    this.particles.push(new Particle(position, velocity));
  }

  run() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let p = this.particles[i];
      p.run();
      if (p.isDead()) {
        this.particles.splice(i, 1); // 수명이 다한 파티클은 지움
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
