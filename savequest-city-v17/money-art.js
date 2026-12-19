/* Lesson-specific, local SVG artwork for module 1. No UI state or remote assets. */
let saveQuestMoneyArtSerial = 0;
function renderMoneyLessonArt(lessonIndex, status) {
  const index = Math.max(0, Math.min(2, Number.isFinite(Number(lessonIndex)) ? Math.floor(Number(lessonIndex)) : 0));
  const prefix = 'sq-money-art-' + index + '-' + (++saveQuestMoneyArtSerial);
  const reveal = status === 'completed' || status === 'revealed';
  const url = name => 'url(#' + prefix + '-' + name + ')';
  const colors = { cream: '#FFF8EA', ink: '#3D4B43', sage: '#789580', pale: '#B9C9B0', terra: '#C77553', peach: '#E8AC83', gold: '#D5AA59', lavender: '#A99AB9' };
  const descriptions = [
    'A warm study desk with a wallet, incoming cash and a gift, a detailed weekly receipt, a transit pass, a snack and a game controller.',
    'A game console and controller share a study desk with headphones on a stand and a savings jar, showing the choice between a game and a savings contribution.',
    'Headphones on a stand beside a savings jar filled one third of the way, and a four week calendar with four planned contributions.'
  ];
  const path = (d, fill, stroke, width = 1, extra = '') => '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"' : '') + ' ' + extra + '/>';
  const rect = (x, y, w, h, fill, r = 0, extra = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + extra + '/>';
  const ellipse = (x, y, rx, ry, fill, extra = '') => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + extra + '/>';
  const circle = (x, y, r, fill, extra = '') => ellipse(x, y, r, r, fill, extra);
  const line = (x1, y1, x2, y2, stroke, width = 1, extra = '') => path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, 'none', stroke, width, extra);
  const group = (content, transform = '', extra = '') => '<g' + (transform ? ' transform="' + transform + '"' : '') + ' ' + extra + '>' + content + '</g>';
  const text = (value, x, y, size, fill, extra = '') => '<text x="' + x + '" y="' + y + '" fill="' + fill + '" font-family="Arial, sans-serif" font-size="' + size + '" font-weight="700" ' + extra + '>' + value + '</text>';
  const shadow = (x, y, rx, ry, opacity = .16) => ellipse(x, y, rx, ry, '#594D3B', 'opacity="' + opacity + '" filter="' + url('blur') + '"');
  const coin = (x, y, s = 1) => group(
    rect(-18, -5, 36, 8, '#B5863F', 3) + ellipse(0, -4, 18, 7, '#E2BA6B') + ellipse(0, -5, 13, 4.5, '#F5D896') + ellipse(0, -5, 9.5, 2.7, '#E7C47E') + line(-11, 0, -11, 3, '#C99B4F', 1) + line(9, 0, 9, 3, '#E7C47E', 1),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const coinStack = (x, y, n, s = 1) => Array.from({ length: n }, (_, j) => coin(x, y - j * 7 * s, s)).join('');

  const plant = (x, y, s = 1) => group(
    shadow(0, 5, 40, 9, .10) + path('M0-29C-9-67-2-104 9-132M1-54C-17-66-34-72-38-88M3-76C23-82 40-96 44-111', 'none', '#5C7A58', 3) +
    path('M8-118C-14-144-22-125-8-109L4-97Z', '#8DA379') + path('M8-116C14-151 39-147 30-125L8-108Z', '#A8B88A') +
    path('M-3-69C-47-92-51-70-29-59L1-53Z', '#789871') + path('M13-82C31-122 58-112 44-91L12-76Z', '#789871') +
    path('M-32-82C-54-110-35-124-22-105L-8-76Z', '#9BAE82') +
    path('M-29-34H30L24-1Q0 11-23 0Z', url('pot')) + ellipse(0, -34, 30, 8, '#E6B28A') + ellipse(0, -35, 23, 5, '#8D6550') +
    path('M-20-26L-16-3', 'none', '#E6B28A', 2), 'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const headphones = (x, y, s = 1) => group(
    shadow(0, 190, 103, 14, .16) +
    ellipse(6, 181, 75, 16, '#6F695C') + ellipse(1, 176, 75, 16, '#AFA48C') + ellipse(0, 173, 66, 12, '#D7C6A7') +
    path('M-9 171L-6-44Q0-56 7-44L13 171Z', url('stand')) +
    path('M-35-44Q0-64 34-44L31-27Q0-40-32-27Z', '#887C66') +
    path('M-75 24V-23C-75-117 75-117 75-23V24', 'none', '#486755', 24) +
    path('M-75 12V-26C-75-109 75-109 75-26V12', 'none', url('headband'), 18) +
    path('M-65-34C-64-92 62-92 65-34', 'none', '#AFC2A8', 3) +
    path('M-73-2L-72 47M75-2L76 47', 'none', '#D6D5BD', 13) +
    path('M-73 0L-72 44M75 0L76 44', 'none', '#879A83', 5) +
    rect(-98, 24, 43, 88, '#354B40', 21) + rect(-91, 20, 42, 88, url('earcup'), 20) +
    rect(-82, 29, 27, 68, '#A1B298', 14) + rect(-77, 36, 21, 54, '#8CA185', 11) +
    rect(53, 24, 43, 88, '#354B40', 21) + rect(49, 20, 42, 88, url('earcup'), 20) +
    rect(55, 29, 26, 68, '#A9B79A', 14) + rect(56, 36, 19, 54, '#8CA185', 10) +
    path('M-84 37V78M81 36V77', 'none', '#DBE2C8', 2, 'opacity=".65"') +
    circle(76, 96, 2.5, '#D4DAC1') + rect(61, 97, 8, 2, '#4D6752', 1),
    'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const controller = (x, y, s = 1, angle = 0) => group(
    shadow(0, 52, 109, 18, .16) +
    path('M-77-19C-65-34-41-34-25-25H25C42-34 66-34 79-19C94-1 116 49 103 62C91 73 70 52 54 37H-54C-70 52-91 73-103 62C-116 49-93-1-77-19Z', '#C4BCA9') +
    path('M-77-27C-65-42-41-42-25-33H25C42-42 66-42 79-27C94-9 116 41 103 54C91 65 70 44 54 29H-54C-70 44-91 65-103 54C-116 41-93-9-77-27Z', url('controller')) +
    path('M-76-28Q-61-43-42-34M43-34Q63-43 77-28', 'none', '#3C4843', 9) +
    path('M-47-29Q0-48 47-29L41 6Q0 19-42 6Z', '#E5DDCC') +
    rect(-23, -29, 46, 26, '#C6C9BC', 6) + rect(-18, -25, 36, 18, '#A8B8A7', 4) +
    path('M-63-14V8M-74-3H-52', 'none', '#3C4B43', 8) +
    circle(57, -16, 5.2, '#96A88D') + circle(70, -3, 5.2, '#A995B2') + circle(44, -3, 5.2, '#C77F63') + circle(57, 10, 5.2, '#D7B36C') +
    circle(-28, 21, 16, '#A6A99A') + circle(-28, 18, 13, '#3F5148') + circle(-29, 15, 9, '#617267') +
    circle(27, 21, 16, '#A6A99A') + circle(27, 18, 13, '#3F5148') + circle(26, 15, 9, '#617267') +
    circle(0, 10, 3.5, '#799078') + rect(-6, 23, 12, 3, '#B9B8AA', 1.5) +
    path('M-88 16L-99 43M88 16L99 43', 'none', '#FFF9EC', 3, 'opacity=".65"'),
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');

  const console = (x, y, s = 1) => group(
    shadow(0, 92, 83, 13, .15) +
    path('M-62-65L33-81L66-65V74L-30 92L-62 76Z', '#3E4C45') +
    path('M-57-63L30-77V69L-57 83Z', url('console')) +
    path('M30-77L61-63V74L30 69Z', '#293B33') +
    path('M-57-63L30-77L61-63L-26-49Z', '#7F9481') +
    rect(-41, -48, 4, 99, '#354B3F', 2, 'transform="skewY(-9)"') +
    line(39, -43, 52, -38, '#536C5A', 2) + line(39, -35, 52, -30, '#536C5A', 2) + line(39, -27, 52, -22, '#536C5A', 2) +
    ellipse(-14, 64, 4, 4, '#D7EAC0') + line(2, 67, 17, 64, '#293D32', 3) +
    path('M-53-57L-53 72', 'none', '#91A38B', 2, 'opacity=".6"'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const savingsJar = (x, y, s = 1, planned = false) => {
    let coins = '';
    for (let row = 0; row < 3; row++) {
      coins += coin(-29 + (row % 2) * 9, 73 - row * 9, .78) + coin(9 + (row % 2) * 9, 76 - row * 10, .78);
    }
    return group(
      shadow(0, 103, 83, 14, .12) +
      path('M-48-61V-45C-48-36-68-30-68-9V72Q-68 100 0 100Q68 100 68 72V-9C68-30 48-36 48-45V-61Z', '#F6F2D8', '#B4BCA0', 2) +
      path('M-61 8V69Q-61 91 0 91Q61 91 61 69V8Q6 21-61 8Z', url('glass')) +
      path('M-60 47Q0 61 60 47V75Q59 91 0 91Q-59 91-60 75Z', '#C6CEA7', null, 0, 'opacity=".4"') +
      coins +
      path('M-48-61V-45C-48-36-68-30-68-9V72Q-68 100 0 100Q68 100 68 72V-9C68-30 48-36 48-45V-61Z', url('glassFront')) +
      ellipse(0, -59, 49, 12, '#D8C8A6') + rect(-51, -72, 102, 14, url('jarLid'), 5) + ellipse(0, -72, 51, 12, '#E6D0A7') +
      ellipse(0, -73, 42, 7, '#EFDDBA') + rect(-24, -77, 48, 5, '#8B8065', 2.5) +
      path('M-52-19V54Q-52 67-47 72', 'none', '#FFFDF0', 7, 'opacity=".72"') +
      path('M52-9V30', 'none', '#EAF0D8', 3, 'opacity=".9"') +
      (planned ?
        line(31, -15, 48, -15, '#73876D', 2) + line(36, 17, 48, 17, '#A1AA85', 1.4) + line(31, 49, 48, 49, '#73876D', 2) +
        rect(-41, 5, 69, 36, '#FFF9E8', 9) + text('80', -7, 30, 23, '#59745C', 'text-anchor="middle"') +
        text('240', 35, -24, 12, '#698060', 'text-anchor="middle"') :
        rect(-39, 3, 78, 42, '#FFF9E8', 10) + text('40', 0, 32, 27, '#59745C', 'text-anchor="middle"')),
      'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };

  const banknote = (x, y, s, angle, value) => group(
    rect(-72, -35, 144, 70, '#9AB292', 8) + rect(-66, -29, 132, 58, '#BDD0AA', 5) +
    rect(-59, -23, 118, 46, 'none', 4, 'stroke="#92AB86" stroke-width="1.5"') + ellipse(0, 0, 23, 23, '#A6BE94') + ellipse(0, 0, 17, 19, '#D2DFBB') +
    text(value, 0, 6, 17, '#6B8C61', 'text-anchor="middle"') + text(value, -49, -10, 10, '#6B8C61') + text(value, 48, 20, 10, '#6B8C61', 'text-anchor="end"') +
    line(-54, 13, -31, 13, '#9CB68D', 2) + line(31, -13, 54, -13, '#9CB68D', 2),
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');

  const gift = (x, y, s = 1) => group(
    shadow(0, 51, 62, 11, .13) +
    path('M-48-22L19-34L54-14L-12 0Z', '#D8C6DC') + path('M-48-22L-12 0V53L-48 32Z', '#9F8EAE') + path('M-12 0L54-14V39L-12 53Z', '#BDABC7') +
    path('M-51-32L18-44L58-22L-12-7Z', '#E6D7E5') + path('M-51-32L-12-7V3L-51-20Z', '#B8A3C5') + path('M-12-7L58-22V-11L-12 3Z', '#D1BDD5') +
    path('M-26-37L13-14L13 47L0 50V-11L-38-34Z', '#F7E5BA') +
    path('M-8-38C-46-76-46-28-8-38C21-76 45-37-8-38Z', 'none', '#F5E0AC', 9) +
    path('M-8-38L-21-19M-8-38L17-27', 'none', '#E3C895', 5), 'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const wallet = (x, y, s = 1) => group(
    shadow(6, 102, 141, 23, .18) +
    banknote(-13, -61, .98, -13, '100') + banknote(24, -51, .98, 2, '50') +
    path('M-119-20Q-122-40-100-39L93-17Q115-14 113 6L105 83Q104 99 84 96L-102 75Q-122 73-121 51Z', '#8F5942') +
    path('M-120-27Q-119-39-105-37L90-16Q104-15 102-1L94 78Q92 90 77 88L-108 67Q-123 65-122 49Z', url('leather')) +
    path('M-111-21L86 0L80 74L-110 54Z', 'none', '#E0AA76', 1.5, 'stroke-dasharray="3 4"') +
    path('M-121 8L96 33L92 78Q91 91 76 89L-108 68Q-122 65-122 51Z', '#B26E4C') +
    path('M-117 15L88 39', 'none', '#91583E', 2) +
    path('M-111 24L81 46L78 75L-110 54Z', 'none', '#D99A69', 1.3, 'stroke-dasharray="3 4"') +
    path('M62 11L114 17Q122 18 121 28L119 48Q118 57 108 56L59 50Z', '#8A563F') +
    path('M65 13L111 19Q118 20 117 28L115 45Q114 51 108 50L63 45Z', '#C8885B') +
    circle(99, 34, 8, '#B58A54') + circle(98, 32, 6.5, '#E5C189') + circle(97, 30, 2.2, '#F7DEAD') +
    path('M-119-24L-120 47', 'none', '#E6AD78', 2), 'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const receipt = (x, y, s = 1, angle = 0) => {
    const values = ['+100', '+50', '−30', '−10', '−20'];
    const rows = values.map((value, j) => rect(-29, -57 + j * 22, 23 + (j % 2) * 7, 3, '#D4C9B5', 1.5) + text(value, 34, -51 + j * 22, 11, j < 2 ? '#74906D' : '#B77A58', 'text-anchor="end"')).join('');
    return group(
      shadow(6, 90, 62, 10, .12) +
      path('M-47-96H43L49 89L40 83L32 90L24 84L15 91L6 84L-3 91L-12 85L-21 91L-30 84L-39 90Z', '#C5B79C', null, 0, 'transform="translate(4 4)" opacity=".55"') +
      path('M-47-96H43L49 89L40 83L32 90L24 84L15 91L6 84L-3 91L-12 85L-21 91L-30 84L-39 90Z', url('paper')) +
      rect(-29, -79, 45, 5, '#8F9B7E', 2) + rect(-29, -68, 61, 2, '#D7CCB7', 1) + rows +
      line(-29, 52, 34, 52, '#CFC2A8', 1) + rect(-29, 62, 22, 4, '#B4AA96', 2) + text(reveal ? '110' : '?', 34, 72, 18, '#556F55', 'text-anchor="end"') +
      path('M33-93L36-16', 'none', '#FFFFFF', 3, 'opacity=".55"'),
      'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  };

  const transitPass = (x, y, s = 1, angle = 0) => group(
    shadow(3, 44, 80, 10, .12) + rect(-73, -40, 146, 86, '#516E5D', 10) + rect(-73, -44, 146, 86, url('pass'), 10) +
    path('M-73 7L73-28V30Q73 42 61 42H-61Q-73 42-73 30Z', '#597D65', null, 0, 'opacity=".65"') +
    rect(-54, -28, 42, 51, '#EAF0D2', 8) + rect(-47, -21, 28, 19, '#859D7D', 4) + line(-33, -20, -33, -3, '#D3DFBD', 2) +
    circle(-44, 11, 3, '#819B7C') + circle(-23, 11, 3, '#819B7C') + path('M-43 22L-48 28M-24 22L-19 28', 'none', '#DDE6C6', 3) +
    rect(1, -24, 47, 4, '#D5E0BF', 2) + rect(1, -14, 30, 3, '#B2C7A2', 1.5) + text('30', 50, 26, 24, '#EDF1D7', 'text-anchor="end"') +
    path('M54-26Q64-18 54-10M58-30Q74-18 58-6', 'none', '#C4D5AE', 1.6),
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');

  const snack = (x, y, s = 1) => group(
    shadow(7, 77, 90, 17, .14) +
    path('M21-88L70-96L91-72L43-61Z', '#F9E6BE') + path('M21-88L43-61V58L21 38Z', '#CD865A') +
    path('M43-61L91-72V47L43 58Z', url('juice')) + path('M28-102L70-109L70-96L21-88Z', '#F1C895') +
    path('M69-107V-141L83-155', 'none', '#EFE5C8', 7) + path('M69-107V-141L83-155', 'none', '#B59EAF', 2) +
    path('M46-44L88-54V-34L46-23Z', '#F8DDAF') + ellipse(67, -1, 16, 20, '#E8A15C') + ellipse(64, -5, 13, 17, '#F9C76F') +
    path('M64-22Q72-34 79-29Q75-20 64-22Z', '#658661') +
    path('M-77 43Q-73-2-44-13Q-18-22 8 10L24 45L-21 65Z', '#B87945') +
    path('M-72 39Q-66-2-42-8Q-15-13 9 18L19 42L-21 57Z', url('bread')) +
    path('M-56-1L-43 36M-34-6L-23 42M-12 3L-4 40', 'none', '#E0A25A', 5) +
    path('M-83 35L-37 47L4 30L29 57L-18 86L-73 64Z', '#F2E0B9') + path('M-83 35L-73 64L-18 86L-23 59Z', '#D9C39D') +
    path('M-37 47L-23 59L-18 86M-73 45L-37 56', 'none', '#FFF1CF', 2), 'translate(' + x + ' ' + y + ') scale(' + s + ')');

  const calendar = (x, y, s = 1) => {
    let weeks = '';
    for (let i = 0; i < 4; i++) {
      const xx = -92 + i * 48;
      weeks += rect(xx, -7, 40, 66, '#F1EEE0', 7) + circle(xx + 20, 10, 9, i === 0 ? '#99AD89' : '#D9DCC6') +
        text(String(i + 1), xx + 20, 14, 11, i === 0 ? '#FFF9E9' : '#8B9980', 'text-anchor="middle"') +
        text(reveal ? '40' : '?', xx + 20, 43, 19, '#637B5E', 'text-anchor="middle"') + rect(xx + 10, 51, 20, 2, '#D8DCC8', 1);
    }
    return group(
      path('M-105-59L100-59L110 77L-95 77Z', '#D6C7AE') +
      rect(-105, -66, 210, 135, '#FFFAEB', 12) + path('M-105-54Q-105-66-93-66H93Q105-66 105-54V-29H-105Z', '#ACA0BA') +
      rect(-81, -76, 10, 29, '#7F7C72', 5) + rect(70, -76, 10, 29, '#7F7C72', 5) +
      line(-78, -70, -78, -53, '#D3D0C0', 3) + line(73, -70, 73, -53, '#D3D0C0', 3) +
      text('4', -81, -37, 19, '#FFFAEE') + rect(-61, -49, 58, 4, '#E8E1EC', 2) + rect(-61, -41, 37, 3, '#D6CCDE', 1.5) +
      weeks, 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };

  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" fill="none" role="img" aria-label="' + descriptions[index] + '" preserveAspectRatio="xMidYMid meet">',
    '<defs>',
    '<linearGradient id="' + prefix + '-wall" x1="110" y1="20" x2="820" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF5DD"/><stop offset="1" stop-color="#E9D9BE"/></linearGradient>',
    '<linearGradient id="' + prefix + '-alcove" x1="200" y1="60" x2="740" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#E8E6CB"/><stop offset="1" stop-color="#D7DCC1"/></linearGradient>',
    '<linearGradient id="' + prefix + '-wood" x1="260" y1="294" x2="560" y2="424" gradientUnits="userSpaceOnUse"><stop stop-color="#E7C8A1"/><stop offset=".5" stop-color="#D8B387"/><stop offset="1" stop-color="#C6986F"/></linearGradient>',
    '<linearGradient id="' + prefix + '-woodEdge" x1="95" y1="360" x2="870" y2="420" gradientUnits="userSpaceOnUse"><stop stop-color="#B6845C"/><stop offset=".4" stop-color="#C79A71"/><stop offset="1" stop-color="#A87852"/></linearGradient>',
    '<linearGradient id="' + prefix + '-leather" x1="-110" y1="-32" x2="91" y2="86" gradientUnits="userSpaceOnUse"><stop stop-color="#DBA06C"/><stop offset="1" stop-color="#B3704C"/></linearGradient>',
    '<linearGradient id="' + prefix + '-paper" x1="-40" y1="-80" x2="50" y2="95" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFF7"/><stop offset="1" stop-color="#F1E8CE"/></linearGradient>',
    '<linearGradient id="' + prefix + '-pot" x1="-29" y1="-35" x2="24" y2="5" gradientUnits="userSpaceOnUse"><stop stop-color="#D58D65"/><stop offset="1" stop-color="#AE6E4F"/></linearGradient>',
    '<linearGradient id="' + prefix + '-stand" x1="-6" y1="0" x2="13" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#D6C9A9"/><stop offset=".5" stop-color="#AFA68D"/><stop offset="1" stop-color="#8F8A75"/></linearGradient>',
    '<linearGradient id="' + prefix + '-headband" x1="-75" y1="-85" x2="75" y2="24" gradientUnits="userSpaceOnUse"><stop stop-color="#A8B79C"/><stop offset=".45" stop-color="#8EA48A"/><stop offset="1" stop-color="#66856E"/></linearGradient>',
    '<linearGradient id="' + prefix + '-earcup" x1="-90" y1="20" x2="85" y2="110" gradientUnits="userSpaceOnUse"><stop stop-color="#B7C4A5"/><stop offset=".5" stop-color="#94AC8C"/><stop offset="1" stop-color="#69876D"/></linearGradient>',
    '<linearGradient id="' + prefix + '-controller" x1="-75" y1="-35" x2="65" y2="60" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFCF1"/><stop offset=".55" stop-color="#F2E9D5"/><stop offset="1" stop-color="#D6CCB5"/></linearGradient>',
    '<linearGradient id="' + prefix + '-console" x1="-57" y1="-50" x2="31" y2="75" gradientUnits="userSpaceOnUse"><stop stop-color="#859982"/><stop offset="1" stop-color="#4E6955"/></linearGradient>',
    '<linearGradient id="' + prefix + '-glass" x1="-60" y1="0" x2="60" y2="80" gradientUnits="userSpaceOnUse"><stop stop-color="#E9EFD4" stop-opacity=".25"/><stop offset=".45" stop-color="#DAE8C2" stop-opacity=".12"/><stop offset="1" stop-color="#9FB48F" stop-opacity=".5"/></linearGradient>',
    '<linearGradient id="' + prefix + '-glassFront" x1="-68" y1="0" x2="68" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF" stop-opacity=".3"/><stop offset=".25" stop-color="#FFFFFF" stop-opacity=".06"/><stop offset=".75" stop-color="#E4EBC9" stop-opacity=".05"/><stop offset="1" stop-color="#768C6B" stop-opacity=".25"/></linearGradient>',
    '<linearGradient id="' + prefix + '-jarLid" x1="-50" y1="-70" x2="50" y2="-59" gradientUnits="userSpaceOnUse"><stop stop-color="#C6AB7A"/><stop offset=".5" stop-color="#DDC69B"/><stop offset="1" stop-color="#A68E62"/></linearGradient>',
    '<linearGradient id="' + prefix + '-pass" x1="-50" y1="-40" x2="50" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#91AA85"/><stop offset="1" stop-color="#6E9071"/></linearGradient>',
    '<linearGradient id="' + prefix + '-juice" x1="43" y1="-50" x2="91" y2="50" gradientUnits="userSpaceOnUse"><stop stop-color="#F1BE80"/><stop offset="1" stop-color="#E29B60"/></linearGradient>',
    '<linearGradient id="' + prefix + '-bread" x1="-63" y1="-10" x2="13" y2="50" gradientUnits="userSpaceOnUse"><stop stop-color="#F6D093"/><stop offset=".6" stop-color="#DFA15C"/><stop offset="1" stop-color="#C28746"/></linearGradient>',
    '<filter id="' + prefix + '-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>',
    '</defs>',
    // The room fills its host window. The host provides the outer architecture.
    rect(0, 0, 960, 540, url('wall')),
    path('M791 0H960V479L791 393Z', '#DCCBB2'),
    path('M0 431L791 393L960 479V540H0Z', '#CDB395'),
    path('M0 425L791 387L960 473', 'none', '#F5E7CD', 9),
    line(792, 0, 792, 386, '#C7B79E', 1.5),
    // A broad recessed arch gives the illustrations a warm, architectural setting.
    path('M106 389V132Q106 32 210 32H670Q773 32 773 132V389Z', '#CDBF9F', null, 0, 'opacity=".35"'),
    path('M120 385V134Q120 45 212 45H670Q760 45 760 134V385Z', url('alcove')),
    path('M126 156V134Q126 53 212 53H665', 'none', '#F5EFD6', 4),
    path('M46 0H196L517 393L321 407Z', '#FFFBE8', null, 0, 'opacity=".24"'),
    // Subtle floor detail and the desk's independent, full-depth furniture.
    path('M92 495L656 458L843 529H168Z', '#DCC6A8', null, 0, 'opacity=".6"'),
    line(80, 484, 666, 450, '#B79A7B', 1, 'opacity=".3"'),
    shadow(492, 486, 335, 30, .11),
    path('M151 375L178 382L178 511L155 513Z', '#9C7654'),
    path('M178 382L195 374L195 503L178 511Z', '#B8926D'),
    path('M755 350L780 358L780 476L756 478Z', '#956E4E'),
    path('M780 358L797 350L797 468L780 476Z', '#BA936B'),
    path('M219 408L268 407L268 519L242 526L219 513Z', '#AF835B'),
    path('M242 421L268 414V519L242 526Z', '#C3996E'),
    path('M108 336L739 286Q750 285 759 292L873 350Q884 358 872 369L243 421Q225 423 211 414L99 354Q88 346 108 336Z', url('wood')),
    path('M98 351L215 413Q227 422 243 421L872 369V386L242 440Q225 442 211 432L98 370Z', url('woodEdge')),
    path('M111 344L224 405Q233 411 245 410L862 359', 'none', '#F4D6AD', 2.5, 'opacity=".75"'),
    path('M268 431L715 393V417L269 455Z', '#B68B62'),
    line(292, 433, 687, 400, '#CAA27A', 1.5),
    path('M468 426L514 422', 'none', '#8D7355', 4),
    path('M470 424L512 420', 'none', '#E3C29C', 2),
    // Quiet shelves and a few material details make a room, without crowding the lesson.
    path('M165 160L280 151L292 158L177 169Z', '#EAD4AE'),
    path('M177 169L292 158V167L177 178Z', '#B89B74'),
    path('M184 177V196M275 169V187', 'none', '#A58D6B', 4),
    rect(191, 111, 21, 47, '#B7A7BE', 3, 'transform="rotate(-5 191 158)"'),
    rect(214, 118, 16, 39, '#D7BA8D', 2),
    rect(232, 105, 23, 51, '#859B7D', 3),
    line(235, 113, 250, 113, '#BFC8A7', 2),
    line(218, 147, 226, 147, '#E9D4AD', 2),
    plant(827, 450, .7)
  ];

  if (index === 0) {
    out.push(
      // Incoming money is physically separate from the three purchases.
      gift(208, 274, .9),
      banknote(294, 251, .6, -10, '20'),
      controller(677, 244, .72, 9),
      wallet(421, 304, 1.02),
      receipt(584, 294, .91, 7),
      transitPass(254, 367, .86, -10),
      snack(706, 322, .82),
      coinStack(357, 398, 3, .64),
      coin(392, 410, .65),
      line(320, 439, 414, 431, '#E0BB90', 1, 'opacity=".6"')
    );
  } else if (index === 1) {
    out.push(
      // The gaming purchase and the longer-term goal occupy two clear sides of the desk.
      console(263, 257, 1),
      headphones(669, 196, 1.12),
      savingsJar(505, 319, .84, false),
      controller(317, 351, .92, -7),
      group(
        shadow(0, 25, 52, 8, .10) + path('M-45-24H39L48 25H-42Z', '#EAD9AD') + path('M-48-30H37L45 18H-45Z', '#FFF3D2') +
        rect(-33, -17, 22, 3, '#D6BC86', 1.5) + text('90', 4, 9, 25, '#8A805D', 'text-anchor="middle"'),
        'translate(154 346) rotate(-8)'),
      group(
        path('M-30-17L22-21L35-9L28 22L-27 25Z', '#F5DFBB') + circle(-20, -10, 3, '#C2A581') +
        line(-20, -10, -48, -34, '#AFA18A', 1.2) + text('60', 3, 11, 20, '#A26D51', 'text-anchor="middle"'),
        'translate(368 278) rotate(-7)'),
      coinStack(560, 403, 2, .62)
    );
  } else {
    out.push(
      // Same headphones as lesson 2, now the clear hero of a concrete four-week plan.
      calendar(652, 159, .96),
      headphones(359, 193, 1.2),
      savingsJar(650, 331, 1.04, true),
      group(
        shadow(0, 34, 105, 10, .10) + path('M-102-24L78-36L109 23L-75 40Z', '#B4A1BE') +
        path('M-102-29L78-41L108 18L-76 35Z', '#D5C9DB') + path('M-91-24L73-35L98 14L-72 29Z', '#FCF7E8') +
        path('M-68-25L-47 24', 'none', '#DAD1B7', 1.4) +
        [0, 1, 2, 3].map(j => circle(-39 + j * 31, -9 - j * 2, 8, '#E2E6CF') + text(reveal ? '40' : '?', -39 + j * 31, 8 - j * 2, 10, '#7F9272', 'text-anchor="middle"')).join('') +
        line(-32, 20, 76, 12, '#C4D0AE', 2),
        'translate(473 398) rotate(-4)'),
      coinStack(743, 396, 3, .7),
      coin(786, 410, .68),
      group(
        path('M-7-39L4-43L14 34L5 38Z', '#9D8FAE') + path('M4-43L9-39L18 33L14 34Z', '#BDB0CA') + path('M5 38L14 34L11 48Z', '#D9BD8F') + path('M10 44L11 48L8 45Z', '#5B6250'),
        'translate(593 401) rotate(37)')
    );
  }
  out.push('</svg>');
  return out.join('');
}
