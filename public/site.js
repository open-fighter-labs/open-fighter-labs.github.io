const $ = (selector) => document.querySelector(selector);
const menu = $('.menu');
const nav = $('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
function updateNav() {
  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  let current = links.filter((link) => $(link.hash).getBoundingClientRect().top <= innerHeight * 0.35).at(-1);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = links.at(-1);
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', updateNav, { passive: true });
updateNav();
for (let i = 0; i < 23; i++) {
  const fleck = document.createElement('i');
  fleck.style.cssText =
    'left:' +
    (((i * 47) % 80) + 16) +
    '%;top:' +
    (((i * 57) % 80) + 28) +
    '%;width:' +
    ((i % 6) + 2) +
    'px;height:' +
    ((i % 2) + 1) +
    'px;animation-delay:-' +
    i * 0.7 +
    's;animation-duration:' +
    (4 + (i % 5)) +
    's';
  $('#sparks').append(fleck);
}
const showVideo = (dialog, src) => {
  const video = dialog.querySelector('video');
  video.src = src;
  if (!dialog.open) dialog.showModal();
  video.play().catch(() => {}); // Native controls remain available when autoplay is restricted.
};
for (const dialog of document.querySelectorAll('dialog:has(video)')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom)
    )
      dialog.close();
  };
  dialog.onclose = () => {
    const video = dialog.querySelector('video');
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
}
$('#watch').onclick = () => showVideo($('#film'), 'play/story/opening.mp4');
let active = 0;
function showFighter(index) {
  active = (index + fighters.length) % fighters.length;
  const f = fighters[active];
  $('#count').textContent =
    'Fighter ' + String(active + 1).padStart(2, '0') + ' / ' + String(fighters.length).padStart(2, '0');
  $('#fighter-name').textContent = f.name;
  $('#style').textContent = f.style;
  $('#signature').textContent = f.move;
  $('#power').textContent = f.power;
  $('#choose span').textContent = 'Play as ' + f.name.split(' ')[0];
  $('#choose').href = 'play/index.html?fighter=' + encodeURIComponent(f.id);
  showVideo($('#profile'), 'media/' + f.id + '.mp4');
}
for (const [index, f] of fighters.entries()) {
  const card = document.createElement('button');
  card.className = 'fighter ' + f.id;
  card.setAttribute('aria-label', 'Preview ' + f.name);
  const portrait = new Image();
  portrait.src = 'media/' + f.id + '.webp';
  portrait.alt = '';
  portrait.loading = 'lazy';
  const name = document.createElement('b');
  name.textContent = f.name;
  card.append(portrait, name);
  card.onclick = () => showFighter(index);
  $('#roster').append(card);
}
$('.cycle button:first-child').onclick = () => showFighter(active - 1);
$('.cycle button:last-child').onclick = () => showFighter(active + 1);

const replay = $('#replay');
const clips = document.querySelectorAll('#replays button');
for (const clip of clips) {
  clip.addEventListener('click', () => {
    const file = 'grounds/' + clip.dataset.clip;
    for (const item of clips) item.setAttribute('aria-pressed', String(item === clip));
    replay.poster = file + '.jpg';
    replay.src = file + '.mp4';
    replay.setAttribute('aria-label', clip.innerText.replace(/\s+/g, ' '));
    $('#replay-download').href = replay.src;
    $('#replay-info').textContent = clip.dataset.note;
    replay.play().catch(() => {}); // Native controls are available if autoplay is blocked.
    if (replay.getBoundingClientRect().top < $('header').offsetHeight)
      replay.scrollIntoView({ block: 'start' });
  });
}
replay.addEventListener('error', () => {
  $('#replay-info').textContent = 'Playback failed. Try the MP4 download or choose another recording.';
});
document.addEventListener(
  'play',
  (e) => {
    if (e.target !== replay && e.target instanceof HTMLVideoElement) replay.pause();
  },
  true,
);
