// 1. Torch follows the mouse or finger
function moveLight(e) {
  document.body.style.setProperty('--x', e.clientX + 'px');
  document.body.style.setProperty('--y', e.clientY + 'px');
}
addEventListener('pointermove', moveLight);
addEventListener('pointerdown', moveLight);

// 2. Floating dust
const canvas = document.getElementById('dust');
const ctx = canvas.getContext('2d');
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize);
resize();
const motes = Array.from({ length: 90 }, () => ({
  x: Math.random(), y: Math.random(), size: Math.random() * 2 + .5
}));
function drawDust() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffdcae';
  for (const m of motes) {
    m.y = (m.y + m.size * .00025) % 1;
    ctx.fillRect(m.x * canvas.width, m.y * canvas.height, m.size, m.size);
  }
  requestAnimationFrame(drawDust);
}
drawDust();

// 3. Typewriter story
const story = document.getElementById('story');
let timer;
function type(text) {
  clearInterval(timer);
  let i = 0;
  timer = setInterval(() => {
    story.textContent = text.slice(0, ++i);
    if (i >= text.length) clearInterval(timer);
  }, 40);
}

document.getElementById('start').addEventListener('click', (e) => {
  document.body.classList.add('awake');
  type('A locked door. Words on the wall. Somewhere, a clock is ticking.');
  e.target.hidden = true;
});
