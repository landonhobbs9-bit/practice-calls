// The page: pick a buyer, copy the prompt, turn on voice in your own AI, and the buyer's face here speaks with that
// voice (face.js). Nothing leaves this page except what the person pastes themselves. What they sell, how tough and which AI are remembered in this browser only.
(function () {
  'use strict';

  var CALL_SECONDS = 5 * 60;
  var OWN = 'Your own buyer';
  var $ = function (id) { return document.getElementById(id); };

  // How each AI starts voice, from its own help page (checked 2026-12-29).
  // `start` is for a call with the face on this page, `alone` for a phone or a browser that can't share a tab's sound.
  var PASTE = 'Paste the prompt and send it. Wait for "Ready".';
  var AIS = {
    chatgpt: {
      name: 'ChatGPT', url: 'https://chatgpt.com/',
      start: [PASTE, 'In that same chat, press the round button with sound bars, next to the microphone.'],
      share: 'Come back to this page and press "Bring in the buyer". Pick the ChatGPT tab and keep its sound turned on. If Chrome jumps to that tab, come back here.',
    },
    claude: {
      name: 'Claude', url: 'https://claude.ai/new',
      start: [PASTE, 'In that same chat, press the sound wave button at the bottom right. No button? Switch to a different Claude model, because Fable doesn\'t do voice.'],
      share: 'Come back to this page and press "Bring in the buyer". Pick the Claude tab and keep its sound turned on. If Chrome jumps to that tab, come back here.',
    },
    gemini: {
      name: 'Gemini', url: '',
      start: ['Google\'s website has no voice, but Chrome does. Click Ask Gemini at the top of Chrome, paste the prompt and send it. Wait for "Ready".', 'In that same box, click Go Live.'],
      share: 'Press "Bring in the buyer". Pick your entire screen and turn on its sound.',
      alone: ['Open the Gemini app on your phone, paste the prompt and send it. Wait for "Ready".', 'In that same chat, tap Live.'],
    },
    other: {
      name: 'your AI', url: '',
      start: ['Open your AI, paste the prompt into a new chat and send it. Wait for "Ready".', 'Turn on voice in that same chat.'],
      share: 'Come back to this page and press "Bring in the buyer". Pick the tab your AI is in, or your entire screen if it\'s an app, with the sound turned on.',
    },
  };
  var HELLO = 'Say hello. You speak first.';
  var SCORE = 'When you\'re done, turn voice off and type "score my call" in the same chat.';

  // The face needs a computer and a browser that can share a tab with its sound (Chrome or Edge), and the page has to be
  // served, not opened as a file.
  var CAN_FACE = location.protocol !== 'file:' && 'CaptureController' in window && !!navigator.mediaDevices &&
    'getDisplayMedia' in navigator.mediaDevices && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  var NO_FACE = location.protocol === 'file:'
    ? 'This is a still picture. For the live buyer, open "Start Practice Calls" in this folder.'
    : 'This is a still picture. For the live buyer, open this page in Chrome or Edge on a computer.';

  var state = { own: false, call: CALLS[0], person: CALLS[0].people[0] };

  function saved(key, value) {
    try {
      if (value === undefined) return localStorage.getItem('practice-calls.' + key);
      localStorage.setItem('practice-calls.' + key, value);
    } catch (e) { /* private window: nothing is remembered */ }
    return null;
  }
  function picked(name) { return document.querySelector('input[name="' + name + '"]:checked').value; }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function isOwn() { return state.own; }

  function drawKinds() {
    var names = CALLS.map(function (c) { return c.kind; });
    $('kind').replaceChildren.apply($('kind'), names.concat(OWN).map(function (n) { return el('option', n); }));
    $('kind').onchange = function () { openKind(this.selectedIndex); };
  }

  // The last choice in the list is a buyer the person describes.
  function openKind(i) {
    state.own = i === CALLS.length;
    state.call = CALLS[state.own ? $('own-guide').selectedIndex : i];
    state.person = state.own ? null : state.call.people[0];
    drawBuyers();
    drawCall();
    if (state.own) $('own-text').focus();
  }

  function drawBuyers() {
    $('own').hidden = !isOwn();
    $('buyers').hidden = isOwn();
    if (isOwn()) return;
    var rows = state.call.people.map(function (person) {
      var row = el('button', '', 'buyer');
      row.type = 'button';
      row.setAttribute('aria-pressed', String(person === state.person));
      row.append(el('b', person.title), el('span', person.teaser));
      row.onclick = function () {
        state.person = person;
        rows.forEach(function (other) { other.setAttribute('aria-pressed', String(other === row)); });
        drawCall();
        if (matchMedia('(max-width: 1000px)').matches) {
          $('call').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          $('call-title').focus({ preventScroll: true });
        }
      };
      return row;
    });
    $('buyers').replaceChildren.apply($('buyers'), [el('h3', state.call.heading)].concat(rows));
  }

  function drawCall() {
    var own = isOwn();
    $('call-type').textContent = state.call.kind;
    $('call-title').textContent = own ? 'The buyer you describe' : state.person.title;
    $('call-line').textContent = own ? 'Your AI fills in the rest and keeps three things from you.' : state.person.teaser;
    $('call-score').textContent = 'Scored on: ' + state.call.goals.map(function (g) { return g.name.toLowerCase(); }).join(', ') + '.';
    showSetup();
    refresh();
  }

  function currentPrompt() {
    return buildPrompt({
      call: state.call, person: state.person, own: isOwn() ? $('own-text').value : '',
      sells: $('product').value, level: picked('level'),
    });
  }

  function refresh() {
    var ai = AIS[picked('ai')];
    $('go').textContent = ai.url ? 'Copy the prompt and open ' + ai.name : 'Copy the prompt';
    $('problem').textContent = '';
    $('see').hidden = isOwn() && !$('own-text').value.trim();
    $('prompt').value = $('see').hidden ? '' : currentPrompt();
  }

  // The old copy command runs inside the click, so it still works when the page is a file on disk and when the next
  // line opens another tab. Returns whether the browser said it copied.
  function copy(text) {
    var t = el('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(t);
    t.select();
    t.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  function copyPrompt() {
    if (isOwn() && !$('own-text').value.trim()) {
      $('problem').textContent = 'Describe the buyer first. One sentence is enough.';
      $('own-text').focus();
      return false;
    }
    if (copy(currentPrompt())) return true;
    refresh();
    showSetup();
    $('see').open = true;
    $('prompt').focus();
    $('prompt').select();
    $('problem').textContent = 'Your browser blocked the copy. The prompt is selected below, so copy it from there.';
    return false;
  }

  function go() {
    if (!copyPrompt()) return;
    var ai = AIS[picked('ai')];
    var opened = !ai.url || !!openTab(ai.url);
    $('copied').textContent = opened ? 'Prompt copied.' : 'Prompt copied. Your browser blocked the new tab, so open ' + ai.name + ' yourself.';
    var steps = CAN_FACE ? ai.start.concat(ai.share, HELLO, SCORE) : (ai.alone || ai.start).concat(HELLO, SCORE);
    $('step-list').replaceChildren.apply($('step-list'), steps.map(function (s) { return el('li', s); }));
    $('stuck').textContent = 'If they start acting like an assistant, turn voice off, type "stay in character as the customer", and turn it on again.';
    $('setup').hidden = true;
    $('steps').hidden = false;
    stopClock();
    openStage();
  }
  function openTab(url) {
    var w = window.open(url, '_blank');
    if (w) w.opener = null;
    return w;
  }

  // The buyer on screen
  var face = null;      // the face once loaded
  var loading = null;   // its load under way
  var onCall = false;
  var listening = null;

  function veil(title, text, button) {
    $('veil').hidden = false;
    $('veil-title').textContent = title;
    $('veil-text').textContent = text;
    $('bring').hidden = !button;
    $('bring').textContent = button || '';
  }
  function ready() {
    veil('Your buyer is ready', 'Turn on voice in ' + AIS[picked('ai')].name + ' first, then bring them in.', 'Bring in the buyer');
  }
  // The buyer is on screen from the start. Copying the prompt swaps the list for the call.
  function loadFace() {
    loading = import('./face.js').then(function (m) { return m.createFace($('face')); }).then(function (f) {
      face = f;
      $('still').hidden = true;
      if (inCall()) ready();
    }).catch(function (e) {
      console.error(e);
      loading = null;
      if (inCall()) noFace();
    });
  }
  function inCall() { return document.body.classList.contains('calling'); }
  function noFace() { veil('The buyer can\'t move on this computer', 'You can still do the call by voice with the steps on this page.', ''); }
  function openStage() {
    document.body.classList.add('calling');
    scrollTo(0, 0);
    if (!CAN_FACE) return;
    if (face) ready();
    else if (loading) veil('Getting the buyer ready', '', '');
    else noFace();
  }
  function closeStage() {
    hangUp();
    $('veil').hidden = true;
    document.body.classList.remove('calling');
  }
  function bring() {
    $('bring').disabled = true;
    face.connect(function () { endCall('The sound stopped'); }).then(function () {
      onCall = true;
      $('veil').hidden = true;
      startClock();
      listen();
    }).catch(function (e) {
      if (e.name === 'NoSound') veil('No sound came through', 'Try again, and turn on the sound switch in the window where you pick the tab.', 'Bring in the buyer');
      else if (e.name === 'NotAllowedError') ready();
      else { console.error(e); veil('That didn\'t work', 'Your browser said: ' + e.message, 'Try again'); }
    }).then(function () { $('bring').disabled = false; });
  }
  // If nothing is heard for a while, the wrong tab was probably picked.
  function listen() {
    var since = Date.now();
    clearInterval(listening);
    listening = setInterval(function () {
      if (face.level() > 0.01) since = Date.now();
      var quiet = Date.now() - since > 25000;
      $('hush').hidden = !quiet;
      $('hush').textContent = quiet ? 'No sound from the buyer for a while. If you can hear them but the face is still, end the call and pick the right tab.' : '';
    }, 200);
  }
  function hangUp() {
    onCall = false;
    clearInterval(listening);
    $('hush').hidden = true;
    if (face) face.hangUp();
  }
  function endCall(title) {
    hangUp();
    stopClock();
    veil(title, 'Go to ' + AIS[picked('ai')].name + ', turn voice off and type "score my call".', 'Bring them back');
  }

  var ticking = null;
  function stopClock() {
    clearInterval(ticking);
    ticking = null;
    $('clock').className = 'clock';
    $('time').textContent = '5:00';
    $('clock-btn').textContent = 'Start the clock';
    $('clock-btn').hidden = CAN_FACE;
  }
  function startClock() {
    var end = Date.now() + CALL_SECONDS * 1000;
    $('clock').className = 'clock on';
    $('clock-btn').textContent = onCall ? 'End call' : 'Reset';
    $('clock-btn').hidden = false;
    var tick = function () {
      var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      $('time').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (left > 0) return;
      clearInterval(ticking);
      $('clock').className = 'clock on up';
      $('time').textContent = 'Time to wrap up';
    };
    tick();
    ticking = setInterval(tick, 250);
  }

  function showSetup() {
    if (inCall()) closeStage();
    $('setup').hidden = false;
    $('steps').hidden = true;
    stopClock();
  }

  $('own-guide').replaceChildren.apply($('own-guide'), CALLS.map(function (c) { return el('option', c.kind); }));
  $('own-guide').onchange = function () { state.call = CALLS[this.selectedIndex]; drawCall(); };
  $('own').onsubmit = function (e) { e.preventDefault(); };
  $('own-text').oninput = function () { if ($('setup').hidden) showSetup(); refresh(); };
  $('product').value = saved('product') || '';
  $('product').oninput = function () { saved('product', this.value); refresh(); };
  ['level', 'ai'].forEach(function (name) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (r) {
      if (r.value === saved(name)) r.checked = true;
      r.onchange = function () { saved(name, r.value); refresh(); };
    });
  });
  $('go').onclick = go;
  $('again').onclick = function () { if (copyPrompt()) $('copied').textContent = 'Prompt copied again.'; };
  $('back').onclick = function () { showSetup(); $('go').focus(); };
  $('clock-btn').onclick = function () { if (onCall) endCall('Call over'); else if (ticking) stopClock(); else startClock(); };
  $('bring').onclick = bring;

  drawKinds();
  drawBuyers();
  drawCall();
  if (CAN_FACE) loadFace();
  else {
    $('no-face').hidden = false;
    $('no-face').textContent = NO_FACE;
  }
})();
