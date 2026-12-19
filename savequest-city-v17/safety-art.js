/* Original local safety dioramas. Fictional objects only; no personal data or quiz answers. */
let saveQuestSafetyArtSerial = 0;
function renderSafetyLessonArt(id, status) {
  const ids = ['flags', 'pause', 'security'];
  const index = Math.max(0, ids.indexOf(id));
  const p = 'sq-safety-art-' + index + '-' + (++saveQuestSafetyArtSerial);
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
  const note = (x, y, s = 1, angle = 0) => g(rect(-60, -29, 120, 58, '#A6BC9D', 6) + rect(-54, -23, 108, 46, '#CCDCB9', 4) + ellipse(0, 0, 20, 19, '#AEC79C') + ellipse(0, 0, 13, 14, '#DFE9C9') + line(-43, -11, -25, -11, '#97B488', 3) + line(26, 11, 43, 11, '#97B488', 3), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const pencil = (x, y, angle = 0) => g(path('M-5-70H5V59L0 77L-5 59Z', '#B5A2BD') + path('M1-70H5V59L1 66Z', '#8F7C9B') + path('M-5 59H5L0 77Z', '#E6C795') + path('M-2 71L0 77L2 71Z', '#56624D') + rect(-5, -77, 10, 9, '#D6B6A3', 2) + rect(-5, -69, 10, 8, '#B9A88A'), 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
  const descriptions = [
    'A warm wooden desk with a fictional offer on a small stand, an inspection magnifier and a mechanical timer.',
    'A warm desk with a fictional incoming call on a phone, a contact notebook, an address card and a small cup.',
    'A warm desk with a locked document case, an email envelope, a protective shield and a closed record folder.'
  ];
  const out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" fill="none" role="img" aria-label="' + descriptions[index] + '" preserveAspectRatio="xMidYMid meet"><defs>',
    '<linearGradient id="' + p + '-wall" x1="110" y1="20" x2="820" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF5DD"/><stop offset="1" stop-color="#E9D9BE"/></linearGradient>',
    '<linearGradient id="' + p + '-alcove" x1="200" y1="60" x2="740" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#E8E6CB"/><stop offset="1" stop-color="#D7DCC1"/></linearGradient>',
    '<linearGradient id="' + p + '-wood" x1="260" y1="294" x2="560" y2="424" gradientUnits="userSpaceOnUse"><stop stop-color="#E7C8A1"/><stop offset=".5" stop-color="#D8B387"/><stop offset="1" stop-color="#C6986F"/></linearGradient>',
    '<linearGradient id="' + p + '-edge" x1="95" y1="360" x2="870" y2="420" gradientUnits="userSpaceOnUse"><stop stop-color="#B6845C"/><stop offset=".4" stop-color="#C79A71"/><stop offset="1" stop-color="#A87852"/></linearGradient>',
    '<linearGradient id="' + p + '-basket" x1="-145" y1="0" x2="145" y2="100" gradientUnits="userSpaceOnUse"><stop stop-color="#D7B083"/><stop offset=".5" stop-color="#C89C6C"/><stop offset="1" stop-color="#AE7E52"/></linearGradient>',
    '<linearGradient id="' + p + '-leather" x1="-110" y1="-32" x2="91" y2="86" gradientUnits="userSpaceOnUse"><stop stop-color="#DBA06C"/><stop offset="1" stop-color="#B3704C"/></linearGradient>',
    '<linearGradient id="' + p + '-pot" x1="-29" y1="-35" x2="24" y2="5" gradientUnits="userSpaceOnUse"><stop stop-color="#D58D65"/><stop offset="1" stop-color="#AE6E4F"/></linearGradient>',
    '<linearGradient id="' + p + '-phone" x1="-80" y1="-120" x2="70" y2="130" gradientUnits="userSpaceOnUse"><stop stop-color="#7C8F7D"/><stop offset="1" stop-color="#3F594A"/></linearGradient>',
    '<linearGradient id="' + p + '-glass" x1="-50" y1="-90" x2="60" y2="100" gradientUnits="userSpaceOnUse"><stop stop-color="#EFF1D9"/><stop offset="1" stop-color="#B5C5A3"/></linearGradient>',
    '<linearGradient id="' + p + '-brass" x1="-60" y1="-50" x2="55" y2="60" gradientUnits="userSpaceOnUse"><stop stop-color="#F0D8A4"/><stop offset=".5" stop-color="#D2AC6C"/><stop offset="1" stop-color="#AF834B"/></linearGradient>',
    '<filter id="' + p + '-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="5"/></filter></defs>',
    rect(0, 0, 960, 540, u('wall')), path('M791 0H960V479L791 393Z', '#DCCBB2'), path('M0 431L791 393L960 479V540H0Z', '#CDB395'), path('M0 425L791 387L960 473', 'none', '#F5E7CD', 9), line(792, 0, 792, 386, '#C7B79E', 1.5),
    path('M106 389V132Q106 32 210 32H670Q773 32 773 132V389Z', '#CDBF9F', null, 0, 'opacity=".35"'), path('M120 385V134Q120 45 212 45H670Q760 45 760 134V385Z', u('alcove')), path('M126 156V134Q126 53 212 53H665', 'none', '#F5EFD6', 4), path('M46 0H196L517 393L321 407Z', '#FFFBE8', null, 0, 'opacity=".24"'),
    path('M92 495L656 458L843 529H168Z', '#DCC6A8', null, 0, 'opacity=".6"'), shadow(492, 486, 335, 30, .11), path('M151 375L178 382L178 511L155 513Z', '#9C7654'), path('M178 382L195 374L195 503L178 511Z', '#B8926D'), path('M755 350L780 358L780 476L756 478Z', '#956E4E'), path('M780 358L797 350L797 468L780 476Z', '#BA936B'), path('M219 408L268 407L268 519L242 526L219 513Z', '#AF835B'), path('M242 421L268 414V519L242 526Z', '#C3996E'),
    path('M108 336L739 286Q750 285 759 292L873 350Q884 358 872 369L243 421Q225 423 211 414L99 354Q88 346 108 336Z', u('wood')), path('M98 351L215 413Q227 422 243 421L872 369V386L242 440Q225 442 211 432L98 370Z', u('edge')), path('M111 344L224 405Q233 411 245 410L862 359', 'none', '#F4D6AD', 2.5, 'opacity=".75"'), path('M268 431L715 393V417L269 455Z', '#B68B62'), line(292, 433, 687, 400, '#CAA27A', 1.5), path('M468 426L514 422', 'none', '#8D7355', 4),
    path('M165 160L280 151L292 158L177 169Z', '#EAD4AE'), path('M177 169L292 158V167L177 178Z', '#B89B74'), path('M184 177V196M275 169V187', 'none', '#A58D6B', 4), rect(191, 111, 21, 47, '#B7A7BE', 3, 'transform="rotate(-5 191 158)"'), rect(214, 118, 16, 39, '#D7BA8D', 2), rect(232, 105, 23, 51, '#859B7D', 3), line(235, 113, 250, 113, '#BFC8A7', 2), plant(827, 450, .7)
  ];
  const label = (value, x, y, size = 10, color = '#6C7A62') => '<text x="' + x + '" y="' + y + '" font-family="Arial,sans-serif" font-size="' + size + '" font-weight="700" letter-spacing="1.6" fill="' + color + '" text-anchor="middle">' + value + '</text>';
  const loupe = (x, y, s = 1, angle = 0) => g(shadow(3, 68, 61, 11, .13) + circle(0, -20, 45, '#A78B65') + circle(0, -23, 41, u('brass')) + circle(0, -23, 34, '#E7EED4', 'fill-opacity=".65"') + circle(0, -23, 31, 'none', 'stroke="#FBF8DB" stroke-width="1.8"') + path('M-16-48Q-37-29-20-10', 'none', '#FFFFFF', 5, 'opacity=".65"') + path('M27 12L70 60', 'none', '#778F79', 18) + path('M27 12L70 60', 'none', '#A9BE9E', 11) + line(31, 16, 61, 49, '#C7D5B6', 2), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const timer = (x, y, s = 1) => {
    let ticks = '';
    for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; ticks += line(Math.sin(a) * 47, -10 - Math.cos(a) * 47, Math.sin(a) * 53, -10 - Math.cos(a) * 53, '#A49375', 2); }
    return g(shadow(0, 88, 85, 16, .15) + path('M-45 47L-53 77M45 47L53 77', 'none', '#AA865B', 10) + rect(-10, -95, 20, 22, '#B89B70', 5) + rect(-27, -105, 54, 15, '#E3C38E', 6) + rect(-20, -103, 39, 5, '#F5DEAE', 2) + ellipse(4, -7, 77, 78, '#AE8A5E') + circle(0, -13, 75, u('brass')) + circle(0, -13, 64, '#F6EDD1') + circle(0, -13, 58, '#FFF9E5') + ticks + path('M0-12L-17-44M0-12L25-1', 'none', '#7F8F76', 5) + circle(0, -12, 6, '#B99A68') + circle(-1, -14, 3, '#EFD7A4') + path('M-48-53Q-62-38-61-21', 'none', '#FFFFFF', 5, 'opacity=".65"'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };
  const offer = (x, y, s = 1) => g(shadow(0, 147, 122, 18, .16) + path('M-66 52L-81 144M67 52L85 139', 'none', '#A78660', 10) + path('M-63 54L-76 143M69 56L81 137', 'none', '#D6B58B', 5) + path('M-94-115H83Q95-115 95-102V107H-94Z', '#B4A3BE') + rect(-101, -123, 194, 225, '#D4C5DA', 10) + path('M-88-111H49L79-80V91H-88Z', '#FFFAE9') + path('M49-111L79-80H49Z', '#E9DEC7') + rect(-70, -93, 88, 6, '#C3CFAD', 3) + label('EXAMPLE', -5, -63, 10, '#7C8770') + circle(-4, -8, 39, '#DFE6C9') + circle(-4, -8, 31, 'none', 'stroke="#F6F1D9" stroke-width="3"') + path('M-9-24H-1Q13-24 13-14Q13-4-1-4H-9M-2-29V15M-14 3H4Q18 3 18-7', 'none', '#9CAF8A', 4) + rect(-62, 49, 114, 4, '#D8CBB4', 2) + rect(-62, 61, 83, 4, '#E2D6C1', 2) + rect(-62, 73, 99, 4, '#E2D6C1', 2) + path('M-100 101H93L103 113H-104Z', '#AD966F') + line(-88, 109, 90, 109, '#E6C99C', 3), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const phone = (x, y, s = 1, angle = 0) => g(shadow(8, 142, 106, 20, .17) + path('M-78-119Q-78-135-63-135H67Q84-135 84-117V119Q84 136 67 136H-63Q-78 136-78 120Z', '#3E5548') + rect(-84, -139, 162, 271, u('phone'), 24) + rect(-75, -129, 144, 249, '#A9BA9D', 19) + rect(-70, -125, 134, 241, u('glass'), 16) + rect(-31, -122, 54, 14, '#607A65', 7) + circle(32, -115, 3, '#82967D') + label('EXAMPLE', -4, -82, 9) + circle(-4, -25, 39, '#D9E3C3') + path('M-20-44Q-27-48-28-39Q-31-13-7-2Q9 5 17-3Q21-9 13-13L4-17Q-1-19-4-13Q-16-19-18-28Q-11-31-15-37Z', '#8DA582') + path('M17-49Q33-38 30-22M25-56Q47-40 43-18', 'none', '#A7B995', 3) + rect(-47, 42, 87, 5, '#B7C7A5', 2.5) + rect(-34, 55, 62, 4, '#C1CDAF', 2) + circle(-29, 86, 13, '#B7C8A6') + circle(23, 86, 13, '#CCBBCD') + rect(-22, 107, 38, 3, '#8EA183', 1.5) + path('M-67-104V54', 'none', '#FFFFFF', 4, 'opacity=".3"') + rect(78, -65, 4, 31, '#71896F', 2) + rect(-88, -71, 4, 23, '#859D7C', 2) + rect(-88, -37, 4, 23, '#859D7C', 2), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const contacts = (x, y, s = 1, angle = 0) => g(shadow(2, 107, 111, 18, .15) + rect(-90, -113, 181, 220, '#81768C', 12) + rect(-80, -118, 166, 218, '#F0E7D2', 8) + line(72, -109, 72, 90, '#CDBFA4', 3) + rect(-92, -122, 172, 219, '#B6A3C0', 11) + rect(-87, -116, 161, 206, '#C9B8D0', 7) + line(-74, -111, -74, 84, '#A18AAE', 3) + rect(80, -85, 12, 29, '#A0B291', 4) + rect(80, -45, 12, 29, '#D5B584', 4) + rect(80, -5, 12, 29, '#9DAAB7', 4) + circle(0, -37, 33, '#E5DECA') + circle(0, -46, 11, '#B5C3A2') + path('M-20-17Q-18-34 0-34Q18-34 20-17Z', '#A1B28D') + rect(-43, 16, 87, 5, '#E4D9E7', 2.5) + rect(-29, 30, 59, 4, '#DED1E2', 2) + rect(-43, 44, 87, 4, '#DED1E2', 2) + rect(42, -119, 12, 40, '#7E9A7F', 2) + path('M42-79L48-85L54-79', '#C9B8D0'), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const contactCard = (x, y, s = 1, angle = 0) => g(shadow(0, 40, 82, 10, .1) + rect(-72, -36, 144, 77, '#C5B18A', 7) + rect(-76, -41, 144, 77, '#FFF6DB', 7) + circle(-42, -3, 19, '#E1E7CB') + circle(-42, -9, 6, '#A8B899') + path('M-53 8Q-52-2-42-2Q-32-2-31 8Z', '#A8B899') + rect(-10, -19, 57, 4, '#B7C4A5', 2) + rect(-10, -6, 43, 3, '#D5CFB7', 1.5) + rect(-10, 5, 55, 3, '#D5CFB7', 1.5) + rect(-10, 17, 34, 3, '#D5CFB7', 1.5), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const cup = (x, y, s = 1) => g(shadow(0, 38, 55, 10, .12) + ellipse(0, 26, 54, 16, '#CCC3A7') + ellipse(0, 22, 54, 16, '#F6EACD') + path('M29-25Q67-31 64-5Q63 16 35 12', 'none', '#B8C6A7', 12) + path('M-35-32H36L28 21Q0 41-28 21Z', '#AEC19F') + ellipse(0, -32, 36, 11, '#D5DEBF') + ellipse(0, -33, 29, 7, '#887357') + path('M-25-23L-21 11', 'none', '#D7E1C3', 4), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const envelope = (x, y, s = 1, angle = 0) => g(shadow(3, 64, 106, 15, .12) + path('M-89-48L81-57L100 49L-72 64Z', '#B9976F') + path('M-94-56L78-65L98 41L-76 55Z', '#F3DEB6') + path('M-94-56L1 3L78-65', 'none', '#C5A47A', 2.5) + path('M-76 55L-10-10M98 41L12-8', 'none', '#D8B88A', 2) + circle(2, -3, 19, '#D6DDBE') + path('M-7-10H11V4H-7ZM-7-10L2-3L11-10', 'none', '#91A080', 2), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const shield = (x, y, s = 1, angle = 0) => g(shadow(0, 105, 76, 15, .13) + path('M-63-83Q0-60 63-83V-8Q65 62 0 101Q-65 62-63-8Z', '#5E7C64') + path('M-67-89Q-1-67 58-89V-13Q61 57-5 94Q-71 57-67-13Z', '#9EB48F') + path('M-56-74Q-5-57 47-74V-12Q49 42-5 78Q-58 43-56-12Z', '#D2DEBB') + path('M-5-62V65Q-45 31-45-11V-64Z', '#E2E9CF') + path('M-45-64Q-26-59-5-57', 'none', '#F4F4DF', 3), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const caseBox = (x, y, s = 1) => g(shadow(6, 104, 151, 22, .18) + path('M-130-37L72-57L131-26V81L-74 104L-130 68Z', '#7E967D') + path('M-130-37L-74-7V104L-130 68Z', '#718970') + path('M-74-7L131-26V81L-74 104Z', '#9FB294') + path('M-136-48L69-68L137-35L-74-14Z', '#CBD8B7') + path('M-136-48L-74-14V5L-136-30Z', '#859C7F') + path('M-74-14L137-35V-16L-74 5Z', '#B6C7A6') + path('M-62 13L119-4V65L-62 85Z', 'none', '#D7E0C1', 1.7, 'stroke-dasharray="3 4"') + path('M-15 22V-2Q-15-22 8-24Q32-26 32-6V19', 'none', '#A68253', 9) + path('M-15 22V-2Q-15-22 8-24Q32-26 32-6V19', 'none', '#E5C790', 5) + rect(-13, 17, 48, 47, '#B58D52', 8) + rect(-16, 13, 48, 47, u('brass'), 8) + circle(8, 31, 6, '#8D724C') + path('M5 35L3 45H13L11 35Z', '#8D724C') + line(-6, 20, -6, 47, '#F4DFB2', 2), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const recordFolder = (x, y, s = 1, angle = 0) => g(shadow(0, 92, 83, 13, .13) + path('M-71-78H-18L-6-91H64Q75-91 75-78V76Q75 86 63 86H-62Q-75 86-75 75V-65Z', '#988BA7') + rect(-66, -78, 127, 150, '#FFF5DC', 4) + rect(-59, -73, 113, 139, '#E9DFC8', 3) + rect(-55, -69, 105, 134, '#FFF9E8', 3) + path('M-75-44H73V79Q73 91 61 91H-63Q-75 91-75 79Z', '#B5A2C0') + rect(-49, -19, 96, 59, '#ECE4D0', 5) + rect(-31, -3, 60, 4, '#B5C1A0', 2) + rect(-31, 9, 42, 3, '#CCC4AD', 1.5) + rect(-31, 21, 54, 3, '#CCC4AD', 1.5), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');

  if (index === 0) out.push(
    offer(310, 239, .93),
    timer(691, 285, .94),
    g(shadow(0, 38, 123, 14, .12) + path('M-109-35H89L116 25L-83 43Z', '#B5A5BB') + path('M-111-42H89L115 18L-85 36Z', '#D9CDDD') + path('M-101-36H80L104 13L-79 28Z', '#FFF9E6') + rect(-76, -20, 60, 3, '#B9C6A6', 1.5) + rect(-71, -9, 130, 3, '#DDD3BD', 1.5) + rect(-66, 2, 111, 3, '#DDD3BD', 1.5), 'translate(489 358) rotate(-5)'),
    loupe(493, 327, .95, -13),
    pencil(242, 384, 67)
  );
  else if (index === 1) out.push(
    phone(321, 260, .99, -7),
    contacts(633, 270, .95, 9),
    contactCard(529, 383, .91, -8),
    cup(742, 372, .7),
    pencil(430, 392, 63)
  );
  else out.push(
    recordFolder(280, 248, .95, -9),
    shield(656, 239, .95, 7),
    caseBox(480, 314, 1.04),
    envelope(705, 366, .86, 7),
    pencil(301, 385, 66)
  );
  if (status === 'completed') out.push(g(circle(0, 0, 21, '#E2E9CE') + path('M-10 0L-3 7L11-9', 'none', '#78976B', 4), 'translate(766 112)'));
  out.push('</svg>'); return out.join('');
}
