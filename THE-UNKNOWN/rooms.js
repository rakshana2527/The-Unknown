// Rooms 2 and 3
let room = 2, held;
function enterRoom(n) {
  room = n;
  ['goal', 'hint', 'room', 'pad'].forEach((id) => $(id).hidden = true);
  $('level').hidden = false;
  $('radio').hidden = n !== 2;
  $('cellar').hidden = n !== 3;
  $('help').hidden = n > 3;
  $('title').textContent = ['The Radio Room', 'The Basement', 'You Remember'][n - 2];
  $('msg').textContent = [
    'A radio, a second locked door, and a card: “Trust only voices that say REMEMBER. They vanish when you turn away.”',
    'Dead dark. Turn the crank in circles. When the power dies, the fuses fall back.',
    'Light floods the house. The last photograph shows you, locking the bedroom door from inside. You did this so you would finally stop and remember. THE END.'
  ][n - 2];
}

// Radio: hold the dial on a station to hear it
const stations = {
  917: 'Remember: LAST, swap the first and final digits.',
  984: 'Remember: the numbers are five, eight, three, nine.',
  1011: 'Add two to every digit. Quickly. Trust me.',
  1042: 'Remember: FIRST, take one away from every digit.'
};
$('dial').oninput = () => {
  const v = Number($('dial').value);
  $('freq').textContent = (v / 10).toFixed(1);
  const gap = Math.min(...Object.keys(stations).map((f) => Math.abs(f - v)));
  if (gap < 15) beep(700 - gap * 30, .05);
  clearTimeout(held);
  $('msg').textContent = 'kkhhhh…';
  if (stations[v]) held = setTimeout(() => $('msg').textContent = stations[v], 1200);
};
$('try2').onclick = () => {
  if ($('code2').value !== '8724') { beep(90, .4); $('msg').textContent = 'Wrong. The radio laughs.'; return; }
  clearTimeout(held);
  has.room = 3; save(); enterRoom(3);
};

// Basement: crank for power, then light all seven fuses
let fuses, power = 0, last = null;
function press(i) { for (const d of [6, 0, 1]) fuses[(i + d) % 7] = !fuses[(i + d) % 7]; }
function resetFuses() { fuses = Array(7).fill(true); [0, 2, 5].forEach(press); draw(); }
function draw() {
  [...$('fuses').children].forEach((b, i) => { b.className = fuses[i] ? 'on' : ''; b.disabled = power <= 0; });
  $('power').value = power;
}
for (let i = 0; i < 7; i++) {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Fuse ' + (i + 1));
  b.onclick = () => {
    press(i); beep(300 + i * 60); draw();
    if (fuses.every(Boolean)) { has.room = 4; save(); beep(800, 1.5); enterRoom(4); }
  };
  $('fuses').append(b);
}
resetFuses();

const crank = $('crank');
let spin = 0;
function wind(deg) { spin += deg; crank.style.rotate = spin + 'deg'; power = Math.min(100, power + deg / 15); draw(); }
crank.onpointerdown = (e) => { crank.setPointerCapture(e.pointerId); last = null; };
crank.onpointermove = (e) => {
  if (!crank.hasPointerCapture(e.pointerId)) return;
  const r = crank.getBoundingClientRect();
  const a = Math.atan2(e.clientY - r.y - r.height / 2, e.clientX - r.x - r.width / 2) * 180 / Math.PI;
  const change = last === null ? 0 : ((a - last + 540) % 360) - 180;
  last = a;
  if (change > 0) wind(change);
};
crank.onkeydown = (e) => { if (e.key === 'ArrowRight') wind(45); };
setInterval(() => {
  if (room !== 3 || power <= 0) return;
  power = Math.max(0, power - .6);
  if (power === 0) { beep(60, .8); resetFuses(); }
  draw();
}, 100);

$('help').onclick = () => $('msg').textContent = room === 2
  ? 'Listen near 91.7, 98.4 and 104.2. Apply FIRST before LAST.'
  : 'Each fuse flips itself and both neighbours (the ends are connected). Three presses are enough.';
$('restart').onclick = () => { localStorage.removeItem('unknown'); location.reload(); };
