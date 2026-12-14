// 파도 스케치 2단계 : 달과 바위
// 달(끌어당기는 힘)이 물을 끌어올리고, 바위(밀어내는 힘)가 물을 부딪혀 튕겨냅니다.

let system; // 물방울들을 담아두는 곳
let moon; // 끌어당기는 힘 (마우스를 따라오는 달)
let rock; // 밀어내는 힘 (오른쪽 아래 바위)
let moonStarted = false; // 마우스를 아직 움직이지 않았는지 기억
// 진짜 달 사진 (파일을 그냥 열어도 불러올 수 있게 Image를 사용)
let moonImg = new Image();
moonImg.src = "assets/moon.png";

function setup() {
  createCanvas(720, 420);

  // 물방울은 바다 아래쪽(수면)에서 태어남
  system = new ParticleSystem(createVector(360, 405));

  // 달: 처음에는 화면 가운데 위쪽에 있음
  moon = new Attractor(createVector(430, 200), 0.05);

  // 바위: 오른쪽 아래 해안가에 있음
  rock = new Repeller(createVector(650, 400), 0.22, 130);
}

// 마우스를 한 번이라도 움직이면 달이 마우스를 따라가기 시작함
function mouseMoved() {
  moonStarted = true;
}

function draw() {
  if (!moonImg.complete) return; // 사진이 준비되기 전에는 기다림

  background(2, 6, 16, 50); // 깊은 밤바다. 아주 천천히 지워져서 빛의 궤적이 남음

  // 1. 달이 향할 목표 지점 정하기
  let target;
  if (moonStarted) {
    target = createVector(mouseX, mouseY); // 마우스가 있는 곳
  } else {
    target = createVector(360 + sin(frameCount * 0.01) * 180, 200); // 가만히 두면 스스로 흐름
  }
  target.y = constrain(target.y, 80, 300); // 달은 바다 위(하늘)에만 머무름
  moon.position.lerp(target, 0.04); // 한 번에 확 가지 않고 부드럽게 따라감

  // 2. 바위 (물에 잠긴 실루엣)
  rock.display();

  // 3. 해수면 여기저기에서 물방울이 태어남
  for (let i = 0; i < 5; i++) {
    let pos = createVector(random(width), 405);
    let vel = createVector(random(-0.2, 0.2), random(-1.2, -0.4));
    system.addParticle(pos, vel);
  }

  // 4. 모든 물방울에 힘을 적용
  for (let p of system.particles) {
    p.applyForce(createVector(0.02, 0)); // 아주 약한 바닷물의 흐름
    p.applyForce(moon.calculateForce(p)); // 달이 끌어당김
    p.applyForce(rock.calculateForce(p)); // 바위가 밀어냄
  }

  // 5. 물방울과 달을 그림
  system.run();
  moon.display();

  // 6. 안내 글자
  noStroke();
  fill(170, 200, 235, 120);
  textAlign(CENTER);
  textSize(13);
  if (moonStarted) {
    text("달이 물을 당기고, 바위가 물을 밀어냅니다", width / 2, 30);
  } else {
    text("마우스를 움직여 달을 불러보세요", width / 2, 30);
  }
}

// 파티클 하나 (물방울 하나)
class Particle {
  constructor(position, velocity) {
    this.acceleration = createVector(0, 0);
    this.velocity = velocity.copy();
    this.position = position.copy();
    this.lifespan = 255; // 수명: 255에서 시작해서 0이 되면 사라짐
    this.w = random(1.5, 3.5); // 물방울 크기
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
    this.lifespan -= 0.8; // 아주 천천히 옅어지며 사라짐
    this.acceleration = createVector(0, 0);
  }

  display() {
    noStroke();
    // 살아 있는 동안은 달빛을 받아 밝게, 수명이 다할수록 짙은 파랑으로
    let c = lerpColor(color(80, 140, 210), color(200, 225, 255), this.lifespan / 255);
    c.setAlpha(this.lifespan * 0.45); // 너무 밝지 않게 은은하게
    fill(c);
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

// 끌어당기는 힘 (달)
class Attractor {
  constructor(position, strength) {
    this.position = position.copy();
    this.strength = strength;
  }

  // 물방울을 자기 쪽으로 당기는 힘을 계산
  calculateForce(p) {
    let force = p5.Vector.sub(this.position, p.position);
    force.setMag(this.strength);
    return force;
  }

  display() {
    let ctx = drawingContext; // 그림을 직접 그리는 도구
    let x = this.position.x;
    let y = this.position.y;
    let r = 36; // 달의 반지름 (사진 크기 72의 절반)

    // 1. 달 주변의 빛무리: 동그란 그라데이션으로 부드럽게 번지게 그림
    let g = ctx.createRadialGradient(x, y, 2, x, y, 44);
    g.addColorStop(0, "rgba(190,220,255,0.20)");
    g.addColorStop(0.5, "rgba(120,170,240,0.05)");
    g.addColorStop(1, "rgba(80,130,255,0)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 44, 0, Math.PI * 2);
    ctx.fill();

    // 2. 진짜 달 사진: 달 모양 동그라미 안에서만 잘라서 그림
    //    (그래야 사진의 네모난 검은 배경이 보이지 않음)
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(moonImg, x - 40, y - 40, 80, 80); // 달이 테두리까지 꽉 차게
    ctx.restore();
  }
}

// 밀어내는 힘 (바위)
class Repeller {
  constructor(position, strength, radius) {
    this.position = position.copy();
    this.strength = strength;
    this.radius = radius;
  }

  // 가까이 있는 물방울만 바깥으로 밀어냄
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
    // 물을 막아서는 바위 (꼭짓점을 이어서 그림)
    fill(9, 16, 30);
    stroke(110, 150, 200, 55); // 달빛이 스치는 바위 윗면
    beginShape();
    vertex(this.position.x - 130, this.position.y + 40);
    vertex(this.position.x - 85, this.position.y - 10);
    vertex(this.position.x - 30, this.position.y - 50);
    vertex(this.position.x + 25, this.position.y - 42);
    vertex(this.position.x + 80, this.position.y - 8);
    vertex(this.position.x + 130, this.position.y + 40);
    endShape(CLOSE);

    // 힘이 미치는 범위 (아주 옅은 동그라미)
    noFill();
    stroke(120, 160, 220, 18);
    ellipse(this.position.x, this.position.y, this.radius * 2, this.radius * 2);
  }
}
