// 파도 스케치 2단계 : 달과 바위
// 달(끌어당기는 힘)이 물을 끌어올리고, 바위(밀어내는 힘)가 물을 부딪혀 튕겨냅니다.

let system; // 물방울들을 담아두는 곳
let moon; // 끌어당기는 힘 (마우스를 따라오는 달)
let rock; // 밀어내는 힘 (오른쪽 아래 바위)
let moonStarted = false; // 마우스를 아직 움직이지 않았는지 기억

// 달의 크기를 조절하는 변수들
const BASE_MOON_SIZE = 84; // 평소 달의 크기
const MAX_MOON_SIZE = 150; // 달이 먹을 수 있는 최대 크기
let moonSize = BASE_MOON_SIZE; // 지금 달의 크기 (처음에는 평소 크기)

// 달이 지금까지 먹은 물방울 개수
let eatenCount = 0;

// 달 주변에서 물방울을 먹을 수 있는 범위 (달이 클수록 넓어짐)
let absorbRadius = BASE_MOON_SIZE * 0.85;

// 물방울이 먹힌 자리에 잠깐 보여줄 작은 빛 원들을 담아두는 목록
let eatEffects = [];

// 달이 폭발 중인지 기억하는 변수 (평소에는 false)
let isExploding = false;
// 폭발이 몇 프레임 남았는지 세는 타이머 (평소에는 0)
let explodeTimer = 0;

// 진짜 달 사진 (파일을 그냥 열어도 불러올 수 있게 Image를 사용)
let moonImg = new Image();
moonImg.src = "assets/moon_round.png";

function setup() {
  createCanvas(720, 420);
  background(2, 6, 16); // 캔버스를 한 번 불투명하게 채워둠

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

  // 달 크기(moonSize)를 기준으로 먹는 범위를 계산
  // 지금은 값만 계산하고, 물방울을 지우거나 달 크기를 바꾸지는 않음
  absorbRadius = moonSize * 0.85;

  // 2. 수면: 살랑이는 곡선으로 바다의 표면을 그려줌
  noStroke();
  fill(12, 30, 60, 80);
  beginShape();
  vertex(0, height);
  for (let x = 0; x <= width; x += 20) {
    vertex(x, surfaceY(x));
  }
  vertex(width, height);
  endShape(CLOSE);

  // 수면의 윤곽선: 파도의 능선을 살짝 밝게
  noFill();
  stroke(120, 165, 220, 45);
  strokeWeight(1);
  beginShape();
  for (let x = 0; x <= width; x += 20) {
    vertex(x, surfaceY(x));
  }
  endShape();

  // 3. 바위 (물에 잠긴 실루엣)
  rock.display();

  // 4. 수면 곡선 위에서 물방울이 태어남
  for (let i = 0; i < 4; i++) {
    let x = random(width);
    let slope = cos(x * 0.012 + frameCount * 0.02); // 그 지점 수면의 기울기
    let pos = createVector(x, surfaceY(x));
    let vel = createVector(slope * 0.5 + random(-0.15, 0.15), random(-1.3, -0.5));
    system.addParticle(pos, vel);
  }

  // 이번 프레임에 달이 얼마나 커졌는지 기억하는 변수
  // (한 프레임에 여러 개가 닿아도 최대 +3까지만 오르게 함)
  let frameGrowth = 0;

  // 폭발 중에는 달 대신 밀어내는 힘(Repeller)을 달 위치에 만듦
  // (평소에는 쓰지 않고, 폭발할 때만 잠깐 사용)
  let blast = null;
  if (isExploding) {
    blast = new Repeller(moon.position, 0.9, 200); // 힘 0.9, 범위 200
  }

  // 5. 모든 물방울에 힘을 적용
  for (let p of system.particles) {
    p.applyForce(createVector(0.02, 0)); // 아주 약한 바닷물의 흐름
    p.applyForce(createVector(0, 0.02)); // 중력: 솟아오른 물방울이 다시 떨어짐

    if (isExploding) {
      // 폭발 중에는 달이 당기지 않고 바깥으로 세게 밀어냄
      p.applyForce(blast.calculateForce(p));
    } else {
      p.applyForce(moon.calculateForce(p)); // 평소에는 달이 끌어당김
    }
    p.applyForce(rock.calculateForce(p)); // 바위가 밀어냄

    // 달과 물방울 사이의 거리 구하기
    let d = dist(p.position.x, p.position.y, moon.position.x, moon.position.y);

    // 폭발 중이 아닐 때만 달이 물방울을 먹음
    if (!isExploding && d < absorbRadius && p.lifespan > 0) {
      // 천천히 흐려지는 대신 바로 사라지게 함 (-1이면 죽은 것으로 처리됨)
      p.lifespan = -1;

      // 먹힌 자리에 작은 빛 원을 잠깐 남김 (약 4프레임 동안 보임)
      eatEffects.push({
        x: p.position.x,
        y: p.position.y,
        size: random(14, 22), // 빛 원의 지름
        timer: 4, // 남은 프레임 수
      });

      // 먹은 개수 세기
      eatenCount += 1;

      // 물방울 하나를 먹을 때마다 달을 0.8씩 키움
      // 단, 이번 프레임에 이미 3만큼 컸다면 더 키우지 않음
      if (frameGrowth < 3) {
        let add = min(0.8, 3 - frameGrowth); // 3을 넘지 않는 만큼만 더함
        moonSize += add;
        frameGrowth += add;
      }
    }
  }

  // 달 크기는 최대 크기를 넘을 수 없음
  moonSize = min(moonSize, MAX_MOON_SIZE);

  // 달이 최대 크기에 닿았고 아직 폭발 중이 아니면 바로 폭발 시작
  if (moonSize >= MAX_MOON_SIZE && !isExploding) {
    isExploding = true; // 폭발 중으로 바꿈
    explodeTimer = 35; // 35프레임 동안 폭발

    // 폭발하는 순간 달 주변에서 물방울을 사방으로 튀어나가게 함
    for (let i = 0; i < 60; i++) {
      let angle = random(TWO_PI); // 아무 방향이나 골라서
      let offset = createVector(cos(angle), sin(angle)).mult(random(10, 30));
      let pos = p5.Vector.add(moon.position, offset); // 달 근처에서 시작
      let vel = createVector(cos(angle), sin(angle)).mult(random(2, 6)); // 바깥으로 튀어나감
      system.addParticle(pos, vel);
    }
  }

  // 폭발 중이면 타이머를 하나씩 줄이고, 0이 되면 폭발 종료
  if (isExploding) {
    explodeTimer -= 1;
    if (explodeTimer <= 0) {
      isExploding = false; // 폭발 끝
      explodeTimer = 0;
      resetEatenCount(); // 달을 처음 크기로 되돌림
    }
  }

  // 6. 물방울과 달을 그림
  system.run();
  moon.display();

  // 먹힌 자리에 남은 작은 빛 원을 그림
  noStroke();
  for (let i = eatEffects.length - 1; i >= 0; i--) {
    let e = eatEffects[i];
    // 남은 시간이 적을수록 점점 옅어짐
    let alpha = (e.timer / 4) * 220;
    fill(210, 240, 255, alpha); // 밝은 하늘빛
    ellipse(e.x, e.y, e.size, e.size);

    // 흰색 속빛을 조금 더 작게 겹쳐서 반짝이는 느낌
    fill(255, 255, 255, alpha);
    ellipse(e.x, e.y, e.size * 0.45, e.size * 0.45);

    e.timer -= 1; // 한 프레임 지날 때마다 줄어듦
    if (e.timer <= 0) {
      eatEffects.splice(i, 1); // 4프레임이 지나면 목록에서 지움
    }
  }

  // 7. 안내 글자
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

// 수면의 높이: 가로 위치에 따라 살랑살랑 물결치는 곡선
function surfaceY(x) {
  return 402 + sin(x * 0.012 + frameCount * 0.02) * 5;
}

// 폭발이 끝났을 때 달을 처음 상태로 되돌리는 함수
// (폭발 기능을 만들면 폭발이 끝나는 순간 이 함수를 부르면 됨)
function resetEatenCount() {
  eatenCount = 0;
  moonSize = BASE_MOON_SIZE;
}

// 파티클 하나 (물방울 하나)
class Particle {
  constructor(position, velocity) {
    this.acceleration = createVector(0, 0);
    this.velocity = velocity.copy();
    this.position = position.copy();
    this.lifespan = 255; // 수명: 255에서 시작해서 0이 되면 사라짐
    this.w = random(1.2, 3.0); // 물방울 크기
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
    this.lifespan -= 1.0; // 아주 천천히 옅어지며 사라짐
    this.acceleration = createVector(0, 0);
  }

  display() {
    noStroke();
    let alpha = this.lifespan * 0.55; // 수명이 다할수록 옅어짐

    // 물방울 주위의 아주 옅은 물빛 (물비린내 대신 은은한 번짐)
    fill(110, 165, 230, alpha * 0.12);
    ellipse(this.position.x, this.position.y, this.w * 2.6, this.w * 2.6);

    // 살아 있는 동안은 달빛을 받아 밝게, 수명이 다할수록 짙은 파랑으로
    let c = lerpColor(color(70, 130, 200), color(205, 230, 255), this.lifespan / 255);
    c.setAlpha(alpha);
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

    // 1. 달 주변의 빛무리: 부드러운 원형 그라데이션
    let g = ctx.createRadialGradient(x, y, 2, x, y, 46);
    g.addColorStop(0, "rgba(190,220,255,0.20)");
    g.addColorStop(0.5, "rgba(120,170,240,0.05)");
    g.addColorStop(1, "rgba(80,130,255,0)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. 진짜 달 사진 (배경이 투명한 동그란 사진이라 그대로 그리면 됨)
    // moonSize 값을 사용해서 달의 크기를 바꿈 (가운데가 기준이 되도록 절반씩 뺌)
    ctx.drawImage(moonImg, x - moonSize / 2, y - moonSize / 2, moonSize, moonSize);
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
  }
}
