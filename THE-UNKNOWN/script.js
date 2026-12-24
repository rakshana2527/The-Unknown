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

// Draw the room to match what you have done, and show the next goal
let tilt = has.key ? 0 : 25;
function refresh() {
  $('painting').style.rotate = tilt + 'deg';
  $('drawer').style.translate = has.page ? '0 34px' : '0 0';
  $('desk').setAttribute('aria-label', has.page ? 'Open drawer' : 'Locked drawer');
  $('goal').textContent = !has.key ? 'Goal: something here is not straight. Fix it.'
    : !has.page ? 'Goal: use the key on the locked drawer.'
    : !has.peek ? 'Goal: what is the clock hiding?' : 'Goal: enter the TRUE time on the door.';
  showBag();
}

$('start').onclick = () => {
  audio = new (window.AudioContext || window.webkitAudioContext)();
  setInterval(() => beep(900, .03), 1000);
  document.body.classList.add('playing');
  $('room').hidden = $('goal').hidden = $('hint').hidden = false;
  $('start').hidden = true;
  if (has.room > 1) return enterRoom(has.room);
  refresh();
  say('A locked door. Touch things to look at them.');
};

// Drag the painting round to straighten it
let lastAngle = null;
const painting = $('painting');
function angleTo(e) {
  const r = painting.getBoundingClientRect();
  return Math.atan2(e.clientY - r.y - r.height / 2, e.clientX - r.x - r.width / 2) * 180 / Math.PI;
}
function turn(degrees) {
  if (has.key) return;
  tilt += degrees;
  if (Math.abs(tilt) < 4) {
    tilt = 0;
    lastAngle = null;
    has.key = true;
    save();
    beep(600, .4);
    say('Click! It hangs level and a small brass key drops into your hand.');
  }
  refresh();
}
painting.onpointerdown = (e) => { painting.setPointerCapture(e.pointerId); lastAngle = angleTo(e); };
painting.onpointermove = (e) => {
  if (lastAngle === null) return;
  const now = angleTo(e);
  const change = ((now - lastAngle + 540) % 360) - 180;
  lastAngle = now;
  turn(change);
};
painting.onpointerup = painting.onpointercancel = () => { lastAngle = null; };
painting.onkeydown = (e) => {
  if (e.key === 'ArrowLeft') turn(-5);
  if (e.key === 'ArrowRight') turn(5);
};

// Drag things: move() gets how far the pointer has travelled
function draggable(el, move) {
  let start = null;
  el.style.touchAction = 'none';
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); start = { x: e.clientX, y: e.clientY }; };
  el.onpointermove = (e) => { if (start) move(e.clientX - start.x, e.clientY - start.y); };
  el.onpointerup = el.onpointercancel = () => { start = null; };
}

// Slide the clock aside to see behind it
function peek(x) {
  x = Math.max(0, Math.min(130, x));
  $('clock').style.translate = x + 'px 0';
  $('secret').style.opacity = x > 20 ? 1 : 0;
  if (x > 80 && !has.peek) { has.peek = true; save(); beep(300, .3); say('Scratched behind the clock: “I run one hour AHEAD.”'); refresh(); }
}
draggable($('clock'), (dx) => peek(dx));

// Pull the drawer out
function pull(y) {
  if (!has.key || has.page) return;
  y = Math.max(0, Math.min(34, y));
  $('drawer').style.translate = '0 ' + y + 'px';
  if (y === 34) { has.page = true; save(); beep(150, .3); say('Inside, a diary page: “The door wants the TRUE time, as four digits. It reads time BACKWARDS.”'); refresh(); }
}
draggable($('desk'), (dx, dy) => pull(dy));

const actions = {
  note: () => say('“Time lies. Look behind it.” It is your handwriting.'),
  clock: (e) => { if (e.detail === 0) peek(130); say(has.peek ? '3:17. But you know better now.' : '3:17. It sits loose on its nail. Try sliding it.'); },
  painting: () => say(has.key ? 'A portrait with no face. It hangs straight now.' : 'It hangs crooked. Hold and drag it around until it is level.'),
  desk: (e) => {
    if (!has.key) return say('Locked. There is a tiny keyhole. You need a key.');
    if (e.detail === 0) pull(34);
    say(has.page ? 'The diary page: “The door wants the TRUE time, as four digits. It reads time BACKWARDS.”' : 'The key turns. Now pull the drawer down.');
  },
  door: () => { say('Enter four digits.'); $('pad').hidden = false; }
};
for (const id in actions) {
  $(id).onclick = (e) => { beep(220); actions[id](e); save(); refresh(); };
}

$('hint').onclick = () => say(!has.key ? 'Hold the painting and drag in a circle.'
  : !has.page ? 'Hold the drawer and drag downwards.'
  : !has.peek ? 'Drag the clock to the right.'
  : 'True time is one hour earlier. Four digits, then reverse them.');

$('try').onclick = () => {
  if ($('code').value !== '7120') {
    beep(90, .4);
    type('The lock doesn’t move. Read the diary again.');
    return;
  }
  has.room = 2; save(); beep(520, 1);
  interlude(2);
};
