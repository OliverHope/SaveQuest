/* Original local editorial object dioramas. No external images or answer labels. */
let saveQuestPortfolioArtSerial = 0;
function renderPortfolioLessonArt(lessonIndex, status) {
  const index = Math.max(0, Math.min(2, Number.isFinite(Number(lessonIndex)) ? Math.floor(Number(lessonIndex)) : 0));
  const p = 'sq-portfolio-art-' + index + '-' + (++saveQuestPortfolioArtSerial);
  const u = name => 'url(#' + p + '-' + name + ')';
  const path = (d, fill, stroke, width = 1, extra = '') => '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"' : '') + ' ' + extra + '/>';
  const rect = (x, y, w, h, fill, r = 0, extra = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + extra + '/>';
  const ellipse = (x, y, rx, ry, fill, extra = '') => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + extra + '/>';
  const circle = (x, y, r, fill, extra = '') => ellipse(x, y, r, r, fill, extra);
  const line = (x1, y1, x2, y2, stroke, width = 1, extra = '') => path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, 'none', stroke, width, extra);
  const g = (content, transform = '') => '<g transform="' + transform + '">' + content + '</g>';
  const shadow = (x, y, rx, ry, opacity = .16) => ellipse(x, y, rx, ry, '#4D5543', 'opacity="' + opacity + '" filter="' + u('blur') + '"');
  const coin = (x, y, s = 1) => g(rect(-20, -3, 40, 8, '#B5863F', 3) + ellipse(0, -4, 20, 7, '#DDB564') + ellipse(0, -5, 15, 4.7, '#F5D896') + ellipse(0, -5, 10.5, 2.8, '#E7C47E') + line(-13, 0, -13, 3, '#C99B4F') + line(11, 0, 11, 3, '#E7C47E'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const stack = (x, y, n, s = 1) => Array.from({ length: n }, (_, j) => coin(x, y - j * 7 * s, s)).join('');
  const plant = (x, y, s = 1) => g(shadow(0, 7, 37, 8, .13) + path('M0-29C-9-67-2-104 9-132M1-54C-17-66-34-72-38-88M3-76C23-82 40-96 44-111', 'none', '#5C7A58', 3) + path('M8-118C-14-144-22-125-8-109L4-97Z', '#8DA379') + path('M8-116C14-151 39-147 30-125L8-108Z', '#A8B88A') + path('M-3-69C-47-92-51-70-29-59L1-53Z', '#789871') + path('M13-82C31-122 58-112 44-91L12-76Z', '#789871') + path('M-32-82C-54-110-35-124-22-105L-8-76Z', '#9BAE82') + path('M-29-34H30L24-1Q0 11-23 0Z', u('pot')) + ellipse(0, -34, 30, 8, '#E6B28A') + ellipse(0, -35, 23, 5, '#8D6550') + line(-20, -26, -16, -3, '#E6B28A', 2), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const building = (x, y, hue, type = 0, s = 1) => {
    const colors = [hue, '#F1DDB8', '#B4C4A0', '#C9B6CD'];
    let windows = '';
    for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) windows += rect(-25 + k * 28, -45 + j * 22, 14, 13, '#F4E9CD', 2) + line(-19 + k * 28, -43 + j * 22, -19 + k * 28, -34 + j * 22, '#D3D7BB', 1);
    const emblem = type === 0 ? path('M-11-62Q-24-81-10-86Q-4-89 0-80Q5-90 13-84Q23-78 10-63Z', '#9EAF84') : type === 1 ? path('M-17-83H17V-65H-17ZM-12-65L-18-57M12-65L18-57', '#7F9E8A', '#7F9E8A', 3) : type === 2 ? path('M0-86V-60M-13-77Q0-91 13-77M-21-83Q0-106 21-83', 'none', '#A597B1', 4) : path('M-21-80Q-17-91-8-86L8-86Q17-91 21-80L26-61Q25-52 15-61L8-68H-8L-15-61Q-25-52-26-61Z', '#9A8AA6') + line(-16, -77, -5, -77, '#E7DEEC', 2) + line(-10.5, -82, -10.5, -72, '#E7DEEC', 2) + circle(13, -77, 2, '#E7DEEC');
    return g(shadow(0, 43, 48, 9, .14) + path('M-41-57L27-63L44-50V36L-27 44L-41 34Z', '#9C8D78') + path('M-39-61L29-67L43-56L-26-49Z', '#F6E8CA') + path('M-39-61L-26-49V43L-39 33Z', '#BCA485') + path('M-26-49L43-56V35L-26 43Z', colors[0]) + g(windows, 'translate(9 1) scale(.8)') + rect(-4, 21, 17, 18, '#7C8976', 2) + g(emblem, 'translate(7 5) scale(.72)'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };
  const basket = (x, y, s = 1) => {
    let weave = '';
    for (let j = 0; j < 6; j++) weave += path('M' + (-137 + j * 48) + ' 4L' + (-107 + j * 39) + ' 93', 'none', '#BA8E61', 5);
    for (let j = 0; j < 5; j++) weave += path('M' + (-135 + j * 7) + ' ' + (15 + j * 16) + 'Q0 ' + (46 + j * 15) + ' ' + (135 - j * 7) + ' ' + (15 + j * 16), 'none', '#DDB484', 5);
    return g(shadow(0, 106, 155, 20, .17) + path('M-141-7Q-145-90-80-125Q0-161 81-125Q143-90 141-7', 'none', '#AE8057', 14) + path('M-139-9Q-140-88-78-119Q0-152 78-119Q139-86 139-9', 'none', '#E4C295', 6) + ellipse(0, -4, 148, 42, '#AC8159') + ellipse(0, -8, 139, 34, '#D8BC91') + path('M-145-8L-111 91Q0 129 111 91L145-8Q0 43-145-8Z', u('basket')) + weave + path('M-145-8Q0 43 145-8', 'none', '#F0CCA0', 13) + path('M-145-7Q0 45 145-7', 'none', '#A77952', 2) + path('M-111 91Q0 129 111 91', 'none', '#A77952', 4), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };
  const note = (x, y, s = 1, angle = 0) => g(rect(-60, -29, 120, 58, '#A6BC9D', 6) + rect(-54, -23, 108, 46, '#CCDCB9', 4) + ellipse(0, 0, 20, 19, '#AEC79C') + ellipse(0, 0, 13, 14, '#DFE9C9') + line(-43, -11, -25, -11, '#97B488', 3) + line(26, 11, 43, 11, '#97B488', 3), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const wallet = (x, y, s = 1) => g(shadow(3, 68, 96, 17, .17) + note(-5, -43, .9, -12) + note(10, -38, .82, 5) + path('M-91-20Q-94-35-75-32L77-15Q91-13 89 2L83 62Q81 76 64 72L-78 55Q-94 53-93 37Z', u('leather')) + path('M-93 2L84 25L81 62Q79 75 64 72L-78 55Q-94 53-93 37Z', '#B26E4C') + path('M-85 13L73 33L70 61L-84 43Z', 'none', '#E0AA76', 1.5, 'stroke-dasharray="3 4"') + path('M46 9L92 15Q98 16 97 25L96 42Q95 48 88 47L44 41Z', '#C8885B') + circle(81, 28, 6, '#E5C189') + circle(80, 26, 2, '#F7DEAD'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const calendar = (x, y, s = 1) => {
    let cells = ''; for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) cells += rect(-56 + k * 31, -8 + j * 26, 18, 14, '#CFD6B8', 3);
    return g(shadow(2, 84, 86, 13, .12) + path('M-76-65H70L81 80H-68Z', '#D4BE9F') + rect(-77, -70, 154, 143, '#FFF9E8', 10) + path('M-77-60Q-77-70-67-70H67Q77-70 77-60V-29H-77Z', '#A89AB6') + rect(-55, -81, 9, 29, '#817E71', 4) + rect(46, -81, 9, 29, '#817E71', 4) + line(-51, -75, -51, -59, '#CECBBB', 2) + line(50, -75, 50, -59, '#CECBBB', 2) + cells + rect(-56, 49, 60, 3, '#DCCFB3', 1) + rect(-56, 58, 83, 3, '#E8DFC8', 1), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };
  const folder = (x, y, s = 1, angle = 0, color = '#91A58C') => g(shadow(2, 88, 98, 14, .13) + path('M-83-70H-26L-13-84H73Q86-84 86-70V69Q86 82 73 82H-72Q-86 82-86 68V-57Z', '#6D856D') + rect(-76, -73, 147, 147, '#FFF9E6', 5) + rect(-62, -60, 118, 131, '#EDE9D6', 3) + rect(-57, -55, 107, 126, '#FFFCEF', 3) + path('M-86-39Q-86-50-74-50H74Q86-50 86-38V76Q86 88 74 88H-74Q-86 88-86 76Z', color) + path('M-76-41H74V74Q74 80 67 80H-70Q-76 80-76 73Z', 'none', '#CBDBB6', 1.5, 'stroke-dasharray="3 4"') + rect(-48, -12, 96, 58, '#F4EBD5', 5) + circle(0, 15, 18, '#D3DDC0') + path('M-12 17L0 5L12 17M-8 14V27H8V14', 'none', '#829777', 3), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const pencil = (x, y, angle = 0) => g(path('M-5-70H5V59L0 77L-5 59Z', '#B5A2BD') + path('M1-70H5V59L1 66Z', '#8F7C9B') + path('M-5 59H5L0 77Z', '#E6C795') + path('M-2 71L0 77L2 71Z', '#56624D') + rect(-5, -77, 10, 9, '#D6B6A3', 2) + rect(-5, -69, 10, 8, '#B9A88A'), 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
  const descriptions = [
    'A warm wooden desk holds a wicker basket with miniature businesses, a separate company model and investment papers.',
    'A warm planning desk with a wallet, a calendar, goal folders and coins. The objects represent different tasks for money.',
    'A quiet portfolio review desk with an open planning book, a magnifying glass, investment folders and contribution envelopes.'
  ];
  const out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" fill="none" role="img" aria-label="' + descriptions[index] + '" preserveAspectRatio="xMidYMid meet"><defs>',
    '<linearGradient id="' + p + '-wall" x1="110" y1="20" x2="820" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF5DD"/><stop offset="1" stop-color="#E9D9BE"/></linearGradient>',
    '<linearGradient id="' + p + '-alcove" x1="200" y1="60" x2="740" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#E8E6CB"/><stop offset="1" stop-color="#D7DCC1"/></linearGradient>',
    '<linearGradient id="' + p + '-wood" x1="260" y1="294" x2="560" y2="424" gradientUnits="userSpaceOnUse"><stop stop-color="#E7C8A1"/><stop offset=".5" stop-color="#D8B387"/><stop offset="1" stop-color="#C6986F"/></linearGradient>',
    '<linearGradient id="' + p + '-edge" x1="95" y1="360" x2="870" y2="420" gradientUnits="userSpaceOnUse"><stop stop-color="#B6845C"/><stop offset=".4" stop-color="#C79A71"/><stop offset="1" stop-color="#A87852"/></linearGradient>',
    '<linearGradient id="' + p + '-basket" x1="-145" y1="0" x2="145" y2="100" gradientUnits="userSpaceOnUse"><stop stop-color="#D7B083"/><stop offset=".5" stop-color="#C89C6C"/><stop offset="1" stop-color="#AE7E52"/></linearGradient>',
    '<linearGradient id="' + p + '-leather" x1="-110" y1="-32" x2="91" y2="86" gradientUnits="userSpaceOnUse"><stop stop-color="#DBA06C"/><stop offset="1" stop-color="#B3704C"/></linearGradient>',
    '<linearGradient id="' + p + '-pot" x1="-29" y1="-35" x2="24" y2="5" gradientUnits="userSpaceOnUse"><stop stop-color="#D58D65"/><stop offset="1" stop-color="#AE6E4F"/></linearGradient>',
    '<filter id="' + p + '-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="5"/></filter></defs>',
    rect(0, 0, 960, 540, u('wall')), path('M791 0H960V479L791 393Z', '#DCCBB2'), path('M0 431L791 393L960 479V540H0Z', '#CDB395'), path('M0 425L791 387L960 473', 'none', '#F5E7CD', 9), line(792, 0, 792, 386, '#C7B79E', 1.5),
    path('M106 389V132Q106 32 210 32H670Q773 32 773 132V389Z', '#CDBF9F', null, 0, 'opacity=".35"'), path('M120 385V134Q120 45 212 45H670Q760 45 760 134V385Z', u('alcove')), path('M126 156V134Q126 53 212 53H665', 'none', '#F5EFD6', 4), path('M46 0H196L517 393L321 407Z', '#FFFBE8', null, 0, 'opacity=".24"'),
    path('M92 495L656 458L843 529H168Z', '#DCC6A8', null, 0, 'opacity=".6"'), shadow(492, 486, 335, 30, .11), path('M151 375L178 382L178 511L155 513Z', '#9C7654'), path('M178 382L195 374L195 503L178 511Z', '#B8926D'), path('M755 350L780 358L780 476L756 478Z', '#956E4E'), path('M780 358L797 350L797 468L780 476Z', '#BA936B'), path('M219 408L268 407L268 519L242 526L219 513Z', '#AF835B'), path('M242 421L268 414V519L242 526Z', '#C3996E'),
    path('M108 336L739 286Q750 285 759 292L873 350Q884 358 872 369L243 421Q225 423 211 414L99 354Q88 346 108 336Z', u('wood')), path('M98 351L215 413Q227 422 243 421L872 369V386L242 440Q225 442 211 432L98 370Z', u('edge')), path('M111 344L224 405Q233 411 245 410L862 359', 'none', '#F4D6AD', 2.5, 'opacity=".75"'), path('M268 431L715 393V417L269 455Z', '#B68B62'), line(292, 433, 687, 400, '#CAA27A', 1.5), path('M468 426L514 422', 'none', '#8D7355', 4),
    path('M165 160L280 151L292 158L177 169Z', '#EAD4AE'), path('M177 169L292 158V167L177 178Z', '#B89B74'), path('M184 177V196M275 169V187', 'none', '#A58D6B', 4), rect(191, 111, 21, 47, '#B7A7BE', 3, 'transform="rotate(-5 191 158)"'), rect(214, 118, 16, 39, '#D7BA8D', 2), rect(232, 105, 23, 51, '#859B7D', 3), line(235, 113, 250, 113, '#BFC8A7', 2), plant(827, 450, .7)
  ];
  if (index === 0) out.push(
    // Miniatures nest in a basket, without numerical results or risk rankings.
    folder(684, 271, .82, 8, '#AC9AB8'),
    building(252, 291, '#A3B994', 0, 1.25),
    basket(483, 285, 1.09),
    building(424, 255, '#A4B795', 0, .87), building(484, 225, '#C8B2CC', 2, .82), building(550, 262, '#D8AD7B', 1, .9), building(483, 290, '#A899B7', 3, .92),
    // Basket front sits in front of the miniatures for physical depth.
    g(path('M-145-8L-111 91Q0 129 111 91L145-8Q0 43-145-8Z', u('basket')) + Array.from({ length: 5 }, (_, j) => path('M' + (-135 + j * 7) + ' ' + (15 + j * 16) + 'Q0 ' + (46 + j * 15) + ' ' + (135 - j * 7) + ' ' + (15 + j * 16), 'none', '#DDB484', 5)).join('') + Array.from({ length: 6 }, (_, j) => line(-137 + j * 48, 4, -107 + j * 39, 93, '#BA8E61', 4)).join('') + path('M-145-8Q0 43 145-8', 'none', '#F0CCA0', 13), 'translate(483 285) scale(1.09)'),
    stack(679, 391, 3, .85), coin(722, 401, .72), pencil(292, 376, 64)
  );
  else if (index === 1) out.push(
    calendar(672, 182, .95),
    folder(469, 266, .95, -7, '#91A58C'),
    wallet(277, 321, 1.04),
    g(shadow(0, 35, 87, 12, .13) + path('M-73-27H71L84 23L-59 44Z', '#B6A1BD') + path('M-73-32H71L84 17L-59 38Z', '#D4C5DA') + path('M-63-26H62L73 13L-54 31Z', '#FFFAE9') + line(-41, -11, 45, -11, '#C7D0AD', 3) + line(-35, 1, 21, 1, '#DDD7C4', 2) + line(-30, 11, 48, 11, '#DDD7C4', 2), 'translate(650 347) rotate(5)'),
    stack(493, 397, 4, .75), stack(542, 398, 2, .75), coin(581, 408, .66), pencil(741, 354, 28)
  );
  else out.push(
    folder(282, 274, .94, -9, '#9EAD91'),
    g(shadow(0, 91, 156, 20, .14) + path('M-145-74Q-73-90 0-66Q74-90 145-74V84Q75 72 0 97Q-75 72-145 84Z', '#9C8EA9') + path('M-137-81Q-67-95 0-71Q68-95 137-81V74Q65 62 0 89Q-65 62-137 74Z', '#F2E6CD') + path('M-131-86Q-65-100 0-75Q65-100 131-86V67Q65 55 0 82Q-65 55-131 67Z', '#FFFBEA') + line(0, -75, 0, 82, '#D2C3A8', 2) + Array.from({ length: 6 }, (_, j) => line(-111, -46 + j * 16, -25, -40 + j * 16, '#DDD8C4', 2)).join('') + circle(66, -22, 28, 'none', 'stroke="#CBD5B8" stroke-width="11"') + path('M66-50A28 28 0 0 1 92-12', 'none', '#B8A7C0', 11) + line(33, 25, 106, 25, '#E0D6BF', 2) + line(33, 39, 88, 39, '#E0D6BF', 2), 'translate(516 313) rotate(-5) scale(.91)'),
    g(shadow(2, 70, 54, 11, .13) + circle(0, -18, 43, '#B39B77') + circle(0, -20, 38, '#F0DDAB') + circle(0, -20, 31, '#E8EED7', 'fill-opacity=".6"') + path('M-15-42Q-35-23-18-3', 'none', '#FFFFFF', 5, 'opacity=".65"') + path('M25 14L64 57', 'none', '#7E917D', 17) + path('M25 14L64 57', 'none', '#AFC2A1', 10), 'translate(632 264) rotate(12)'),
    g(shadow(0, 36, 82, 13, .12) + path('M-70-24L62-34L79 24L-52 42Z', '#C5A276') + path('M-73-31L63-41L80 18L-54 36Z', '#EBD6AF') + path('M-73-31L4 5L63-41', 'none', '#B99D76', 2) + path('M-54 36L-2-5L80 18', 'none', '#CFB58B', 1.5) + circle(3, 3, 11, '#B2BE98') + path('M-1 0L6 0M3-4V4', 'none', '#F2EACF', 2), 'translate(737 370) rotate(7)'),
    stack(348, 388, 3, .75), coin(386, 401, .7), pencil(453, 416, 75)
  );
  if (status === 'completed') out.push(g(circle(0, 0, 21, '#E2E9CE') + path('M-10 0L-3 7L11-9', 'none', '#78976B', 4), 'translate(766 112)'));
  out.push('</svg>'); return out.join('');
}
