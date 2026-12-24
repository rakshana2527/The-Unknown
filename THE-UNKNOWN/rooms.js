// Rooms 2, 3, the screens between them, and the ending
let room = 2, held;

function show(step, title, msg) {
  ['goal', 'hint', 'room', 'pad', 'suspects', 'radio', 'cellar', 'next', 'help'].forEach((id) => $(id).hidden = true);
  $('level').hidden = false;
  $('step').textContent = step;
  $('title').textContent = title;
  $('msg').textContent = msg;
}

function nextButton(label, action) {
  $('next').hidden = false;
  $('next').textContent = label;
  $('next').onclick = action;
}

// "Next room" screen with a returning memory
function interlude(n) {
  room = 0;
  show('A memory returns', 'Door open', n === 2
    ? 'You remember Meera arguing with someone. Her brother Kiran hosts a night show on the radio.'
    : 'The voice on the air was Kiran’s, live from 2 to 3. Downstairs, someone is knocking: Anu, the housekeeper?');
  nextButton('Next room', () => enterRoom(n));
}

function enterRoom(n) {
  room = n;
  if (n === 4) return ending();
  show('Room ' + n + ' of 3', n === 2 ? 'The radio room' : 'The basement', n === 2
    ? 'A card says: “Trust only voices that say REMEMBER. They vanish when you turn away.”'
    : 'Someone is knocking on the pipes. Press Listen, then knock back.');
  $(n === 2 ? 'radio' : 'cellar').hidden = false;
  $('help').hidden = false;
}

// Room 2: hold the dial on a station to hear it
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
  has.room = 3; save(); interlude(3);
};

// Room 3: repeat the knocks. The last round is backwards.
let seq = [], pos = 0, round = 1, playing = false;
const tones = [220, 294, 370, 440];
tones.forEach((tone, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Pipe ' + (i + 1));
  b.onclick = () => knock(i);
  $('pipes').append(b);
});
function flash(i) {
  const b = $('pipes').children[i];
  beep(tones[i], .3);
  b.classList.add('lit');
  setTimeout(() => b.classList.remove('lit'), 300);
}
function listen() {
  if (playing) return;
  playing = true; pos = 0;
  seq = Array.from({ length: round + 3 }, () => Math.floor(Math.random() * 4));
  $('msg').textContent = round < 3 ? 'Round ' + round + ' of 3. Listen…' : 'Last round. Answer BACKWARDS.';
  seq.forEach((i, n) => setTimeout(() => flash(i), 800 + n * 600));
  setTimeout(() => { playing = false; $('msg').textContent = round < 3 ? 'Your turn.' : 'Your turn. Backwards.'; }, 800 + seq.length * 600);
}
function knock(i) {
  if (playing || !seq.length) return;
  flash(i);
  const want = round < 3 ? seq[pos] : seq[seq.length - 1 - pos];
  if (i !== want) { seq = []; $('msg').textContent = 'Silence. Wrong knock. Press Listen again.'; return; }
  if (++pos < seq.length) return;
  seq = [];
  if (round === 3) { has.room = 4; save(); return ending(); }
  round++;
  $('msg').textContent = 'It knocks back. Press Listen.';
}
$('listen').onclick = listen;

// Ending: what you learned in the rooms decides who did it
function ending() {
  show('The last door', 'Under the floor', 'The knocks were Anu’s. The bolt is on the outside: she was trapped all night. One floorboard is loose.');
  nextButton('Lift the board', () => {
    beep(60, 2);
    $('level').classList.add('found');
    show('The body', 'Meera', 'Under a dusty sheet. Her own watch, always correct, broke when she fell. It reads 2:17.');
    nextButton('Name the killer', accuse);
  });
}

const statements = {
  Kiran: '“At two I was live on the radio.”',
  Anu: '“Before two I was locked in the basement.”',
  Dev: '“She was already dead when I got there. The bedroom clock said 3:00.”'
};
function accuse() {
  show('One chance', 'Who is lying?', 'Use what the rooms taught you.');
  $('suspects').hidden = false;
  $('suspects').replaceChildren(...Object.entries(statements).map(([name, words]) => {
    const b = document.createElement('button');
    b.textContent = name + ': ' + words;
    b.onclick = () => verdict(name);
    return b;
  }));
}
function verdict(name) {
  const right = name === 'Dev';
  beep(right ? 800 : 80, 1.5);
  show('The verdict', right ? 'Justice' : 'The wrong name', right
    ? 'That clock runs an hour fast, so Dev was there at 2:00, while Meera was still alive. He confesses. You remember the rest, and you are free.'
    : name + ' is taken away. That night, you hear Dev’s car outside, and the clock starts again.');
  nextButton(right ? 'Play again' : 'Try the night again', () => $('restart').click());
}

$('help').onclick = () => $('msg').textContent = room === 2
  ? 'Listen near 91.7, 98.4 and 104.2. Apply FIRST before LAST.'
  : 'Watch which pipe glows. In the last round, start from the final knock.';
$('restart').onclick = () => { localStorage.removeItem('unknown'); location.reload(); };
