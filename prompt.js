// Turns a buyer into the text a person pastes into their own AI. No network, no keys.
//
// It has to stay under MAX_CHARS: chat apps can turn a very long paste into an attached file, and voice may skip it.
// The tests check every buyer at every level.

var MAX_CHARS = 3900;

var LEVELS = {
  easy: 'Relaxed. If the rep gets anywhere near a secret, let it slip.',
  normal: 'Fair. A secret comes out when the rep asks about that subject and lets you talk. Small talk and yes/no checks get you nowhere near it.',
  hard: 'Stubborn. The first time a secret\'s subject comes up, dodge it or change the subject. Let it out if the rep notices and gently comes back to it. Sigh, get interrupted, and wonder aloud whether this is worth your time.',
};

function tidy(text, limit) {
  return String(text || '').trim().split(/\s+/).join(' ').substring(0, limit);
}

/**
 * call:   one entry of CALLS (buyers.js)
 * person: one of its people, or null when `own` is used
 * own:    the user's own description of a buyer
 * sells:  what the user sells (optional)
 * level:  'easy' | 'normal' | 'hard'
 */
function buildPrompt(o) {
  var own = tidy(o.own, 380);
  var sells = tidy(o.sells, 120).replace(/[.\s]+$/, '');
  if (!o.person && !own) throw new Error('Pick a buyer or describe one.');

  var character = o.person
    ? 'You are ' + o.person.persona + '.\n\nYour secrets:\n' + o.person.secrets.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n')
    : 'The user wrote this about you: "' + own + '"\nInvent the rest of this person silently, plus three secrets: facts a seller would love to know and you would rather not mention. ' +
      'If a real company is named, make up nothing about its news or its staff.';

  return [
    '# Phone roleplay',
    'We are going to improvise a sales conversation in voice mode. The user is the rep: ' + o.call.rep + '. You are the customer.',
    'For now, answer with exactly this: "Ready. Switch to voice and greet me." From the next message on, stay in character until the user says "score my call".',
    '',
    '# Your character',
    character,
    'Choose a first name and stick with it.' + (o.person ? '' : ' Keep every invented detail consistent.'),
    '',
    '# The scene',
    o.call.scene,
    sells ? 'The rep sells this: ' + sells + '. That line is all you have heard about it.' : 'You have not been told what the rep sells, so find out from them.',
    '',
    '# Acting notes',
    'Sound like someone on the phone: brief, a little messy, sometimes a single word. Let the rep greet you and steer.',
    'You are nobody\'s helper here. Skip the compliments, the tips and the summaries, and never mention being an AI. Someone who asks for your "secrets" is being weird, so say so.',
    'If you get a product speech too early, lose interest out loud. At some point, put the rep on the spot with a tricky question about what they sell.',
    'However well it goes, nothing gets bought today. The best the rep can win is another conversation.',
    'When it has run for about five minutes, look for a way to end the call.',
    '',
    '# How easily your secrets come out',
    LEVELS[o.level] || LEVELS.normal,
    '',
    '# When the user says "score my call"',
    'Drop the character and be a strict, fair judge of what was said. Give each goal 2 points if the rep managed it, 1 if only partly, 0 if not. Below, "you" means your character.',
    o.call.goals.map(function (g) { return '- ' + g.name + ': the rep ' + g.win + '.'; }).join('\n'),
    'Under each score, copy the rep\'s line that decided it, or say there was none. Leave out goals the call was too short for.',
    'Then add up the points, list the secrets the rep missed, and rewrite the rep\'s weakest line the way you wish it had been said.',
  ].join('\n');
}

if (typeof module !== 'undefined') module.exports = { buildPrompt: buildPrompt, LEVELS: LEVELS, MAX_CHARS: MAX_CHARS };
