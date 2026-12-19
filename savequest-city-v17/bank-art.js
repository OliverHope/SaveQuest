/* Lesson-specific, local SVG artwork for module 2. No UI state or remote assets. */
let saveQuestBankArtSerial = 0;
function renderBankLessonArt(lessonIndex, status) {
  const index = Math.max(0, Math.min(2, Number.isFinite(Number(lessonIndex)) ? Math.floor(Number(lessonIndex)) : 0));
  const prefix = 'sq-bank-art-' + index + '-' + (++saveQuestBankArtSerial);
  const reveal = status === 'completed' || status === 'revealed';
  const url = name => 'url(#' + prefix + '-' + name + ')';
  const descriptions = [
    'A warm modern bank counter with a deposit contract, a six-month calendar, a leather wallet and coins.',
    'Two deposit offer folders with fixed terms of three and twelve months, annual rates of eight and twelve percent, and a desk calculator.',
    'Three growing coin stacks represent annual capitalization, beside two baskets containing the same groceries with price tags.'
  ];
  const path = (d, fill, stroke, width = 1, extra = '') => '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"' : '') + ' ' + extra + '/>';
  const rect = (x, y, w, h, fill, r = 0, extra = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + extra + '/>';
  const ellipse = (x, y, rx, ry, fill, extra = '') => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + extra + '/>';
  const circle = (x, y, r, fill, extra = '') => ellipse(x, y, r, r, fill, extra);
  const line = (x1, y1, x2, y2, stroke, width = 1, extra = '') => path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, 'none', stroke, width, extra);
  const group = (content, transform = '', extra = '') => '<g' + (transform ? ' transform="' + transform + '"' : '') + ' ' + extra + '>' + content + '</g>';
  const text = (value, x, y, size, fill, extra = '') => '<text x="' + x + '" y="' + y + '" fill="' + fill + '" font-family="Arial, sans-serif" font-size="' + size + '" font-weight="700" ' + extra + '>' + value + '</text>';
  const shadow = (x, y, rx, ry, opacity = .16) => ellipse(x, y, rx, ry, '#4D5543', 'opacity="' + opacity + '" filter="' + url('blur') + '"');
  const coin = (x, y, s = 1) => group(
    rect(-19, -5, 38, 8, '#B5863F', 3) + ellipse(0, -4, 19, 7, '#DDB564') + ellipse(0, -5, 14, 4.7, '#F5D896') + ellipse(0, -5, 10.5, 2.8, '#E7C47E') + line(-12, 0, -12, 3, '#C99B4F') + line(10, 0, 10, 3, '#E7C47E'),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const coinStack = (x, y, n, s = 1) => Array.from({ length: n }, (_, j) => coin(x, y - j * 7 * s, s)).join('');
  const bankMark = (x, y, s = 1, fill = '#5F8975') => group(
    path('M-28-15L0-29L28-15Z', fill) + rect(-29, 17, 58, 7, fill, 2) + rect(-23, -10, 8, 24, fill, 2) + rect(-4, -10, 8, 24, fill, 2) + rect(15, -10, 8, 24, fill, 2) + line(-29, -11, 29, -11, fill, 4),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const plant = (x, y, s = 1) => group(
    shadow(0, 5, 39, 9, .12) + path('M0-29C-9-67-2-104 9-132M1-54C-17-66-34-72-38-88M3-76C23-82 40-96 44-111', 'none', '#5C7A58', 3) +
    path('M8-118C-14-144-22-125-8-109L4-97Z', '#8DA379') + path('M8-116C14-151 39-147 30-125L8-108Z', '#A8B88A') +
    path('M-3-69C-47-92-51-70-29-59L1-53Z', '#789871') + path('M13-82C31-122 58-112 44-91L12-76Z', '#789871') +
    path('M-32-82C-54-110-35-124-22-105L-8-76Z', '#9BAE82') +
    path('M-29-34H30L24-1Q0 11-23 0Z', url('pot')) + ellipse(0, -34, 30, 8, '#E6B28A') + ellipse(0, -35, 23, 5, '#8D6550') + line(-20, -26, -16, -3, '#E6B28A', 2),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const banknote = (x, y, s, angle) => group(
    rect(-68, -32, 136, 64, '#98B096', 7) + rect(-62, -26, 124, 52, '#C2D3AF', 5) + rect(-55, -20, 110, 40, 'none', 3, 'stroke="#93AE88" stroke-width="1.3"') + ellipse(0, 0, 22, 21, '#ABC39A') + ellipse(0, 0, 16, 17, '#D2DFBB') + text('100', 0, 6, 16, '#6B8C61', 'text-anchor="middle"') + line(-49, 9, -29, 9, '#9CB68D', 2) + line(29, -9, 49, -9, '#9CB68D', 2),
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const wallet = (x, y, s = 1) => group(
    shadow(5, 77, 117, 18, .18) + banknote(-13, -47, .94, -13) + banknote(24, -39, .9, 3) +
    path('M-100-13Q-104-32-84-31L79-14Q98-11 96 6L89 67Q88 83 70 80L-87 63Q-104 61-103 43Z', '#8F5942') +
    path('M-102-20Q-101-32-88-30L77-12Q89-10 87 2L80 63Q79 75 66 73L-91 56Q-104 54-104 40Z', url('leather')) +
    path('M-94-16L73 2L67 62L-94 45Z', 'none', '#E0AA76', 1.4, 'stroke-dasharray="3 4"') +
    path('M-103 8L81 28L78 64Q77 76 64 74L-91 57Q-104 54-104 42Z', '#B26E4C') + line(-98, 14, 74, 34, '#91583E', 2) +
    path('M-94 22L68 40L65 63L-94 46Z', 'none', '#D99A69', 1.2, 'stroke-dasharray="3 4"') +
    path('M54 10L97 15Q104 16 103 25L101 41Q100 48 92 47L51 43Z', '#8A563F') +
    path('M56 12L94 17Q100 18 99 25L97 38Q96 44 91 42L54 39Z', '#C8885B') + circle(84, 29, 6.5, '#B58A54') + circle(83, 27, 5.5, '#E5C189') + circle(82, 25, 2, '#F7DEAD'),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const calendar = (x, y, s, months, tint = '#7E9A83', small = false) => {
    let cells = '';
    const count = months === 12 ? 12 : 6;
    for (let j = 0; j < count; j++) {
      const xx = -59 + (j % 6) * 22, yy = 7 + Math.floor(j / 6) * 23;
      cells += rect(xx, yy, 16, 16, j < months ? '#C3D0B5' : '#E5E7D7', 3) + (j < months ? line(xx + 4, yy + 8, xx + 7, yy + 11, '#6D8B6B', 1.5) + line(xx + 7, yy + 11, xx + 12, yy + 5, '#6D8B6B', 1.5) : '');
    }
    return group(
      shadow(0, 69, 82, 9, .11) + path('M-78-47H73L84 68H-68Z', '#C3BEA3') + rect(-78, -55, 156, 116, '#FFFCED', 10) +
      path('M-78-45Q-78-55-68-55H68Q78-55 78-45V-18H-78Z', tint) + rect(-54, -65, 8, 26, '#898A76', 4) + rect(46, -65, 8, 26, '#898A76', 4) +
      line(-51, -60, -51, -44, '#D8DECC', 2.5) + line(49, -60, 49, -44, '#D8DECC', 2.5) +
      text(String(months) + ' MONTHS', 0, -29, small ? 15 : 17, '#FFFBEA', 'text-anchor="middle"') + cells +
      (months < 12 ? line(-59, 39, 57, 39, '#D6DEC8', 2) + line(-59, 48, 14, 48, '#DFE4D2', 2) : ''),
      'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };
  const contract = (x, y, s = 1) => group(
    shadow(1, 120, 83, 12, .13) + path('M-76-112H63L85 115L-59 115Z', '#D1C4A7') +
    path('M-79-119H60L79 105L-67 105Z', url('paper')) + path('M60-119L61-92L78-92Z', '#E1D9BE') +
    bankMark(-42, -85, .35, '#789582') + text('DEPOSIT', 15, -82, 15, '#536F5C', 'text-anchor="middle"') +
    line(-53, -61, 43, -61, '#D8DDC6', 2) + text('100', -49, -29, 25, '#516F59') + text('6 MONTHS', -49, -8, 11, '#7C8F73') +
    rect(-53, 8, 110, 43, '#E7EDDA', 6) + text('10%', -40, 35, 23, '#5F7F63') + text('/ YEAR', 17, 34, 10, '#7F9276') +
    line(-49, 66, 51, 66, '#D3D7C1', 2) + line(-49, 78, 20, 78, '#D3D7C1', 2) +
    path('M21 91Q26 81 30 88T39 88Q41 81 47 86', 'none', '#8C9C80', 1.4) + line(-71, -111, -58, 96, '#FFFFFF', 3, 'opacity=".65"'),
    'translate(' + x + ' ' + y + ') rotate(-5) scale(' + s + ')');
  const pen = (x, y, s = 1, angle = 0) => group(
    path('M-5-51H4L5 39L0 51L-5 39Z', '#607F68') + rect(-3, -48, 5, 77, '#95AA8B', 1) + line(4, -36, 8, -31, '#CDBD8C', 2) + line(8, -31, 8, -9, '#CDBD8C', 2) + path('M-5 39L5 39L0 51Z', '#E3C38E') + path('M-1 48L1 48L0 53Z', '#515F4D'),
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const offer = (x, y, s, months, rate, tint, light) => group(
    shadow(0, 143, 119, 18, .13) +
    path('M-105-139H-45L-29-126H95Q106-126 108-113L120 129H-92Z', '#637F6A') +
    path('M-111-145H-49L-33-132H87Q99-132 100-119L112 122H-101Z', tint) +
    path('M-96-117H81L94 108H-87Z', '#E6E6D0') + path('M-91-122H75L88 102H-83Z', url('paper')) +
    rect(-72, -104, 126, 28, light, 5) + text(months === 3 ? 'SHORT TERM' : 'LONG TERM', -8, -85, 13, '#59755F', 'text-anchor="middle"') +
    text(rate + '%', -10, -39, 34, '#536F59', 'text-anchor="middle"') + text('PER YEAR · FIXED', -9, -19, 10, '#829177', 'text-anchor="middle"') +
    calendar(-2, 45, .68, months, tint, true) +
    path('M-109 74L-101 122H112L109 86Q108 78 99 78H-40L-53 68H-100Q-109 68-109 74Z', tint) +
    path('M-99 85L-95 110H101', 'none', light, 1.5, 'opacity=".6"') + rect(39, 90, 43, 13, light, 3) + line(48, 96, 71, 96, '#AAB89B', 2),
    'translate(' + x + ' ' + y + ') rotate(' + (months === 3 ? -5 : 5) + ') scale(' + s + ')');
  const calculator = (x, y, s = 1, angle = 0) => {
    let keys = '';
    const symbols = [['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['0', '·', '=', '+']];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const xx = -51 + col * 28, yy = -3 + row * 25;
      keys += rect(xx + 1, yy + 3, 21, 19, '#A4A28D', 4) + rect(xx, yy, 21, 19, col === 3 ? '#B19BBA' : '#F3EFDD', 4) + text(symbols[row][col], xx + 10.5, yy + 13, 10, col === 3 ? '#FBF5EA' : '#7C8974', 'text-anchor="middle"');
    }
    return group(
      shadow(4, 109, 84, 13, .18) + path('M-70-75Q-70-89-55-89H48Q62-89 66-76L80 93Q81 107 66 107H-49Q-64 107-65 93Z', '#8A9787') +
      path('M-73-82Q-73-96-58-96H45Q59-96 62-83L75 86Q76 100 61 100H-54Q-69 100-70 86Z', url('calc')) +
      rect(-57, -78, 102, 52, '#75866E', 7) + rect(-52, -73, 92, 40, '#CED9B4', 4) + text('×  ÷', 31, -45, 20, '#7A8E68', 'text-anchor="end"') + line(-43, -64, 30, -64, '#DEE6C8', 2) + keys,
      'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  };
  const basket = (x, y, s = 1, later = false) => group(
    shadow(4, 71, 83, 15, .12) +
    path('M-44 1Q-42-78 3-81Q48-79 51 3', 'none', '#9D784A', 8) + path('M-44 0Q-42-73 3-76Q48-74 51 3', 'none', '#D6B279', 4) +
    path('M-47-15L-41-83L-17-83L-12-15Z', '#EAD6AA') + path('M-41-83L-35-96H-24L-17-83Z', '#F6E8C9') +
    rect(-38, -75, 16, 40, '#9EB190', 3) + line(-34, -67, -27, -67, '#D3DDBB', 2) +
    path('M5-5L8-78L42-85L49-16Z', '#D6B18A') + path('M8-78L16-96L39-99L42-85Z', '#E9CCAA') +
    path('M17-96L37-99L31-107L17-105Z', '#FFF3D7') + path('M15-68L40-73L43-31L13-26Z', '#F9EACC') + ellipse(28, -50, 9, 13, '#92A57F') +
    ellipse(-2, -15, 26, 28, '#C77950') + ellipse(-7, -20, 21, 25, '#DB9B63') + path('M-7-46Q-18-62-4-66L1-46Z', '#86A273') + path('M-4-47Q9-63 19-53Q11-43-4-47Z', '#9EB487') +
    path('M35-6Q25-48 54-51Q70-53 76-20L73 8Z', '#D9A15A') + path('M43-44L49-17M57-46L63-18', 'none', '#F1C482', 4) +
    path('M-74-4L72-4L61 62Q3 81-61 61Z', '#AC7D4A') + path('M-69-7L68-7L57 54Q3 72-57 53Z', url('basket')) +
    ellipse(0, -7, 73, 14, '#E1BD84') + path('M-62-8Q3 8 62-8', 'none', '#F4D8A5', 3) +
    [-45, -23, 0, 23, 45].map(xx => path('M' + xx + ' 8L' + xx * .86 + ' 55', 'none', '#B38650', 2.5)).join('') +
    path('M-61 18Q0 34 61 18M-59 34Q0 50 59 34M-56 49Q0 65 56 49', 'none', '#F1D19A', 2) +
    group(path('M-25-16H21L32-5L24 25H-27Z', '#FFF6D8') + circle(-16, -7, 3, '#B79F7B') + line(-16, -7, -35, -29, '#9D8F70', 1.4) + text(later ? (reveal ? '110' : '?') : '100', 2, 14, 20, '#7F8765', 'text-anchor="middle"'), 'translate(33 36) rotate(7)'),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const coinPlinth = (x, y, s = 1) => group(
    shadow(0, 95, 173, 21, .14) + path('M-165 45L117 27L167 54V84L-120 105L-165 81Z', '#B98E63') +
    path('M-165 39L117 21L167 48L-120 70Z', '#F0D8B2') + path('M-165 39L-120 70V96L-165 71Z', '#C69B70') +
    path('M-120 70L167 48V74L-120 96Z', url('woodEdge')) + line(-113, 76, 158, 55, '#EBC79F', 1.5) +
    coinStack(-99, 34, 5, 1.37) + coinStack(-3, 28, 8, 1.37) + coinStack(93, 21, 12, 1.37) +
    text('100', -100, 91, 13, '#6E694F', 'text-anchor="middle"') + text(reveal ? '110' : '+', -4, 83, 14, '#6E694F', 'text-anchor="middle"') + text(reveal ? '121' : '+', 93, 76, 14, '#6E694F', 'text-anchor="middle"'),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" fill="none" role="img" aria-label="' + descriptions[index] + '" preserveAspectRatio="xMidYMid meet">',
    '<defs>',
    '<linearGradient id="' + prefix + '-wall" x1="110" y1="20" x2="820" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#F1F1DC"/><stop offset="1" stop-color="#CCDCC6"/></linearGradient>',
    '<linearGradient id="' + prefix + '-alcove" x1="200" y1="60" x2="740" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#E4EBCF"/><stop offset="1" stop-color="#B9CCB4"/></linearGradient>',
    '<linearGradient id="' + prefix + '-wood" x1="260" y1="294" x2="560" y2="424" gradientUnits="userSpaceOnUse"><stop stop-color="#EDD0A8"/><stop offset=".5" stop-color="#DCB98E"/><stop offset="1" stop-color="#C89C74"/></linearGradient>',
    '<linearGradient id="' + prefix + '-woodEdge" x1="95" y1="360" x2="870" y2="420" gradientUnits="userSpaceOnUse"><stop stop-color="#BA8E65"/><stop offset=".4" stop-color="#D0A57D"/><stop offset="1" stop-color="#A87852"/></linearGradient>',
    '<linearGradient id="' + prefix + '-counter" x1="183" y1="356" x2="760" y2="504" gradientUnits="userSpaceOnUse"><stop stop-color="#A7B99B"/><stop offset=".5" stop-color="#8DA68C"/><stop offset="1" stop-color="#6F907B"/></linearGradient>',
    '<linearGradient id="' + prefix + '-paper" x1="-70" y1="-100" x2="65" y2="110" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFF7"/><stop offset="1" stop-color="#F0EAD3"/></linearGradient>',
    '<linearGradient id="' + prefix + '-leather" x1="-100" y1="-25" x2="85" y2="75" gradientUnits="userSpaceOnUse"><stop stop-color="#D9A06E"/><stop offset="1" stop-color="#B3704C"/></linearGradient>',
    '<linearGradient id="' + prefix + '-pot" x1="-29" y1="-35" x2="24" y2="5" gradientUnits="userSpaceOnUse"><stop stop-color="#D58D65"/><stop offset="1" stop-color="#AE6E4F"/></linearGradient>',
    '<linearGradient id="' + prefix + '-calc" x1="-70" y1="-90" x2="70" y2="100" gradientUnits="userSpaceOnUse"><stop stop-color="#DBE0C8"/><stop offset="1" stop-color="#A2B09B"/></linearGradient>',
    '<linearGradient id="' + prefix + '-basket" x1="-65" y1="-7" x2="65" y2="65" gradientUnits="userSpaceOnUse"><stop stop-color="#E6C58E"/><stop offset=".6" stop-color="#D3AA70"/><stop offset="1" stop-color="#BA8E56"/></linearGradient>',
    '<filter id="' + prefix + '-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>',
    '</defs>',
    rect(0, 0, 960, 540, url('wall')),
    path('M794 0H960V473L794 389Z', '#B9CDB9'),
    path('M0 427L794 389L960 473V540H0Z', '#C6B89C'),
    path('M0 423L794 384L960 468', 'none', '#F4EBD1', 9),
    line(794, 0, 794, 384, '#ABC0A9', 1.5),
    path('M108 382V129Q108 32 210 32H670Q773 32 773 129V382Z', '#8EA98D', null, 0, 'opacity=".28"'),
    path('M121 380V132Q121 46 212 46H668Q760 46 760 132V380Z', url('alcove')),
    path('M128 153V132Q128 54 212 54H665', 'none', '#F5F4DD', 4),
    path('M48 0H184L495 389L310 404Z', '#FFFBE8', null, 0, 'opacity=".23"'),
    // Bank sign and a glazed side window are part of the room rather than the lesson UI.
    shadow(444, 143, 69, 7, .07),
    circle(440, 117, 43, '#9BB393'), circle(440, 112, 43, '#DCE5C8'), circle(440, 112, 34, '#F1F1D9'), bankMark(440, 113, .74, '#7B9A7F'),
    path('M0 64L87 41V280L0 309Z', '#93B3A7'), path('M0 74L77 54V273L0 298Z', '#D9E7CF'),
    path('M4 74L73 56V135L4 153Z', '#D4E3D0'), path('M4 163L73 145V267L4 290Z', '#C1D5C2'),
    line(39, 65, 39, 285, '#F2F1D9', 6), line(0, 158, 78, 137, '#F2F1D9', 6),
    line(17, 111, 28, 90, '#ECF1DE', 3, 'opacity=".65"'), line(43, 199, 61, 167, '#ECF1DE', 3, 'opacity=".65"'),
    // Low wooden cabinet, with understated brass handles.
    path('M819 263L919 294V411L819 385Z', '#9D7C5E'), path('M806 269L903 301V419L806 389Z', '#C6A27B'),
    path('M806 269L819 263L919 294L903 301Z', '#EDD1A6'), line(812, 319, 903, 349, '#B58F68', 2), line(812, 367, 903, 397, '#B58F68', 2),
    line(851, 310, 868, 316, '#E2C58E', 4), line(851, 359, 868, 365, '#E2C58E', 4), plant(865, 272, .65),
    path('M94 493L655 457L843 529H165Z', '#D9C6A4', null, 0, 'opacity=".54"'),
    line(79, 484, 665, 449, '#AB9777', 1, 'opacity=".3"'),
    shadow(489, 489, 341, 29, .13),
    // A broad bank counter keeps the material language of the Money study desks.
    path('M145 350L740 303L830 355V457Q823 483 780 486L252 526Q230 528 211 517L145 482Z', url('counter')),
    path('M145 350L214 391L214 511L145 476Z', '#7F9B81'),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(j => {
      const xx = 242 + j * 34;
      return line(xx, 399 - j * 2.5, xx, 510 - j * 2.5, '#739479', 3, 'opacity=".38"') + line(xx + 3, 399 - j * 2.5, xx + 3, 510 - j * 2.5, '#B5C4A5', 2, 'opacity=".32"');
    }).join(''),
    path('M112 327L733 278Q745 277 755 284L868 343Q881 350 868 362L246 414Q227 415 213 407L103 347Q90 338 112 327Z', url('wood')),
    path('M102 344L215 405Q228 414 247 413L869 361V380L247 434Q229 436 214 426L102 364Z', url('woodEdge')),
    path('M114 335L227 396Q235 402 249 401L858 351', 'none', '#F6DDB6', 2.5, 'opacity=".8"'),
    path('M255 456L768 417', 'none', '#E0CB9C', 3, 'opacity=".65"'),
    ellipse(739, 474, 14, 4, '#697F64', 'opacity=".25"')
  ];

  if (index === 0) {
    out.push(
      // The contract and its six-month term are the clear hero objects.
      calendar(663, 197, .98, 6),
      contract(475, 268, 1.05),
      wallet(277, 317, .95),
      coinStack(637, 359, 5, .95), coinStack(682, 371, 3, .92), coin(726, 388, .85),
      group(shadow(0, 22, 69, 8, .10) + ellipse(0, 14, 63, 16, '#8A9278') + ellipse(-2, 9, 63, 16, '#BDC6A6') + ellipse(-2, 7, 54, 11, '#D3D8B9') + path('M-6 7L-5-52Q0-60 5-52L6 7Z', '#BCA980') + ellipse(0, -51, 11, 5, '#E3CCA3') + pen(15, -70, .7, 11), 'translate(752 331)'),
      pen(507, 393, .86, 64),
      group(path('M-41-22H42L50 22H-35Z', '#EFE1BE') + path('M-44-27H38L46 16H-39Z', '#FFF8E3') + bankMark(-21, -6, .25, '#91A185') + line(-5, -12, 24, -12, '#AFB69B', 2) + line(-5, -4, 13, -4, '#D0D0B4', 2), 'translate(359 391) rotate(-7)')
    );
  } else if (index === 1) {
    out.push(
      // Equal-size offers deliberately avoid endorsing a choice before the exercise.
      offer(344, 259, .91, 3, 8, '#91A68A', '#DCE4C9'),
      offer(645, 246, .91, 12, 12, '#A59CB1', '#E2D9E5'),
      calculator(491, 369, .72, -9),
      coinStack(217, 386, 3, .77), coin(253, 397, .72),
      group(shadow(0, 24, 58, 8, .10) + path('M-48-27H47L54 27H-42Z', '#D7C5A3') + path('M-51-32H43L50 21H-45Z', '#FCF5DD') + line(-32, -15, 31, -15, '#B3BEA2', 2) + line(-31, -3, 30, -3, '#D2D7BE', 2) + line(-29, 8, 9, 8, '#D2D7BE', 2), 'translate(729 390) rotate(-8)'),
      pen(787, 368, .73, 34)
    );
  } else {
    out.push(
      // Growing stacks show the mechanism; calculated practice answers stay hidden.
      group(path('M-83 16C-84-65 30-99 86-47', 'none', '#9BB18D', 4) + path('M74-56L88-45L91-63', 'none', '#9BB18D', 4) + text('YEAR 1', -58, -22, 12, '#7A9374', 'text-anchor="middle"') + text('YEAR 2', 53, -79, 12, '#7A9374', 'text-anchor="middle"'), 'translate(326 252)'),
      coinPlinth(329, 328, 1.03),
      basket(635, 300, .85, false),
      basket(766, 343, .85, true),
      group(rect(-56, -18, 112, 33, '#F6EFD9', 8) + text('SAME GOODS', 0, 3, 12, '#7C8B6E', 'text-anchor="middle"') + line(-44, 10, 44, 10, '#D9DDC5', 1.5), 'translate(701 205) rotate(3)'),
      coinStack(531, 396, 3, .7), coin(568, 407, .64),
      group(path('M-46-20H40L48 25H-38Z', '#D8C7A5') + path('M-49-25H36L44 19H-41Z', '#FFF7E0') + text('ANNUAL', -3, -8, 10, '#8E9B7A', 'text-anchor="middle"') + path('M-17 8C-12-4 9-5 15 5M15-3L16 6L7 6', 'none', '#92A37D', 2), 'translate(155 397) rotate(-5)')
    );
  }
  out.push('</svg>');
  return out.join('');
}
