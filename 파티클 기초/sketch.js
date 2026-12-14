let system1;
let system2;
let attractor;
let repeller;

function setup() {
  createCanvas(720, 420);

  system1 = new ParticleSystem(createVector(240, 340));
  system2 = new ParticleSystem(createVector(480, 340));

  attractor = new Attractor(createVector(360, 150), 0.14);
  repeller = new Repeller(createVector(360, 240), 0.25, 100);
}

function draw() {
  background(0, 30);

  // 파란색은 부드럽게 좌우로 움직이고, 주황색은 마우스를 따라감
  attractor.update();
  repeller.update();

  attractor.display();
  repeller.display();

  system1.addParticle();
  system2.addParticle();

  for (let p of system1.particles) {
    p.applyForce(attractor.calculateForce(p));
    p.applyForce(repeller.calculateForce(p));
  }

  for (let p of system2.particles) {
    p.applyForce(attractor.calculateForce(p));
    p.applyForce(repeller.calculateForce(p));
  }

  system1.run();
  system2.run();
}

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

  applyForce(aForce) {
    this.acceleration.add(aForce);
  }

  update() {
    this.velocity.add(this.acceleration);
    this.position.add(this.velocity);
    this.lifespan -= 5;
    this.acceleration = createVector(0, 0);
  }

  display() {
    stroke(200, this.lifespan);
    strokeWeight(2);
    fill(127, this.lifespan);
    ellipse(this.position.x, this.position.y, this.w, this.w);
  }

  isDead() {
    return this.lifespan < 0;
  }
}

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

class Attractor {
  constructor(position, strength) {
    this.position = position.copy();
    this.strength = strength;
  }

  update() {
    // 중심(360)을 기준으로 좌우로 천천히 흔들림
    this.position.x = 360 + sin(frameCount * 0.03) * 140;
  }

  calculateForce(p) {
    let force = p5.Vector.sub(this.position, p.position);
    force.setMag(this.strength);
    return force;
  }

  display() {
    noFill();
    stroke(120, 200, 255, 170);
    strokeWeight(2);
    ellipse(this.position.x, this.position.y, 26, 26);
  }
}

class Repeller {
  constructor(position, strength, radius) {
    this.position = position.copy();
    this.strength = strength;
    this.radius = radius;
  }

  update() {
    // 마우스가 캔버스 안에 있으면 따라옴
    if (mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height) {
      this.position.x = mouseX;
      this.position.y = mouseY;
    }
  }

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
    stroke(255, 130, 110, 170);
    strokeWeight(2);
    ellipse(this.position.x, this.position.y, this.radius * 2, this.radius * 2);
  }
}