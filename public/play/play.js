'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const canvas = $('canvas'),
  g = canvas.getContext('2d', { alpha: false }),
  arena = $('#arena'),
  modal = $('#overlay'),
  guide = $('dialog'),
  video = $('video');
const colors = ['#64e4ff', '#ff9558'],
  floor = 610,
  back = new Image();
back.src = 'assets/stage.png';
const inputs = game.keys;
const modeIds = ['local', 'cpu', 'watch', 'story'];
const firstMode = modeIds.indexOf(game.modes[0]);
const humanCount = [2, 1, 0, game.storyHumans];
const pair = game.opening.map((id) => roster.findIndex((f) => f.id === id));
const columns = roster.length === 2 || roster.length === 4 ? 2 : 3;
$('#grid').classList.toggle('short', columns === 2);
$('#grid').classList.toggle('single-row', roster.length <= columns);
function setup() {
  document.title = game.title;
  $('.logo span').textContent = $('dialog small').textContent = game.title.toUpperCase();
  $('canvas').setAttribute('aria-label', game.stage);
  $$('nav button').forEach((b, i) => {
    b.hidden = !game.modes.includes(modeIds[i]);
  });
  const arrows = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  inputs.forEach((layout, i) => {
    const text = layout.map((k) => arrows[k] || k.replace(/^(Key|Digit)/, ''));
    const keys = [text.slice(0, 4).join(' '), text[4], text.slice(5, 7).join(' / '), ...text.slice(7)];
    $$('table tr')
      .slice(1)
      .forEach((row, j) => (row.cells[i + 1].textContent = keys[j]));
    $$('.strip>div')
      [i].querySelectorAll('kbd')
      .forEach((key, j) => (key.textContent = keys[[0, 1, 4, 5][j]]));
  });
  $('#effects').textContent = roster
    .flatMap((f) => [
      f.heal ? f.name + ' restores ' + f.heal + ' life on activation.' : '',
      f.drain ? f.name + ' drains up to ' + f.drain + ' meter per combo hit.' : '',
    ])
    .filter(Boolean)
    .join(' ');
}
const held = new Set(),
  pressed = [-1, -1],
  pads = [[], []],
  selected = [...pair],
  ready = [false, false];
const names = ['Local VS', 'Vs CPU', 'Watch CPU', 'Story'];
let phase = 'pick',
  mode = firstMode,
  turn = 0,
  duel,
  round,
  wins,
  clock = 0,
  previous = 0,
  carry = 0,
  elapsed = 0,
  token = 0,
  paused = false,
  guidePaused = false;
let historyLog = [],
  clipRequest,
  clipURL;
let muted = false,
  audio,
  fx = [],
  shake = 0,
  freezeGlow = 0,
  banner = ['', ''],
  bannerTime = [0, 0],
  filmCallback;
const samples = [];
function soundInit() {
  if (muted || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    sounds.forEach((b, i) =>
      audio
        .decodeAudioData(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer)
        .then((s) => (samples[i] = s)),
    );
  }
  if (audio.state === 'suspended') audio.resume();
}
function sound(id = 0, speed = 1, volume = 0.55) {
  if (!audio || muted || !samples[id]) return;
  const src = audio.createBufferSource(),
    amp = audio.createGain();
  src.buffer = samples[id];
  src.playbackRate.value = speed;
  amp.gain.value = volume;
  src.connect(amp);
  amp.connect(audio.destination);
  src.start();
}
function img(src) {
  const i = new Image();
  i.src = 'data:image/webp;base64,' + src[2];
  return [src[0], src[1], i];
}
const loaded = new Map(),
  scripts = new Map();
function register(id, data) {
  const f = roster.find((r) => r.id === id);
  const pixels = Object.create(null);
  const tasks = Object.entries(data.sprites);
  const job = (async () => {
    for (let i = 0; i < tasks.length; i += 10)
      await Promise.all(
        tasks.slice(i, i + 10).map(async ([key, vals]) => {
          const sprite = img(vals);
          await sprite[2].decode();
          pixels[key] = sprite;
        }),
      );
    return { ...f, a: data.a, pixels };
  })();
  loaded.set(id, job);
}
function load(index) {
  const id = roster[index].id;
  if (!scripts.has(id)) {
    const pro = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = 'assets/fighter-' + id + '.js';
      el.onload = () => {
        el.remove();
        loaded.has(id) ? resolve(loaded.get(id)) : reject(Error(id));
      };
      el.onerror = () => {
        el.remove();
        reject(Error(id));
      };
      document.head.append(el);
    });
    scripts.set(id, pro);
  }
  return scripts.get(id);
}
for (const [i, f] of roster.entries()) {
  f.face = img(f.portrait)[2];
  f.idles = f.preview.map(img);
  const b = document.createElement('button');
  b.className = 'tile';
  b.style.setProperty('--accent', f.color);
  b.setAttribute('aria-label', f.name);
  b.append(f.face);
  const caption = document.createElement('span');
  caption.textContent = f.name.split(' ')[0].toUpperCase();
  b.append(caption);
  b.onclick = () => {
    if (phase !== 'pick' || mode === 3) return;
    if (ready[0] && ready[1]) ready.fill(false);
    selected[turn] = i;
    lock(turn);
  };
  $('#grid').append(b);
}
function positionUI() {
  const story = mode === 3;
  $('#mode').textContent = story ? game.chapter : names[mode] + '   /   Best of three';
  $('h1').textContent = story
    ? pair.map((i) => roster[i].name.split(' ')[0]).join(' VS ')
    : 'SELECT FIGHTERS';
  $('#grid').hidden = story;
  $('#start').textContent = story ? 'Play story  ›' : 'Start fight  ›';
  $('#hint').textContent = story
    ? (game.storyHumans === 1
        ? 'Play as ' + roster[pair[0]].name
        : game.storyHumans === 2
          ? 'Local VS'
          : 'CPU vs CPU') + '  •  One decisive round'
    : ready.every(Boolean)
      ? 'Both ready  •  Press Enter to fight'
      : 'Choose P' + (turn + 1) + '  •  Click a portrait or use movement keys';
  $$('.name').forEach((el, i) => {
    const f = roster[selected[i]],
      cpuSide = i >= humanCount[mode];
    el.querySelector('button').textContent =
      (cpuSide ? 'CPU ' + (i + 1) : 'P' + (i + 1)) +
      (story ? '' : ready[i] ? '  ✓ READY' : turn === i ? '  / SELECT' : '');
    el.querySelector('button').onclick = () => {
      if (!story) {
        ready[i] = false;
        turn = i;
        positionUI();
      }
    };
    el.querySelector('strong').textContent = f.name;
    el.querySelector('span').textContent = f.move + '  ·  ' + (f.counter ? 'Counter' : 'Rush');
  });
  $$('.tile').forEach((el, i) => {
    el.classList.toggle('left', selected[0] === i);
    el.classList.toggle('right', selected[1] === i);
    el.querySelectorAll('em').forEach((b) => b.remove());
    selected.forEach((v, j) => {
      if (v !== i) return;
      const b = document.createElement('em');
      b.className = j ? 'b' : 'a';
      b.textContent = 'P' + (j + 1);
      el.append(b);
    });
  });
}
function lock(i) {
  ready[i] = !ready[i];
  turn = ready[i] ? 1 - i : i;
  sound(1, 1.4, 0.32);
  positionUI();
}
function clearInput() {
  held.clear();
  pressed.fill(-1);
}
function screen(next) {
  arena.classList.toggle('picking', next === 'pick');
  arena.classList.toggle('story', mode === 3);
  phase = next;
  clock = 0;
  carry = 0;
  clearInput();
  $('#select').hidden = next !== 'pick';
  $('#pause').hidden = !['battle', 'intro'].includes(next);
  modal.hidden = true;
  modal.className = '';
  $('video').hidden = next !== 'film';
  $('#skip').hidden = true;
  const live = next === 'battle' || next === 'intro';
  document.body.classList.toggle('fighting', live);
  $('#touch').hidden = !live || !humanCount[mode] || !matchMedia('(pointer:coarse)').matches;
  $$('#touch>div')[1].hidden = humanCount[mode] < 2;
}
function panel(label, title, copy, actions) {
  modal.hidden = false;
  modal.querySelector('small').textContent = label;
  modal.querySelector('h2').textContent = title;
  modal.querySelector('p').textContent = copy;
  $('.buttons').replaceChildren();
  for (const [i, [text, fn]] of actions.entries()) {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = fn;
    if (i === 0) b.className = 'gold';
    $('.buttons').append(b);
  }
}
function pick(newMode = mode) {
  token++;
  closeFilm();
  mode = newMode;
  duel = null;
  paused = false;
  ready.fill(false);
  turn = 0;
  fx = [];
  if (mode === 3) selected.splice(0, 2, ...pair);
  $$('nav button').forEach((b, i) => b.classList.toggle('on', i === mode));
  screen('pick');
  positionUI();
}
function loadMatch() {
  const version = ++token;
  historyLog = [];
  round = 1;
  wins = [0, 0];
  paused = false;
  duel = null;
  screen('loading');
  panel(game.title, game.stage, 'Loading fighters…', [['Back', () => pick()]]);
  const chosen = selected.map((i) => roster[i].id);
  let count = 0;
  for (const key of scripts.keys())
    if (!chosen.includes(key)) {
      scripts.delete(key);
      loaded.delete(key);
    }
  Promise.all(
    selected.map(async (i) => {
      const f = await load(i);
      if (version === token) modal.querySelector('p').textContent = ++count + ' / 2 ready  •  ' + f.name;
      return f;
    }),
  )
    .then((pair) => {
      if (version !== token) return;
      firstRound(pair);
    })
    .catch(() => {
      if (version !== token) return;
      for (const id of chosen) {
        scripts.delete(id);
        loaded.delete(id);
      }
      panel(
        'Loading stopped',
        'Fighter unavailable',
        'Check your connection or extract the complete game folder.',
        [
          ['Retry', loadMatch],
          ['Back', () => pick()],
        ],
      );
    });
}
function firstRound(pair) {
  duel = new Duel(pair, onEvent);
  fx = [];
  shake = freezeGlow = 0;
  bannerTime.fill(0);
  screen('intro');
}
function launch() {
  if (phase !== 'pick') return;
  soundInit();
  sound(1, 0.8);
  if (mode === 3) film('opening', loadMatch);
  else loadMatch();
}
function closeFilm() {
  clipRequest?.abort();
  if (clipURL) URL.revokeObjectURL(clipURL);
  clipURL = null;
  filmCallback = null;
  video.pause();
  video.onended = null;
  video.onerror = null;
  if (video.hasAttribute('src')) {
    video.removeAttribute('src');
    video.load();
  }
  video.replaceChildren();
}
function finishFilm() {
  const cb = filmCallback;
  closeFilm();
  if (cb) cb();
}
async function film(name, cb) {
  closeFilm();
  screen('film');
  filmCallback = cb;
  video.muted = muted;
  video.onended = finishFilm;
  $('#skip').hidden = false;
  $('#skip').textContent = name === 'opening' ? 'Skip opening ›' : 'Continue ›';
  let src = 'story/' + name + '.mp4';
  if (location.protocol !== 'file:') {
    const { signal } = (clipRequest = new AbortController());
    try {
      const response = await fetch(src, { signal });
      if (!response.ok) throw Error('video');
      const data = await response.blob();
      if (signal.aborted) return;
      src = clipURL = URL.createObjectURL(data);
    } catch {
      if (signal.aborted) return;
    }
  }
  video.src = src;
  if (name === 'opening' && game.captions) {
    const track = document.createElement('track');
    track.kind = 'captions';
    track.label = 'English';
    track.srclang = 'en';
    track.src = URL.createObjectURL(new Blob([game.captions], { type: 'text/vtt' }));
    track.onload = () => URL.revokeObjectURL(track.src);
    video.append(track);
  }
  video.onerror = () => {
    $('#skip').textContent = 'Video unavailable · Continue ›';
  };
  video.play().catch(() => {});
}
function decision() {
  const winner = duel.winner;
  screen('choice');
  panel(
    duel.players[winner].def.name + ' wins',
    game.question,
    game.prompt,
    game.routes[winner].map((route) => [route.label, () => ending(winner, route)]),
  );
  modal.className = 'choice';
}
function saveResult(choice) {
  const match = {
    engine: 'browser-fighter/1',
    title: game.title,
    mode: names[mode],
    players: duel.players.map((p) => p.def.id),
    winner: duel.players[duel.winner].def.id,
    score: wins,
    rounds: historyLog,
  };
  if (mode === 3) {
    match.decision = choice.id;
    match.state = choice.state;
    match.ending = choice.clip + '.mp4';
  }
  const a = document.createElement('a');
  a.download = 'game-result.json';
  a.href = URL.createObjectURL(new Blob([JSON.stringify(match, null, 2)], { type: 'application/json' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
function ending(winner, choice) {
  film(choice.clip, () => {
    screen('result');
    panel(game.title, 'End of chapter', duel.players[winner].def.name + ' wins  •  ' + choice.label, [
      ['Change choice', decision],
      ['Rematch', loadMatch],
      ['Save result', () => saveResult(choice)],
      ['Roster', () => pick(firstMode)],
    ]);
  });
}
function result() {
  const w = duel.winner;
  if (w >= 0) wins[w]++;
  historyLog.push({
    round,
    winner: duel.players[w]?.def.id || null,
    life: duel.players.map((p) => p.life),
    ticksRemaining: duel.time,
  });
  if (mode === 3 && w >= 0) {
    decision();
    return;
  }
  if (w < 0 || wins[w] < 2) {
    if (w >= 0) round++;
    firstRound(duel.players.map((p) => p.def));
    return;
  }
  screen('result');
  panel(
    'Match complete  /  ' + wins.join(' – '),
    duel.players[w].def.name + ' wins',
    'Player ' + (w + 1) + ' wins on ' + game.stage + '.',
    [
      ['Rematch', loadMatch],
      ['Choose fighters', () => pick()],
      ['Save result', () => saveResult()],
    ],
  );
}
function pause() {
  if (!['battle', 'intro'].includes(phase)) return;
  paused = !paused;
  clearInput();
  modal.hidden = !paused;
  $('#pause').hidden = paused;
  if (paused)
    panel(game.title, 'Paused', '', [
      ['Resume', pause],
      ['Restart', loadMatch],
      ['Roster', () => pick()],
    ]);
}
function onEvent(kind, p, q, heavy) {
  if (kind === 'over') {
    screen('ko');
    sound(0, 0.48);
    return;
  }
  const note = (s, duration = 48) => {
    banner[p.side] = s;
    bannerTime[p.side] = duration;
  };
  if (kind === 'empty') {
    note(p.boost ? 'POWER ACTIVE' : 'NEED 3 BARS', 32);
    return;
  }
  if (kind === 'move') {
    if (combo(p.action)) note(p.def.move);
    if (p.action === 900) note('REVERSAL', 25);
    if (p.action === 230) sound(1, 1.5, 0.15);
    return;
  }
  if (kind === 'powered') {
    note(p.def.power, 74);
    freezeGlow = 12;
    shake = 5;
    sound(1, 0.52);
    return;
  }
  const guard = kind !== 'hit';
  if (kind === 'counter') note('COUNTER  /  ' + p.def.move, 65);
  shake = guard ? 3 : heavy ? 10 : 4;
  sound(guard ? 1 : 0, guard ? 1.1 : heavy ? 0.78 : 1.05 + Math.random() * 0.3, guard ? 0.36 : 0.55);
  const box = pose(p).box;
  const cy = box ? floor + p.y + (box[1] + box[3]) * 0.5 * p.scale : floor + q.y - 220;
  fx.push({
    x: q.x - p.face * 58,
    y: clamp(cy, floor + q.y - 340, floor + q.y - 40),
    age: 0,
    color: guard ? '#7becff' : heavy ? '#ff7136' : '#ffc153',
    size: heavy ? 116 : 76,
  });
}
function key(code) {
  for (let i = 0; i < 2; i++) {
    const k = inputs[i].indexOf(code);
    if (k < 0) continue;
    if (phase === 'pick') {
      if (mode === 3) {
        if (k === 4) launch();
        return;
      }
      const side = (mode === 1 || mode === 2) && !i ? turn : i;
      if (k < 4) {
        const index = selected[side],
          start = index - (index % columns),
          width = Math.min(columns, roster.length - start);
        if (k < 2 && roster.length > columns) {
          selected[side] = start ? index - columns : Math.min(index + columns, roster.length - 1);
        } else {
          selected[side] = start + ((index - start + (k === 2 || k === 0 ? width - 1 : 1)) % width);
        }
        ready[side] = false;
        turn = side;
        positionUI();
        sound(1, 1.9, 0.15);
      } else if (k === 4) {
        if (ready.every(Boolean)) launch();
        else lock(side);
      }
    } else if (phase === 'battle' && !paused && k >= 4) pressed[i] = k - 4;
  }
}
addEventListener('keydown', (e) => {
  if (guide.open || e.ctrlKey || e.altKey || e.metaKey || phase === 'film') return;
  if (e.code === 'Tab') return;
  if (e.code === 'Enter' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
  if (!inputs.flat().includes(e.code) && !['Escape', 'Enter', 'Space'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  soundInit();
  if (e.code === 'Escape') {
    pause();
    return;
  }
  if (e.code === 'Enter' || e.code === 'Space') {
    if (phase === 'pick') launch();
    else if (!modal.hidden && !['choice', 'loading'].includes(phase)) $('.buttons button')?.click();
    return;
  }
  held.add(e.code);
  key(e.code);
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => {
  clearInput();
  if (!paused && ['battle', 'intro'].includes(phase)) pause();
});
function pollPads() {
  if (!navigator.getGamepads || guide.open) return;
  let connected;
  try {
    connected = Array.from(navigator.getGamepads()).filter(Boolean).slice(0, 2);
  } catch {
    return;
  }
  for (let i = 0; i < 2; i++) {
    const pad = connected[i];
    if (!pad) {
      pads[i] = [];
      continue;
    }
    const state = [12, 13, 14, 15, 0, 2, 3, 1, 5, 4, 9].map((k) => pad.buttons[k]?.pressed);
    state[0] ||= pad.axes[1] < -0.5;
    state[1] ||= pad.axes[1] > 0.5;
    state[2] ||= pad.axes[0] < -0.5;
    state[3] ||= pad.axes[0] > 0.5;
    state.forEach((on, k) => {
      if (!on || pads[i][k]) return;
      soundInit();
      if (k === 10) {
        if (phase === 'pick') launch();
        else if (phase === 'film') finishFilm();
        else pause();
      } else if (!modal.hidden && k === 4) $('.buttons button')?.click();
      else if (!modal.hidden && k === 7) $$('.buttons button')[1]?.click();
      else key(inputs[i][k]);
    });
    pads[i] = state;
  }
}
function controls(i) {
  if (i >= humanCount[mode]) return cpu(duel.players[i], duel.players[1 - i]);
  const active = (k) => held.has(inputs[i][k]) || pads[i][k];
  const button = pressed[i];
  pressed[i] = -1;
  return { dir: (active(3) ? 1 : 0) - (active(2) ? 1 : 0), up: active(0), down: active(1), button };
}
for (const [i, keys] of inputs.entries()) {
  const pad = document.createElement('div');
  pad.className = 'p' + (i + 1);
  for (const k of [2, 0, 4, 5, 6, 3, 1, 7, 8, 9]) {
    const b = document.createElement('button');
    b.textContent = ['↑', '↓', '←', '→', 'Light', 'Mid', 'Hard', 'Dash', 'Skill', 'Power'][k];
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      held.add(keys[k]);
      key(keys[k]);
    };
    b.onlostpointercapture = b.onpointercancel = b.onpointerup = () => held.delete(keys[k]);
    pad.append(b);
  }
  $('#touch').append(pad);
}
$('#guide').onclick = () => {
  guidePaused = !paused && ['intro', 'battle'].includes(phase);
  if (guidePaused) pause();
  if (phase === 'film') video.pause();
  guide.showModal();
};
$('#close').onclick = () => guide.close();
guide.onclose = () => {
  if (guidePaused && paused) pause();
  clearInput();
};
$('#audio').onclick = () => {
  muted = !muted;
  video.muted = muted;
  soundInit();
  $('#waves').setAttribute('d', muted ? 'M15 9l6 6m0-6l-6 6' : 'M15 8q4 4 0 8m3-11q7 7 0 14');
};
$('#expand').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
if (!document.fullscreenEnabled) $('#expand').hidden = true;
$('#skip').onclick = finishFilm;
$('#start').onclick = launch;
$('#pause').onclick = pause;
$$('nav button').forEach((b, i) => (b.onclick = () => pick(i)));
document.addEventListener('pointerdown', soundInit);
function label(text, x, y, size, color = 'white', align = 'center', font = 'display') {
  g.save();
  g.textAlign = align;
  g.font = size + 'px ' + font;
  g.fillStyle = color;
  g.shadowColor = '#09081f';
  g.shadowOffsetY = 3;
  g.shadowBlur = 4;
  g.fillText(text, x, y);
  g.restore();
}
function box(x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function shadow(x, y, w, h) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  fade.addColorStop(0, '#040316df');
  fade.addColorStop(1, '#04031600');
  box(-1, -1, 2, 2, fade);
  g.restore();
}
function drawSprite(f, x, y, scale, direction, alpha = 1, effect = '') {
  if (!f || !f[2].naturalWidth) return;
  g.save();
  g.translate(x, y);
  g.scale(scale * direction, scale);
  g.globalAlpha = alpha;
  if (effect === 'glow') g.globalCompositeOperation = 'lighter';
  if (effect === 'mirror') g.scale(1, -0.34);
  g.drawImage(f[2], -f[0], -f[1]);
  g.restore();
}
function world(menu) {
  if (back.naturalWidth) g.drawImage(back, 0, 0, 1280, 720);
  else box(0, 0, 1280, 720, '#191633');
  const shade = g.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, '#06081be8');
  shade.addColorStop(0.35, menu ? '#17123165' : '#05072108');
  shade.addColorStop(0.68, '#0d10351a');
  shade.addColorStop(1, menu ? '#040719ff' : '#08071e86');
  box(0, 0, 1280, 720, shade);
  for (let i = 0; i < 54; i++) {
    const x = (i * 133.91 + Math.sin(elapsed * 0.013 + i) * 36) % 1280,
      y = 678 - ((i * 41 + elapsed * (0.22 + (i % 5) * 0.1)) % 640);
    box(x, y, 1 + (i % 3), 1 + (i % 3), i % 2 ? '#ffe3ac8c' : '#ffe5fd75');
  }
}
function drawPick() {
  world(true);
  if (mode === 3) {
    label('VS', 640, 414, 144, '#ffcb71');
  } else {
    const shade = g.createLinearGradient(0, 0, 1280, 0);
    ['#35b0ff36', '#0e123225', '#080925b0', '#080925b0', '#0e123225', '#ff774635'].forEach((col, i) =>
      shade.addColorStop([0, 0.18, 0.34, 0.66, 0.82, 1][i], col),
    );
    box(0, 0, 1280, 720, shade);
  }
  for (const [i, idx] of selected.entries()) {
    const f = roster[idx],
      right = i === 1,
      face = right ? -1 : 1,
      y = 571;
    let x = right ? 1063 : 217;
    if (matchMedia('(max-width:700px) and (orientation:portrait)').matches) x = right ? 960 : 320;
    const s = f.idles[Math.floor(elapsed / 18) % f.idles.length];
    const scale = f.scale * 1.22;
    shadow(x, y, 225, 43);
    drawSprite(s, x, y, scale, face, 0.27, 'mirror');
    drawSprite(s, x, y, scale, face);
  }
  const dim = g.createLinearGradient(0, 426, 0, 700);
  dim.addColorStop(0, '#07081800');
  dim.addColorStop(0.72, '#070818ed');
  dim.addColorStop(1, '#070818ff');
  box(0, 426, 1280, 294, dim);
}
function drawPlayer(p) {
  const act = phase === 'ko' ? (duel.winner === p.side ? 180 : duel.winner < 0 ? 0 : 5050) : p.action;
  const frames = p.a[act].frames;
  const f = phase === 'ko' ? frames[Math.min(clock, frames.length - 1)] : pose(p);
  const sprite = p.def.pixels[f.key],
    id = p.def.id;
  const x = p.x,
    y = floor + (phase === 'ko' ? 0 : p.y);
  const mirror = duel.players[0].def.id === duel.players[1].def.id && p.side;
  g.save();
  if (mirror) g.filter = 'hue-rotate(145deg)';
  shadow(x, floor + 4, 200 + p.y * 0.35, 24);
  if (phase !== 'ko' && [230, 3100].includes(act) && p.t < 46) {
    for (let i = 3; i > 0; i--) {
      const cel = frames[Math.max(0, p.t - i * 3)];
      drawSprite(p.def.pixels[cel.key], x - p.face * i * 23, y, p.scale, p.face, 0.25 / i, 'glow');
    }
  }
  if (p.boost && phase !== 'ko') {
    const halo = g.createRadialGradient(x, y - 159, 2, x, y - 159, 237);
    halo.addColorStop(0, p.def.color + '95');
    halo.addColorStop(1, p.def.color + '00');
    box(x - 237, y - 396, 474, 474, halo);
    for (let j = 0; j < 24; j++) {
      const rise = (elapsed * 3 + j * 71) % 365;
      box(x + Math.sin(j * 13) * 142, y - rise, 2 + (j % 4), 7 + (j % 11), p.def.color);
    }
  }
  drawSprite(sprite, x, y, p.scale, p.face, 0.14, 'mirror');
  drawSprite(sprite, x, y, p.scale, p.face);
  if ((p.flash > 2 || p.boost) && phase !== 'ko')
    drawSprite(sprite, x, y, p.scale, p.face, p.flash > 2 ? 0.69 : 0.15, 'glow');
  if (act === 3000 && p.t >= 18 && p.t < 42)
    drawSprite(p.def.pixels[p.a[3010].frames[p.t - 18].key], x, y - 195, 0.87, p.face, 0.9, 'glow');
  g.restore();
}
function drawHud() {
  const touchBar = !$('#touch').hidden && matchMedia('(orientation:landscape)').matches;
  for (const [i, p] of duel.players.entries()) {
    const right = i === 1,
      k = right ? -1 : 1,
      align = right ? 'right' : 'left',
      color = colors[i];
    const sx = right ? 1250 : 30;
    g.save();
    g.translate(sx, 0);
    g.scale(k, 1);
    box(0, 23, 74, 74, color);
    box(3, 26, 68, 68, '#15172e');
    g.drawImage(p.def.face, 3, 26, 68, 68);
    box(77, 51, 461, 32, '#0a0e21');
    box(81, 55, p.trail * 0.453, 24, '#fa5048');
    const life = g.createLinearGradient(81, 0, 534, 0);
    life.addColorStop(0, p.life < 250 ? '#fb5248' : color);
    life.addColorStop(1, '#ffedbb');
    box(81, 55, p.life * 0.453, 24, life);
    box(81, 55, p.life * 0.453, 4, '#ffffff85');
    for (let j = 0; j < 2; j++) box(509 + j * 15, 89, 11, 9, j < wins[i] ? '#ffcf65' : '#111528');
    if (touchBar) g.translate(0, -568);
    for (let j = 0; j < 3; j++) {
      const meter = p.boost ? (3000 * p.boost) / 360 : p.power;
      box(103 * j, 676, 102, 20, '#080a1c');
      box(
        103 * j + 3,
        679,
        96 * clamp(meter / 1000 - j, 0, 1),
        14,
        p.boost || meter === 3000 ? '#ffce56' : color,
      );
    }
    g.restore();
    label(p.def.name.toUpperCase(), sx + k * 84, 44, 27, 'white', align);
    label(
      i >= humanCount[mode] ? 'CPU' : 'P' + (i + 1),
      sx + k * 534,
      42,
      23,
      color,
      right ? 'left' : 'right',
      'cond',
    );
    const skill = p.boost ? p.def.power : p.power === 3000 ? 'POWER READY' : p.def.move;
    label(
      skill.toUpperCase(),
      sx,
      touchBar ? 150 : 667,
      23,
      p.boost || p.power === 3000 ? '#ffda76' : 'white',
      align,
      'cond',
    );
    if (p.hits >= 2) label(p.hits + ' HITS', sx, touchBar ? 204 : 179, 47, '#ffdb79', align);
    if (bannerTime[i]) label(banner[i].toUpperCase(), sx, touchBar ? 234 : 212, 26, color, align, 'cond');
  }
  label(String(Math.ceil(duel.time / 60)).padStart(2, '0'), 640, 74, 57, '#ffdf97');
  label('ROUND ' + round, 640, 99, 18, 'white', 'center', 'cond');
}
function paint() {
  if (phase === 'film' || phase === 'choice') return;
  if (!duel) {
    drawPick();
    return;
  }
  g.save();
  if (shake && !paused) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  world(false);
  if (duel.players.some((p) => p.action === 3000)) box(0, 0, 1280, 720, '#0c092676');
  const [a, b] = duel.players;
  for (const p of a.landed || a.a[a.action].hits.length ? [b, a] : [a, b]) drawPlayer(p);
  for (const e of fx) {
    const t = e.age / 15;
    g.save();
    g.translate(e.x, e.y);
    g.globalAlpha = 1 - t;
    g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 16; j++) {
      g.rotate(2.4);
      g.fillStyle = j % 3 ? e.color : '#fffde8';
      g.beginPath();
      g.moveTo(t * 72, -(1 - t) * 9);
      g.lineTo(e.size * (0.76 + 0.39 * Math.sin(j) + t * 0.7), 0);
      g.lineTo(t * 72, (1 - t) * 9);
      g.fill();
    }
    g.restore();
  }
  if (freezeGlow > 0) box(0, 0, 1280, 720, 'rgba(255,232,175,' + freezeGlow / 43 + ')');
  g.restore();
  drawHud();
  if (phase === 'intro' || phase === 'ko') {
    const intro = phase === 'intro';
    const text = intro
      ? clock < 50
        ? 'ROUND ' + round
        : 'FIGHT!'
      : duel.winner === -1
        ? 'DRAW'
        : duel.time === 0
          ? 'TIME UP'
          : 'K.O.';
    const size = intro && clock < 50 ? 82 : 125;
    label(text, 640, 364, size, '#ffcf74');
    if (!intro && duel.winner !== -1)
      label(duel.players[duel.winner].def.name.toUpperCase() + ' WINS', 640, 417, 35);
  }
}
function step() {
  clock++;
  elapsed++;
  if (shake > 0) shake--;
  if (freezeGlow) freezeGlow--;
  fx = fx.filter((f) => ++f.age < 15);
  bannerTime = bannerTime.map((n) => Math.max(0, n - 1));
  if (phase === 'intro') {
    if (clock === 50) sound(1, 0.83);
    if (clock >= 83) screen('battle');
  } else if (phase === 'battle') duel.tick([controls(0), controls(1)]);
  else if (phase === 'ko' && clock >= 135) result();
}
function loop(now) {
  pollPads();
  carry += Math.min(100, now - previous);
  previous = now;
  if (paused || guide.open) carry = 0;
  while (carry >= 1000 / 60) {
    carry -= 1000 / 60;
    step();
  }
  paint();
  requestAnimationFrame(loop);
}
setup();
// Only accept known modes and fighters from links on the homepage.
const params = new URLSearchParams(location.search);
const requestedFighter = roster.findIndex((f) => f.id === params.get('fighter'));
const requestedMode = modeIds.indexOf(params.get('mode'));
if (requestedFighter >= 0) {
  selected[0] = requestedFighter;
  if (selected[1] === requestedFighter) selected[1] = pair[0];
  pick(modeIds.indexOf('cpu'));
  lock(0);
} else {
  pick(game.modes.includes(modeIds[requestedMode]) ? requestedMode : firstMode);
  if (modeIds[mode] === 'watch') launch();
}
requestAnimationFrame(loop);
