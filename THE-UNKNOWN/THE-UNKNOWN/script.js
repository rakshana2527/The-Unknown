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

// 4. The game
const $ = (id) => document.getElementById(id);
let has = { key: false, page: false };
try { has = JSON.parse(localStorage.getItem('unknown')) || has; } catch {}
function save() { try { localStorage.setItem('unknown', JSON.stringify(has)); } catch {} }
function showBag() {
  const items = [has.key && 'Small brass key', has.page && 'Torn diary page'].filter(Boolean);
  $('bag').textContent = items.length ? 'You carry: ' + items.join(', ') : '';
}

let audio;
function beep(freq, length = .08) {
  if (!audio) return;
  const osc = audio.createOscillator(), vol = audio.createGain();
  osc.frequency.value = freq;
  vol.gain.setValueAtTime(.08, audio.currentTime);
  vol.gain.exponentialRampToValueAtTime(.001, audio.currentTime + length);
  osc.connect(vol).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + length);
}

function say(text) { $('pad').hidden = true; type(text); }

$('start').onclick = () => {
  audio = new (window.AudioContext || window.webkitAudioContext)();
  setInterval(() => beep(900, .03), 1000); // the clock ticks
  document.body.classList.add('playing');
  $('room').hidden = false;
  $('start').hidden = true;
  showBag();
  say('A locked door. Words on the wall. Somewhere, a clock is ticking.');
};

// What happens when you touch each thing
const actions = {
  note: () => say('“The clock lies. I pushed it one hour ahead so I would notice.” The handwriting looks familiar.'),
  clock: () => say('The hands show 3:17. The second hand ticks, but they never move.'),
  painting: () => {
    if (has.key) return say('A portrait with no face. Nothing else behind it.');
    has.key = true;
    say('You straighten the painting. A small brass key drops into your hand.');
  },
  desk: () => {
    if (!has.key) return say('The drawer is locked. It has a tiny keyhole.');
    has.page = true;
    say('The key fits. A diary page: “The door wants the TRUE time. Four digits, like 0000.”');
  },
  door: () => {
    say('Four wheels on the lock. It waits for a number.');
    $('pad').hidden = false;
  }
};
for (const id in actions) {
  $(id).onclick = () => { beep(220); actions[id](); save(); showBag(); };
}

$('try').onclick = () => {
  if ($('code').value !== '0217') {
    beep(90, .4);
    type('The lock doesn’t move. Think about what the clock is hiding.');
    return;
  }
  beep(520, 1);
  document.body.classList.add('free');
  $('pad').hidden = true;
  $('bag').textContent = '';
  has = { key: false, page: false };
  save();
  type('The door opens onto the same room. On the wall, one new tally mark. It is in your handwriting. THE END?');
};
