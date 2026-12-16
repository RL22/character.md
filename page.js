const preview = document.querySelector('#truth-preview');
const caption = document.querySelector('#truth-caption');
const cards = document.querySelectorAll('button.truth-card');

for (const card of cards) {
  const show = () => {
    preview.src = card.dataset.image;
    preview.alt = card.dataset.alt;
    caption.textContent = card.dataset.caption;
    cards.forEach((other) => other.setAttribute('aria-pressed', String(other === card)));
  };
  // click covers touch and keyboard activation
  for (const type of ['click', 'focus', 'mouseenter']) card.addEventListener(type, show);
}

// Scripted approval demo. The HTML holds the approved end state, so the page
// still reads correctly without JavaScript.
const demo = document.querySelector('#demo');
const approve = document.querySelector('#approve');
const reset = document.querySelector('#reset');
const status = document.querySelector('#demo-status');
const lines = [...document.querySelectorAll('#file-lines .line')];
const texts = lines.map((line) => line.textContent);
const slots = [...document.querySelectorAll('.slot')];
const rejected = slots.filter((slot) => slot.querySelector('.slot-drift')).length;
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
let timers = [];

const later = (ms, run) => timers.push(setTimeout(run, ms));

// The untyped rest stays in place but invisible, so nothing shifts while typing.
function typed(index, count) {
  const rest = document.createElement('span');
  rest.className = 'rest';
  rest.textContent = texts[index].slice(count);
  lines[index].replaceChildren(texts[index].slice(0, count), rest);
}

function finish() {
  timers.forEach(clearTimeout);
  timers = [];
  lines.forEach((line, i) => { line.textContent = texts[i]; });
  slots.forEach((slot) => slot.classList.add('filled'));
  status.textContent = 'Approved in this demo. Sample character.md v1 written. ' + (slots.length - rejected) + ' sample campaign slots filled, ' + rejected + ' rejected.';
}

function showFile(behavior) {
  document.querySelector('.file').scrollIntoView({ block: 'nearest', behavior });
}

function idle() {
  timers.forEach(clearTimeout);
  timers = [];
  demo.classList.remove('approved');
  lines.forEach((line, i) => typed(i, 0));
  slots.forEach((slot) => slot.classList.remove('filled'));
  approve.textContent = 'Approve anyway (demo)';
  approve.setAttribute('aria-disabled', 'false');
  reset.hidden = true;
  status.textContent = 'Not approved. The character file and campaign slots are locked.';
}

approve.addEventListener('click', () => {
  if (demo.classList.contains('approved')) return;
  demo.classList.add('approved');
  approve.textContent = 'Approved';
  approve.setAttribute('aria-disabled', 'true');
  reset.hidden = false;
  if (still.matches) {
    finish();
    return showFile('instant');
  }
  status.textContent = 'Approved. Writing the sample character file.';
  // Wait for the markers to land, then bring the file into view on small screens.
  later(450, () => showFile('smooth'));
  let at = 350;
  texts.forEach((text, i) => {
    for (let n = 2; n < text.length + 2; n += 2) later((at += 18), () => typed(i, n));
  });
  slots.forEach((slot) => later((at += 280), () => slot.classList.add('filled')));
  later(at + 100, finish);
});

reset.addEventListener('click', () => {
  idle();
  approve.focus();
});

still.addEventListener('change', () => {
  if (still.matches && demo.classList.contains('approved')) finish();
});

approve.hidden = false;
demo.classList.add('live');
idle();
