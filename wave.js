let moonImg = new Image();
let moonImgLoaded = false;
let moonX, moonY, moonSize = 80;

// 파일(index.html)을 직접 열어도(file://) 이미지가 뜨도록 브라우저 기본 Image를 사용
moonImg.onload = () => { moonImgLoaded = true; };
moonImg.onerror = () => {
  // png가 없을 때만 jpg로 폴백
  moonImg = new Image();
  moonImg.onload = () => { moonImgLoaded = true; };
  moonImg.onerror = () => { moonImgLoaded = false; };
  moonImg.src = 'assets/moon_round.jpg';
};
moonImg.src = 'assets/moon_round.png';

function setup() {
  createCanvas(800, 600);
  moonX = width / 2;
  moonY = height / 2 - 50;
}

function draw() {
  background(15, 20, 40);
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
