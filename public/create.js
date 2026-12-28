(() => {
  const tabs = document.querySelectorAll('.switch button');
  const status = $('.copy-status');
  function project(id) {
    status.textContent = '';
    for (const tab of tabs) {
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      panel.hidden = panel.id !== id;
      tab.setAttribute('aria-pressed', String(!panel.hidden));
    }
  }
  for (const tab of tabs) tab.onclick = () => project(tab.getAttribute('aria-controls'));
  $('[data-design]').onclick = () => project('story');
  $('.make').onclick = () => project('story');
  const prompts = {
    art: () => `Draw one original adult fighter for a side-view 2D fighting game. ${$('#concept').value.trim()}

Show a full-body ready guard facing screen right in a three-quarter side view. Use a level camera. Stagger the feet on the same ground line, bend the knees and keep the weight centered. Put the lead hand forward at chest height with a bent elbow and the rear hand near the jaw. Keep the face visible. Show both hands, elbows, knees and feet clearly. Keep fabric clear of joints.

Use bold ink contours, hard cel shading and a strong silhouette at small game size. Leave space around the whole body and extra room in front of the lead hand. Return one transparent PNG. If transparency is unavailable, use a flat contrasting background. Omit scenery, floor, cast shadows, effects, text, checkerboards, alternate poses and other characters.`,
    story:
      () => `Write an original short fighting game for Story Director. Return exactly one JSON object without Markdown or commentary.
Premise: ${$('#idea').value.trim()}
Use exactly ${$('#cast-size').value} original adult fighters and two player slots. Give each fighter a unique name and a unique signature move. The first two fighters are the opening rivals, p1 and p2.
Show the conflict through three short visible scenes. Repeat a gesture that means something different after the duel. Keep the winner open. Ask one question after the fight. Give two possible actions, each with distinct visible consequences for either winner. Use two different single lowercase English verbs as choice labels. Write four different endings.
Use this structure. Fill every string and repeat the roster object for every fighter.
{"title":"...","hook":"...","scenes":["...","...","..."],"question":"...","roster":[{"name":"...","role":"...","style":"...","special":"...","look":"...","beat":"..."}],"choices":[{"label":"...","p1":"...","p2":"..."},{"label":"...","p1":"...","p2":"..."}]}`,
    rig: () => `Help me rig my original fighter in Character Engine. Read https://github.com/open-fighter-labs/character-engine/blob/main/SKILL.md and its PNG starter guide. My design is ${$('#concept').value.trim()}

Check my guard image and tell me which pieces to separate. Wait for actual transparent layers and the offsets for character.json before rigging. Use a new local output folder. Show the guard first and wait for my review. Next, render one punch with startup, contact and recovery. Check hand attachment, planted feet and draw order. Explain what remains for MUGEN export and IKEMEN GO testing. Keep my originals intact.`,
    game: () => `Help me turn my local story.json draft into a fighting game using https://github.com/open-fighter-labs/story-director and https://github.com/open-fighter-labs/character-engine. Read the SKILL.md files and the examples/the-open-door guides in both repositories. Use a new private work folder. Preserve my original files.

First validate the draft, run a text duel and let me review the cast and four endings. Then plan each fighter's art, guard, moves and export, one at a time. Keep the IDs in the browser pack aligned with story.json. List the required stage, audio, fighter and episode files and flag anything missing. After I approve the cast and assets, build local versus, test both player slots and show me the game. Add story mode when we have the clips. Keep it local for review.`,
  };
  const view = $('#prompt-view');
  const text = view.querySelector('textarea');
  const notice = view.querySelector('[role=status]');
  function readPrompt(kind) {
    const input = $(kind === 'art' || kind === 'rig' ? '#concept' : '#idea');
    if (kind !== 'game' && !input.value.trim()) {
      input.focus();
      input.setCustomValidity('Add your idea to the prompt first.');
      input.reportValidity();
      input.oninput = () => input.setCustomValidity('');
      return '';
    }
    return prompts[kind]();
  }
  function reveal(value) {
    text.value = value;
    notice.textContent = '';
    view.showModal();
    text.focus();
    text.select();
  }
  view.querySelector('.close').onclick = () => view.close();
  async function copy(value) {
    if (!value) return;
    const target = view.open ? notice : status;
    try {
      await navigator.clipboard.writeText(value);
      target.textContent = 'Prompt copied';
    } catch {
      if (!view.open) reveal(value);
      text.focus();
      text.select();
      notice.textContent = 'Select the text and copy it manually.';
    }
  }
  $('#copy-visible').onclick = () => copy(text.value);
  for (const button of document.querySelectorAll('[data-view]'))
    button.onclick = () => {
      const value = readPrompt(button.dataset.view);
      if (value) reveal(value);
    };
  for (const button of document.querySelectorAll('[data-copy]'))
    button.onclick = () => {
      button.closest('.tools').after(status);
      copy(readPrompt(button.dataset.copy));
    };
  for (const input of document.querySelectorAll('.builder textarea, .builder select'))
    input.addEventListener('input', () => (status.textContent = ''));

  const photo = $('#guard'),
    file = $('#upload'),
    reset = $('#reset-art');
  const original = $('#art-state').textContent;
  let imageUrl;
  $('#pick-art').onclick = () => file.click();
  reset.onclick = () => {
    photo.src = 'media/arin.webp';
    photo.alt = 'Arin in a ready stance';
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
    file.value = '';
    reset.hidden = true;
    $('#art-state').textContent = original;
  };
  file.onchange = async () => {
    const png = file.files[0];
    if (!png) return;
    file.value = '';
    const url = URL.createObjectURL(png);
    try {
      if (
        png.size > 12 * 1024 * 1024 ||
        new DataView(await png.slice(0, 8).arrayBuffer()).getBigUint64(0) !== 0x89504e470d0a1a0an
      )
        throw Error();
      const test = new Image();
      test.src = url;
      await test.decode();
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = url;
      photo.src = url;
      photo.alt = 'Your guard drawing';
      reset.hidden = false;
      $('#art-state').textContent =
        'Your PNG faces Tavi on the right. Check the silhouette and the space around each joint. This is a still preview.';
    } catch {
      URL.revokeObjectURL(url);
      $('#art-state').textContent = 'Choose a valid PNG up to 12 MB.';
    }
  };
  $('#watch-route').onclick = () => {
    const win = $('#winner'),
      choice = $('#choice');
    const route = 1 + Number(win.value) * 2 + Number(choice.value);
    $('#ending-title').textContent =
      win.selectedOptions[0].text + ' wins · ' + choice.selectedOptions[0].text;
    showVideo($('#outcome'), 'play/story/ending-' + route + '.mp4');
  };
  $('#change-ending').onclick = () => $('#outcome').close();

  // Same two-slot draft format and kit order as Story Director's draft compiler.
  const kits = ['rush', 'reversal', 'break', 'mend', 'drain', 'echo'];
  const trades = {
    rush: 'Deals five damage unless blocked.',
    reversal: 'Punishes throws and specials for six. A block stops it.',
    break: 'Deals six through a block or three otherwise.',
    mend: 'Restores three life and deals one damage unless blocked. Blocking only stops the hit.',
    drain: 'Deals three damage and drains two meter unless blocked.',
    echo: 'Deals six against a strike or focus, two otherwise. A block stops it.',
  };
  function compile(reply, count = Number($('#cast-size').value), premise = $('#idea').value) {
    const clean = (s, field) => {
      if (typeof s !== 'string' || !s.trim() || s.trim() === '...') throw Error('Fill in ' + field + '.');
      return s.trim();
    };
    const list = (key, n) => {
      const items = reply?.[key];
      if (!Array.isArray(items) || items.length !== n)
        throw Error('Expected ' + n + ' entries in ' + key + '.');
      return items;
    };
    const distinct = (items, what) => {
      if (new Set(items.map((x) => x.toLowerCase())).size !== items.length)
        throw Error('Use different ' + what + '.');
    };

    const roster = list('roster', count).map((fighter, i) => {
      const f = { id: 'fighter' + (i + 1), kit: kits[i], trade: trades[kits[i]] };
      for (const key of ['name', 'style', 'look', 'special', 'role', 'beat'])
        f[key] = clean(fighter?.[key], key + ' for fighter ' + (i + 1));
      return f;
    });
    for (const key of ['name', 'special'])
      distinct(
        roster.map((f) => f[key]),
        key === 'name' ? 'fighter names' : 'signature moves',
      );
    const outcomes = { p1: {}, p2: {} };
    const endings = [];
    for (const choice of list('choices', 2)) {
      const action = clean(choice?.label, 'choice label');
      if (!/^[a-z][a-z0-9_-]{0,31}$/.test(action) || Object.hasOwn(outcomes.p1, action))
        throw Error('Use two distinct lowercase action labels, such as reveal and hide.');
      for (const side of ['p1', 'p2']) {
        const scene = clean(choice[side], side + ' ending for ' + action);
        endings.push(scene);
        outcomes[side][action] = { ending: scene, state: { scene, decision: action, winner: side } };
      }
    }
    distinct(endings, 'endings for all four outcomes');
    return {
      title: clean(reply.title, 'title'),
      prompt: clean(premise, 'story premise'),
      hook: clean(reply.hook, 'hook'),
      question: clean(reply.question, 'question'),
      scenes: list('scenes', 3).map((s) => clean(s, 'each scene')),
      roster,
      review: 'draft',
      players: 2,
      fighters: count,
      opening: roster.slice(0, 2).map((f) => f.id),
      outcomes,
    };
  }
  function add(parent, tag, content) {
    const el = document.createElement(tag);
    el.textContent = content;
    parent.append(el);
    return el;
  }
  const draft = $('#draft'),
    message = $('#message');
  function clearDraft() {
    draft.hidden = true;
    message.textContent = '';
    $('#save').onclick = null;
  }
  for (const input of [$('#reply'), $('#cast-size'), $('#idea')]) input.addEventListener('input', clearDraft);
  function display(data) {
    $('#draft-title').textContent = data.title;
    $('#hook').textContent = data.hook;
    $('#scenes').replaceChildren();
    for (const scene of data.scenes) add($('#scenes'), 'li', scene);
    $('#draft-roster').replaceChildren();
    for (const f of data.roster) {
      const button = add($('#draft-roster'), 'button', f.name + ' ↗');
      button.onclick = () => {
        project('character');
        $('#concept').value =
          f.name +
          ', ' +
          f.role +
          '. ' +
          f.look +
          ' Fighting style: ' +
          f.style +
          '. Signature move: ' +
          f.special +
          '.';
        $('#create').scrollIntoView();
        $('#concept').focus({ preventScroll: true });
      };
    }
    $('#decision').textContent = data.question;
    const results = $('#results');
    results.replaceChildren();
    for (const [i, side] of ['p1', 'p2'].entries()) {
      const group = add(results, 'div', '');
      add(group, 'strong', data.roster[i].name + ' wins');
      for (const [action, result] of Object.entries(data.outcomes[side])) {
        add(group, 'b', action);
        add(group, 'p', result.ending);
      }
    }
    $('#save').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = 'story.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 15000);
    };
    draft.hidden = false;
  }
  $('#read-story').onclick = () => {
    clearDraft();
    try {
      const content = $('#reply')
        .value.trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      display(compile(JSON.parse(content)));
      message.textContent = 'Draft ready. Review both winners before building the fighters.';
    } catch (error) {
      message.textContent =
        error instanceof SyntaxError
          ? 'Paste the complete JSON object, or try the sample reply.'
          : error.message;
    }
  };
  $('#sample').onclick = () => {
    clearDraft();
    display(compile(example.reply, example.reply.roster.length, example.premise));
    message.textContent = 'Sample draft from The Open Door. Your own inputs are unchanged.';
  };
})();
