// The day themes, how-to drawings and fixed words of the tracker.
var THEMES = [
  ["Hand on heart", "Stand tall with a hand on your heart. Say your morning lines aloud, slowly."],
  ["Slow breath", "Take three slow breaths before you start. Let your shoulders drop."],
  ["Steady voice", "Say each line a little louder than usual. Let your voice be steady."],
  ["Soft smile", "Smile as you read. Notice where you feel it in your chest."],
  ["Three thank-yous", "Name three things you are grateful for before your first line."],
  ["Same time, same place", "Say your lines at the same time and in the same place as yesterday."],
  ["One week done", "Pick your favorite line from this week and say it slowly."],
  ["Open hands", "Read with your palms facing up, as if ready to receive."],
  ["A kinder thought", "Notice one hard thought. Let it pass, then say a kinder line."],
  ["Picture it", "Close your eyes after each line and picture how it feels."],
  ["Mirror day", "Stand in front of a mirror and say your lines to yourself."],
  ["One quiet minute", "Sit quietly for one minute, then say your lines."],
  ["Go gently", "Read slowly and kindly. Whatever you feel today is okay."],
  ["Two weeks done", "Look back at your two weeks. Notice what feels softer."],
  ["One line, three times", "Pick the line you like most and say it three times."],
  ["Quiet phone", "Mute your notifications, then read your lines in peace."],
  ["Three good things", "Think of three good things from today before your night lines."],
  ["Like a good friend", "Say your lines warmly, the way you speak to a good friend."],
  ["Eyes closed", "Read a line, close your eyes, and say it again."],
  ["Long breath out", "Breathe in for 4 and out for 6 between each line."],
  ["Three weeks done", "Open day 1 and read it again. Notice how the words feel now."],
  ["Stand open", "Read standing, with your feet apart and your chest open."],
  ["Stay with the feeling", "After each line, stay with the good feeling for one breath."],
  ["Kind wishes", "Think of someone you love and wish them well. Then wish yourself the same."],
  ["Pause and breathe", "If today feels heavy, pause and say your favorite line slowly."],
  ["Soft whisper", "Whisper your lines, as if you are sharing good news."],
  ["Thank yourself", "Write one thank-you line to yourself in your journal."],
  ["Four weeks done", "Say your three favorite lines from the month out loud, with pride."],
  ["Make them yours", "Choose the lines you want to keep, and edit them to sound like you."],
  ["Thirty days done", "Read slowly, one line at a time. You showed up for 30 days."]
];
var WEEKS = [['Foundation', 0, 6], ['Open', 7, 13], ['Grow', 14, 20], ['Rise', 21, 27], ['Integrate', 28, 29]];
function weekOf(i) { for (var w = 0; w < WEEKS.length; w++) if (i <= WEEKS[w][2]) return w; return WEEKS.length - 1; }

var SLOTS = [
  { label: 'Morning',   hint: 'On waking',    svg: '🌅' },
  { label: 'Afternoon', hint: 'Midday reset', svg: '☀️' },
  { label: 'Night',     hint: 'Before sleep', svg: '🌙' }
];
var CHECK = '<path d="M20 6 9 17l-5-5"/>';
var HEART = '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>';
var FEATHER = '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>';
var DOTS = '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>';
var REFRESH = '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>';
var HOW = [
  ['heart',       ['Stand tall', 'Hand on heart', 'Say it slowly']],
  ['breathe',     ['Breathe in slowly', 'Hold for a moment', 'Breathe out, shoulders drop']],
  ['voice',       ['Start softly', 'A little louder', 'Keep it steady']],
  ['smile',       ['Smile as you read', 'Say each line', 'Feel it in your chest']],
  ['list',        ['Name one', 'Name two', 'Name three']],
  ['clock',       ['Same time', 'Same place', 'Say your lines']],
  ['review',      ['Look back', 'Pick a favorite', 'Say it slowly']],
  ['receive',     ['Palms up', 'Stay open', 'Read and receive']],
  ['think:flip',  ['Notice a hard thought', 'Let it pass', 'Say a kinder line']],
  ['think:dream', ['Close your eyes', 'Picture it', 'Feel it']],
  ['mirror',      ['Face the mirror', 'Read aloud', 'Smile at yourself']],
  ['clock',       ['Sit quietly', 'One slow minute', 'Say your lines']],
  ['heart',       ['Slow down', 'Hand on heart', 'Read kindly']],
  ['review',      ['Look back', 'Notice what is softer', 'Say thanks']],
  ['voice',       ['Pick one line', 'Say it three times', 'Let it settle']],
  ['phone',       ['Pick up your phone', 'Mute it', 'Read in peace']],
  ['list',        ['First good thing', 'Second good thing', 'Third good thing']],
  ['smile',       ['Think of a good friend', 'Use that warm voice', 'Say it to yourself']],
  ['think:dream', ['Read one line', 'Close your eyes', 'Say it again']],
  ['breathe',     ['In for 4', 'Hold lightly', 'Out for 6']],
  ['review',      ['Open day 1', 'Read it again', 'Notice how it feels']],
  ['power',       ['Feet apart', 'Chest open', 'Read standing']],
  ['receive',     ['Say the line', 'Stay for one breath', 'Feel it']],
  ['give',        ['Think of someone', 'Wish them well', 'Wish yourself well']],
  ['breathe',     ['Pause', 'Breathe slowly', 'Say your line']],
  ['voice',       ['Breathe in', 'Whisper the line', 'Let it settle']],
  ['write',       ['Open your journal', 'Write one line', 'Say thank you']],
  ['voice',       ['Choose three lines', 'Say them aloud', 'Say them with pride']],
  ['write',       ['Pick your keepers', 'Tap Edit', 'Make them yours']],
  ['list',        ['One line at a time', 'Slow and steady', 'You showed up']]
];
// building blocks. Phase wrappers: P(1|2|3|12|23) fade in and out with that phase, IN(n) pops in and stays,
// EE(n) pops in late in phase n, DR(n) draws a line (pathLength 1) during phase n.
var P = function (n, s) { return '<g class="p' + n + '">' + s + '</g>'; };
var IN = function (n, s) { return '<g class="in' + n + '">' + s + '</g>'; };
var EE = function (n, s) { return '<g class="e' + n + '">' + s + '</g>'; };
var DR = function (n, d, c) { return '<path class="ink d' + n + (c ? ' ' + c : '') + '" pathLength="1" d="' + d + '"/>'; };
var T = function (x, s) { return '<g transform="translate(' + x + ' 0)">' + s + '</g>'; };
var HRT = 'M0 6C-9 -1-7-9 0-4C7-9 9-1 0 6Z';
var STAR = 'M0-10L3-3.5L10-3L4.8 1.8L6.2 8.5L0 5.2L-6.2 8.5L-4.8 1.8L-10-3L-3-3.5Z';
function heart(x, y, s, ph, loop, dl) {
  var h = '<g class="' + (loop || 'beat') + '"' + (dl ? ' style="animation-delay:' + dl + 's"' : '') + '><path class="fb" d="' + HRT + '"/></g>';
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + (ph ? '<g class="' + ph + '">' + h + '</g>' : h) + '</g>';
}
function sparkle(x, y) { return '<path class="ink thin blue" d="M' + x + ' ' + (y - 4) + 'v8M' + (x - 4) + ' ' + y + 'h8"/>'; }
function waves(x, y, n, cls) {   // sound arcs opening to the right of (x, y)
  var s = '';
  for (var k = 0; k < n; k++) {
    s += '<g class="wv" style="animation-delay:' + (k * .22) + 's"><path class="ink thin blue' + (cls ? ' ' + cls : '') + '" d="M' + (k * 7) + ' ' + (-5 - k * 4) +
      'a' + (7 + k * 7) + ' ' + (7 + k * 7) + ' 0 0 1 0 ' + (10 + k * 8) + '"/></g>';
  }
  return '<g transform="translate(' + x + ' ' + y + ')">' + s + '</g>';
}

var GROUND = '<path class="gnd" d="M34 136H206"/>';
var GLOW = '<circle class="glow" cx="120" cy="84" r="60"/>';
var BG = GLOW + GROUND;
var HEAD = '<circle class="headf" cx="120" cy="40" r="13"/>';
var EYES = '<circle class="dk" cx="115.5" cy="39" r="1.7"/><circle class="dk" cx="124.5" cy="39" r="1.7"/>';
var EYES_C = '<path class="ink thin" d="M113.2 39.6q2.3 2.2 4.6 0M122.2 39.6q2.3 2.2 4.6 0"/>';
var BODY = '<rect class="tor" x="104" y="57" width="32" height="42" rx="15"/>';
var LEGS = '<path class="ink" d="M113 99V133M127 99V133"/>';
var LEGS_W = '<path class="ink" d="M114 99L102 133M126 99L138 133"/>';
var M_N = '<path class="ink thin" d="M116 46q4 2.4 8 0"/>';
var M_S = '<path class="ink thin" d="M113.8 44q6.2 7.4 12.4 0"/>';
var M_O = '<g class="talk"><ellipse class="dk" cx="120" cy="46.5" rx="3.6" ry="3.2"/></g>';
var A_DOWN = '<path class="ink" d="M106 63L98 93M134 63L142 93"/>';
var A_HEART = '<path class="ink" d="M106 63L98 93M134 63L143 82L126 74"/><circle class="hand" cx="125" cy="74" r="3.8"/>';
var A_OPEN = '<path class="ink" d="M106 63L90 83L82 70M134 63L150 83L158 70"/><circle class="hand" cx="82" cy="69" r="3.8"/><circle class="hand" cx="158" cy="69" r="3.8"/>';
var A_V = '<path class="ink" d="M106 63L88 46M134 63L152 46"/><circle class="hand" cx="86" cy="44" r="3.8"/><circle class="hand" cx="154" cy="44" r="3.8"/>';
function person(o) { o = o || {}; return (o.legs || LEGS) + (o.body || BODY) + HEAD + (o.eyes || EYES); }
function arrow(d) { return '<path class="ink thin blue" d="' + d + '"/>'; }

var SCENES = {
  // stand tall, hand on heart, speak
  heart: function () {
    return BG + P(1, '<path class="dash" d="M120 10V134"/>') + person() +
      P(1, A_DOWN + '<g class="floaty"><path class="ink thin blue" d="M168 76l7-8 7 8M168 92l7-8 7 8"/></g>' +
        '<g class="floaty" style="animation-delay:1.1s"><path class="ink thin blue" d="M58 76l7-8 7 8M58 92l7-8 7 8"/></g>') +
      P(23, heart(121, 86, 1.25, '', 'beat') + A_HEART) +
      P(12, M_N) + P(3, M_O + waves(136, 46, 3));
  },
  // in, hold, out
  breathe: function () {
    return GROUND + '<g class="brt" style="--a:.66;--b:1.1"><circle class="glow" cx="120" cy="84" r="56"/></g>' +
      person({ body: '<g class="brt" style="--a:1;--b:1.08">' + BODY + '</g>' }) + A_DOWN +
      P(12, M_N) + P(3, M_S) +
      P(1, arrow('M40 84h22m-7-6l7 6l-7 6') + arrow('M200 84h-22m7-6l-7 6l7 6')) +
      P(2, '<path class="ink blue" d="M115 8v14M125 8v14"/>') +
      P(3, arrow('M62 84h-22m7-6l-7 6l7 6') + arrow('M178 84h22m-7-6l7 6l-7 6'));
  },
  // soft, louder, steady
  voice: function () {
    return BG + person() + A_DOWN + M_O +
      P(1, waves(136, 46, 1)) + P(2, waves(136, 46, 3, 'bold')) +
      DR(3, 'M150 46q8-10 16 0t16 0t16 0t16 0', 'blue');
  },
  // smile, say it, feel it
  smile: function () {
    return BG + person() + A_DOWN + M_S +
      IN(1, '<ellipse class="blush" cx="110.4" cy="45" rx="2.8" ry="1.8"/><ellipse class="blush" cx="129.6" cy="45" rx="2.8" ry="1.8"/>') +
      P(1, '<g class="floaty"><path class="ink thin blue" d="M152 26v8M148 30h8"/></g><g class="floaty" style="animation-delay:1.2s"><path class="ink thin blue" d="M90 20v6M87 23h6"/></g>') +
      IN(2, '<circle class="glow2" cx="120" cy="80" r="9"/>') +
      P(23, '<circle class="ring" cx="120" cy="80" r="13"/><circle class="ring" cx="120" cy="80" r="13" style="animation-delay:1s"/>') +
      P(2, '<g class="nudge"><path class="ink thin blue" d="M182 80h-22m7-6l-7 6l7 6"/></g>') +
      P(3, heart(112, 74, .8, '', 'floaty') + heart(120, 68, .8, '', 'floaty', .8) + heart(128, 74, .8, '', 'floaty', 1.6));
  },
  // three things, ticked off one by one
  list: function () {
    var s = GLOW + '<rect class="paper" x="70" y="18" width="100" height="116" rx="14"/>';
    [50, 78, 106].forEach(function (y, k) {
      s += '<circle class="rg" cx="92" cy="' + y + '" r="9"/><path class="gl" d="M110 ' + y + 'H152"/>' +
        IN(k + 1, '<circle class="fb" cx="92" cy="' + y + '" r="9"/>') + DR(k + 1, 'M87.5 ' + y + 'l3.4 3.6l6.4-7.4', 'wh');
    });
    return s + EE(3, heart(190, 34, 1.4, '', 'beat'));
  },
  // same time, same place, every day
  clock: function () {
    var pin = 'M172 128C160 114 154 106 154 96a18 18 0 1 1 36 0c0 10-6 18-18 32z';
    return GLOW + GROUND + '<circle class="paper" cx="84" cy="78" r="40"/><path class="ink thin" d="M84 42v6M84 108v6M48 78h6M114 78h6"/>' +
      '<path class="ink" d="M84 78L96 70"/><g class="spin" style="transform-origin:84px 78px"><path class="ink blue" d="M84 78V50"/></g><circle class="dk" cx="84" cy="78" r="3"/>' +
      IN(2, '<path class="fb" d="' + pin + '"/><circle cx="172" cy="96" r="6" fill="#fff"/>') +
      IN(3, '<circle class="fb" cx="118" cy="46" r="11"/><path class="ink wh" d="M112.5 46l3.6 3.8l6.6-7.8"/>');
  },
  // a line that climbs, with milestones
  review: function () {
    var dot = function (x, y) { return '<circle class="fb" cx="' + x + '" cy="' + y + '" r="5.5"/>'; };
    return GLOW + '<path class="gnd" d="M34 28V124H214"/>' +
      DR(1, 'M44 114C62 114 74 100 92 96', 'blue') + DR(2, 'M92 96C110 92 128 80 150 66', 'blue') + DR(3, 'M150 66C168 53 186 48 204 38', 'blue') +
      EE(1, dot(92, 96)) + EE(2, dot(150, 66)) + EE(3, heart(204, 34, 1.5, '', 'beat'));
  },
  // palms up, open, receive
  receive: function () {
    var f = function (x, y, d) { return '<g class="fall" style="animation-delay:' + d + 's"><circle class="fb" cx="' + x + '" cy="' + y + '" r="3"/></g>'; };
    return BG + person() + P(1, A_DOWN) + P(23, A_OPEN) + P(12, M_N) + P(3, M_S) +
      P(23, f(82, 62, 0) + f(158, 62, .5) + f(88, 56, .9) + f(152, 56, 1.3)) +
      IN(3, heart(121, 86, 1.25, '', 'beat'));
  },
  // a thought bubble: flip an old thought, or picture it true
  think: function (v) {
    var dream = v === 'dream';
    var rays = 'M168 26v5M168 57v5M150 44h5M181 44h5M177.2 34.8l3.5-3.5M158.8 34.8l-3.5-3.5M177.2 53.2l3.5 3.5M158.8 53.2l-3.5 3.5';
    var cloud = '<g class="cl"><circle cx="158" cy="48" r="9"/><circle cx="170" cy="41" r="12"/><circle cx="182" cy="48" r="8"/><rect x="152" y="46" width="36" height="10" rx="5"/></g>';
    var dots = [156, 168, 180].map(function (x, k) {
      return '<g class="bobdot" style="animation-delay:' + (k * .15) + 's"><circle class="cl" cx="' + x + '" cy="46" r="3.6"/></g>';
    }).join('');
    return GROUND +
      T(-36, GLOW + person({ eyes: dream ? EYES_C : EYES }) + A_DOWN + P(12, M_N) + P(3, M_S) + (dream ? IN(3, heart(120, 86, 1.15, '', 'beat')) : '')) +
      '<circle class="bub" cx="106" cy="34" r="3"/><circle class="bub" cx="114" cy="40" r="4.6"/><ellipse class="bub" cx="168" cy="44" rx="44" ry="29"/>' +
      P(1, dream ? dots : cloud) +
      IN(2, '<circle class="sun" cx="168" cy="44" r="9"/>') +
      P(23, '<g class="spin" style="transform-origin:168px 44px"><path class="ray" d="' + rays + '"/></g>');
  },
  // talk to the mirror
  mirror: function () {
    return GROUND + T(-52, GLOW + person() + A_DOWN + P(1, M_N) + P(2, M_O + waves(136, 46, 3)) + P(3, M_S)) +
      '<rect class="mirror" x="134" y="22" width="76" height="112" rx="16"/>' +
      IN(1, '<path class="shine" d="M190 34L152 72M202 40L176 66"/>') +
      '<path class="tor" d="M150 132Q150 90 172 90Q194 90 194 132Z"/><circle class="headf" cx="172" cy="68" r="11"/>' +
      '<circle class="dk" cx="168.2" cy="67" r="1.5"/><circle class="dk" cx="175.8" cy="67" r="1.5"/>' +
      P(12, '<path class="ink thin" d="M168 73q4 2.2 8 0"/>') + P(3, '<path class="ink thin" d="M166.4 72q5.6 6.6 11.2 0"/>') +
      IN(3, sparkle(200, 32) + sparkle(144, 44));
  },
  // walk out of the comfort zone to a flag
  step: function () {
    return GROUND + '<circle class="dash" cx="62" cy="98" r="48"/>' +
      P(12, '<g class="nudge"><path class="ink thin blue" d="M122 48h30m-8-6l8 6l-8 6"/></g>') +
      '<g transform="translate(-22 40.9) scale(.7)"><g class="walk">' + person() + A_DOWN + M_N + '</g></g>' +
      IN(3, '<path class="ink" d="M200 134V84"/><path class="fb" d="M200 84l22 9l-22 9z"/>') +
      P(3, '<g class="floaty">' + sparkle(171, 52) + '</g>');
  },
  // the phone buzzes, mute it, put it away
  phone: function () {
    var bell = 'M60 62a14 14 0 0 1 14 14c0 10 3 14 6 17H40c3-3 6-7 6-17a14 14 0 0 1 14-14z';
    return GLOW + GROUND +
      '<g class="bell"><path class="paper" d="' + bell + '"/><path class="ink" d="M54 100a6 6 0 0 0 12 0"/></g>' +
      DR(2, 'M36 58L84 108', 'red') +
      '<g class="phoneg"><rect class="paper" x="136" y="28" width="52" height="96" rx="11"/><path class="ink thin" d="M153 38h18"/>' +
      '<path class="gl" d="M146 62h32M146 78h32M146 94h22"/><g class="beat"><circle class="redf" cx="188" cy="30" r="7"/></g></g>' +
      IN(3, heart(112, 80, 2.8, '', 'beat')) + P(3, '<circle class="ring" cx="112" cy="80" r="16"/>');
  },
  // a kind act travels from one person to another
  give: function () {
    var bust = function (x, mouth) {
      return '<path class="tor" d="M' + (x - 22) + ' 134Q' + (x - 22) + ' 88 ' + x + ' 88Q' + (x + 22) + ' 88 ' + (x + 22) + ' 134Z"/>' +
        '<circle class="headf" cx="' + x + '" cy="66" r="12"/><circle class="dk" cx="' + (x - 4.4) + '" cy="65" r="1.6"/><circle class="dk" cx="' + (x + 4.4) + '" cy="65" r="1.6"/>' + mouth;
    };
    var smile = function (x) { return '<path class="ink thin" d="M' + (x - 5.2) + ' 69.6q5.2 6.2 10.4 0"/>'; };
    var flat = function (x) { return '<path class="ink thin" d="M' + (x - 4) + ' 71q4 2.2 8 0"/>'; };
    return GLOW + GROUND + bust(62, smile(62)) + bust(178, P(12, flat(178)) + P(3, smile(178))) +
      P(12, '<path class="dash" d="M62 36Q120 -8 178 36"/>') +
      '<g class="travel"><path class="fb" transform="translate(62 36) scale(1.6)" d="' + HRT + '"/></g>' +
      P(3, '<g class="floaty">' + sparkle(202, 52) + '</g><g class="floaty" style="animation-delay:1.2s">' + sparkle(154, 48) + '</g>');
  },
  // feet apart, chest open, aura
  power: function () {
    return BG + person({ legs: LEGS_W }) +
      P(1, A_DOWN + '<path class="ink thin blue" d="M92 128h-22m6-5l-6 5l6 5M148 128h22m-6-5l6 5l-6 5"/>') +
      P(23, A_V) + P(12, M_N) + P(3, M_S) +
      IN(2, '<circle class="glow2" cx="120" cy="80" r="11"/>') +
      P(3, '<circle class="ring" cx="120" cy="80" r="14"/><circle class="ring" cx="120" cy="80" r="14" style="animation-delay:1s"/>');
  },
  // raise the bar
  bar: function () {
    return GROUND + T(-36, GLOW + person() + P(12, A_DOWN + M_N) + P(3, A_V + M_S)) +
      '<path class="post" d="M170 134V40M216 134V40"/>' +
      '<g class="barg"><path class="brbar" d="M170 104H216"/></g>' +
      P(2, '<g class="floaty"><path class="ink thin blue" d="M186 90l7-8 7 8M186 104l7-8 7 8"/></g>') +
      IN(3, '<path class="star" transform="translate(193 30) scale(1.1)" d="' + STAR + '"/>');
  },
  // write it down
  write: function () {
    return GLOW + '<rect class="paper" x="62" y="20" width="104" height="112" rx="13"/>' +
      DR(1, 'M80 52H148', 'gy') + DR(2, 'M80 76H148', 'gy') + DR(3, 'M80 100H128', 'gy') +
      '<g class="pen"><path class="pn" d="M5 -5L28 -28"/><path class="pw" d="M0 0L2 -7.5L7.5 -2z"/></g>' +
      EE(3, heart(150, 114, 1.2, '', 'beat'));
  }
};
var IDEAS = ['I stayed calm when it was hard', 'I helped someone', 'I said thank you', 'I took care of my body', 'I finished something I was avoiding',
  'I was kind to myself', 'I spoke up politely', 'I spent my money wisely', 'I listened carefully', 'I took a short walk', 'I drank enough water',
  'I learned something new', 'I made someone smile', 'I said no without guilt', 'I kept a promise', 'I rested when I was tired'];
var MILES = {
  6: ['Day 7 \u00B7 One week done', 'What matters most to you, and why?'],
  13: ['Day 14 \u00B7 Two weeks in', 'Which line is starting to feel true for you?'],
  20: ['Day 21 \u00B7 Three weeks strong', 'How do you speak to yourself now?'],
  29: ['Day 30 \u00B7 You did it', 'Which lines do you want to keep with you?']
};
var MILE_DAYS = [6, 13, 20, 29], cfT = null;

export { THEMES, WEEKS, weekOf, SLOTS, CHECK, HEART, FEATHER, DOTS, REFRESH, HOW, SCENES, IDEAS, MILES };
