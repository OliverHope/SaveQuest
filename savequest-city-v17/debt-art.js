/* Local vector scenes for Module 3. No remote assets or answer reveals. */
let saveQuestDebtArtSerial = 0;
function renderDebtLessonArt(lessonIndex, status) {
  const index = Math.max(0, Math.min(2, Number.isFinite(Number(lessonIndex)) ? Math.floor(Number(lessonIndex)) : 0));
  const prefix = 'sq-debt-art-' + index + '-' + (++saveQuestDebtArtSerial);
  const url = name => 'url(#' + prefix + '-' + name + ')';
  const reveal = status === 'completed' || status === 'revealed';
  const descriptions = [
    'A warm modern planning desk with headphones, two future payment calendar pages, a wallet and a budget notebook.',
    'Route delivery company’s sunny office: a miniature delivery bicycle beside a bond contract and a one-year calendar.',
    'A quiet investment desk with bond folders, a changing market-price chart, and separate payment and sale records.'
  ];
  const path = (d, fill, stroke, width = 1, extra = '') => '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"' : '') + ' ' + extra + '/>';
  const rect = (x, y, w, h, fill, r = 0, extra = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + extra + '/>';
  const ellipse = (x, y, rx, ry, fill, extra = '') => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + extra + '/>';
  const circle = (x, y, r, fill, extra = '') => ellipse(x, y, r, r, fill, extra);
  const line = (x, y, xx, yy, color, width = 1, extra = '') => path('M' + x + ' ' + y + 'L' + xx + ' ' + yy, 'none', color, width, extra);
  const group = (content, transform = '', extra = '') => '<g' + (transform ? ' transform="' + transform + '"' : '') + ' ' + extra + '>' + content + '</g>';
  const text = (value, x, y, size, fill, extra = '') => '<text x="' + x + '" y="' + y + '" fill="' + fill + '" font-family="Arial, sans-serif" font-size="' + size + '" font-weight="700" ' + extra + '>' + value + '</text>';
  const shadow = (x, y, rx, ry, opacity = .14) => ellipse(x, y, rx, ry, '#4D5543', 'opacity="' + opacity + '" filter="' + url('blur') + '"');
  const coin = (x, y, s = 1) => group(rect(-19, -5, 38, 8, '#B5863F', 3) + ellipse(0, -4, 19, 7, '#DDB564') + ellipse(0, -5, 14, 4.7, '#F5D896') + ellipse(0, -5, 10.5, 2.8, '#E7C47E') + line(-12, 0, -12, 3, '#C99B4F') + line(10, 0, 10, 3, '#E7C47E'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const coinStack = (x, y, count, s = 1) => Array.from({ length: count }, (_, n) => coin(x, y - n * 7 * s, s)).join('');
  const plant = (x, y, s = 1) => group(
    shadow(0, 5, 39, 9, .12) + path('M0-29C-9-67-2-104 9-132M1-54C-17-66-34-72-38-88M3-76C23-82 40-96 44-111', 'none', '#5C7A58', 3) +
    path('M8-118C-14-144-22-125-8-109L4-97Z', '#8DA379') + path('M8-116C14-151 39-147 30-125L8-108Z', '#A8B88A') +
    path('M-3-69C-47-92-51-70-29-59L1-53Z', '#789871') + path('M13-82C31-122 58-112 44-91L12-76Z', '#789871') + path('M-32-82C-54-110-35-124-22-105L-8-76Z', '#9BAE82') +
    path('M-29-34H30L24-1Q0 11-23 0Z', url('pot')) + ellipse(0, -34, 30, 8, '#E6B28A') + ellipse(0, -35, 23, 5, '#8D6550') + line(-20, -26, -16, -3, '#E6B28A', 2), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const note = (x, y, s = 1, angle = 0) => group(
    rect(-68, -32, 136, 64, '#98B096', 7) + rect(-62, -26, 124, 52, '#C2D3AF', 5) + rect(-55, -20, 110, 40, 'none', 3, 'stroke="#93AE88" stroke-width="1.3"') + ellipse(0, 0, 22, 21, '#ABC39A') + ellipse(0, 0, 16, 17, '#D2DFBB') + text('100', 0, 6, 16, '#6B8C61', 'text-anchor="middle"') + line(-49, 9, -29, 9, '#9CB68D', 2) + line(29, -9, 49, -9, '#9CB68D', 2), 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')');
  const wallet = (x, y, s = 1) => group(
    shadow(5, 77, 117, 18, .18) + note(-13, -47, .94, -13) + note(24, -39, .9, 3) +
    path('M-100-13Q-104-32-84-31L79-14Q98-11 96 6L89 67Q88 83 70 80L-87 63Q-104 61-103 43Z', '#8F5942') + path('M-102-20Q-101-32-88-30L77-12Q89-10 87 2L80 63Q79 75 66 73L-91 56Q-104 54-104 40Z', url('leather')) +
    path('M-94-16L73 2L67 62L-94 45Z', 'none', '#E0AA76', 1.4, 'stroke-dasharray="3 4"') + path('M-103 8L81 28L78 64Q77 76 64 74L-91 57Q-104 54-104 42Z', '#B26E4C') + line(-98, 14, 74, 34, '#91583E', 2) +
    path('M54 10L97 15Q104 16 103 25L101 41Q100 48 92 47L51 43Z', '#8A563F') + path('M56 12L94 17Q100 18 99 25L97 38Q96 44 91 42L54 39Z', '#C8885B') + circle(84, 29, 6.5, '#B58A54') + circle(83, 27, 5.5, '#E5C189'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const calendar = (x, y, s = 1, months = false) => {
    let cells = '';
    if (months) {
      for (let j = 0; j < 12; j++) { const xx = -71 + (j % 6) * 25, yy = 7 + Math.floor(j / 6) * 25; cells += rect(xx, yy, 20, 19, '#E2E8D3', 4) + (j === 11 ? circle(xx + 10, yy + 9, 6, '#92AB8A') : ''); }
    } else for (let j = 0; j < 2; j++) cells += rect(-78 + j * 82, -4, 72, 81, '#F1EEE0', 7) + text('MONTH ' + (j + 1), -42 + j * 82, 16, 9, '#8B9980', 'text-anchor="middle"') + text('55', -42 + j * 82, 49, 25, '#637B5E', 'text-anchor="middle"') + line(-65 + j * 82, 63, -20 + j * 82, 63, '#D8DCC8', 2);
    return group(shadow(0, 92, 102, 12, .12) + path('M-100-56H92L105 91H-89Z', '#C3BEA3') + rect(-100, -65, 200, 150, '#FFFCED', 12) + path('M-100-53Q-100-65-88-65H88Q100-65 100-53V-20H-100Z', '#A79BB8') + rect(-74, -77, 9, 29, '#898A76', 4) + rect(65, -77, 9, 29, '#898A76', 4) + line(-70, -71, -70, -51, '#D8DECC', 2.5) + line(69, -71, 69, -51, '#D8DECC', 2.5) + text(months ? 'ONE YEAR' : 'PAYMENT PLAN', 0, -35, 17, '#FFFBEA', 'text-anchor="middle"') + cells, 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  };
  const headphones = (x, y, s = 1) => group(
    shadow(1, 103, 105, 18, .16) + path('M-77 18V-22C-77-119 77-119 77-22V18', 'none', '#69846C', 22) + path('M-77 12V-24C-77-108 77-108 77-24V12', 'none', url('headband'), 18) + path('M-68-22C-68-97 67-97 67-22', 'none', '#CBD3B5', 5) + rect(-93, 2, 35, 74, '#58715F', 14, 'transform="rotate(-8 -76 39)"') + rect(58, 2, 35, 74, '#58715F', 14, 'transform="rotate(8 76 39)"') + rect(-102, 9, 39, 77, url('headband'), 17, 'transform="rotate(-8 -82 47)"') + rect(63, 9, 39, 77, url('headband'), 17, 'transform="rotate(8 82 47)"') + line(-87, 24, -92, 63, '#D8DFC3', 3) + line(86, 24, 91, 63, '#D8DFC3', 3), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const pen = (x, y, angle = 0) => group(path('M-5-51H4L5 39L0 51L-5 39Z', '#607F68') + rect(-3, -48, 5, 77, '#95AA8B', 1) + line(4, -36, 8, -31, '#CDBD8C', 2) + line(8, -31, 8, -9, '#CDBD8C', 2) + path('M-5 39L5 39L0 51Z', '#E3C38E') + path('M-1 48L1 48L0 53Z', '#515F4D'), 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
  const bicycle = (x, y, s = 1) => group(
    shadow(4, 97, 158, 16, .15) + circle(-94, 33, 56, '#5B6E65') + circle(95, 33, 56, '#5B6E65') + circle(-94, 33, 48, '#DFE3CB') + circle(95, 33, 48, '#DFE3CB') + circle(-94, 33, 44, '#BFD1B9') + circle(95, 33, 44, '#BFD1B9') +
    [-94, 95].map(xx => [0,1,2,3,4,5].map(j => { const a = j * Math.PI / 3; return line(xx - Math.cos(a)*43, 33 - Math.sin(a)*43, xx + Math.cos(a)*43, 33 + Math.sin(a)*43, '#90A58E', 1.2); }).join('')).join('') +
    path('M-94 33L-35-42L7 33Z', 'none', '#C59A58', 9) + path('M-35-42L58-42L7 33M58-42L95 33M7 33L-19-62', 'none', '#DDBB78', 9) + path('M-94 33L-35-42L7 33M-35-42L58-42L7 33M58-42L95 33', 'none', '#F0D498', 3) +
    path('M58-42L47-81L73-87', 'none', '#728B79', 6) + rect(-43, -72, 51, 10, '#7C6960', 5) + line(7, 33, 27, 49, '#6F7F6C', 4) + line(20, 49, 38, 49, '#6F7F6C', 6) + circle(7, 33, 12, '#7B9278') + circle(7, 33, 6, '#E2D6AF') +
    path('M58-81H118V-35H62Z', '#A3BA96') + path('M62-81H121L114-38H65Z', '#D9C08F') + path('M66-76H117L111-43H69Z', '#EAD6AA') + line(70,-68,112,-68,'#C3A872',2) + line(72,-56,110,-56,'#C3A872',2) +
    rect(-139, -65, 79, 58, '#A1805B', 6) + rect(-141, -69, 79, 58, url('box'), 6) + rect(-109, -69, 13, 58, '#E0C797') + line(-137, -29, -67, -29, '#EDDCB9', 2) + line(-139, -8, -69, -8, '#758D77', 5), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const contract = (x, y, s = 1, risk = false) => group(
    shadow(1, 120, 83, 12, .13) + path('M-76-112H63L85 115L-59 115Z', '#D1C4A7') + path('M-79-119H60L79 105L-67 105Z', url('paper')) + path('M60-119L61-92L78-92Z', '#E1D9BE') +
    circle(-44, -87, 14, '#DDE6CD') + path('M-52-88L-42-97L-32-88M-48-84H-36', 'none', '#7F9B7B', 3) + text('ROUTE', 13, -82, 17, '#536F5C', 'text-anchor="middle"') +
    line(-53, -61, 43, -61, '#D8DDC6', 2) + text('BOND', -49, -36, 20, '#516F59') + text('FACE VALUE 100', -49, -14, 10, '#7C8F73') + rect(-53, 2, 110, 45, '#E7EDDA', 6) + text(risk ? 'TERMS' : '8', -39, 31, risk ? 17 : 25, '#5F7F63') + (risk ? '' : text('COUPON', -12, 29, 10, '#7F9276')) +
    text('ONE YEAR', -49, 66, 11, '#7C8F73') + line(-49, 78, 20, 78, '#D3D7C1', 2) + path('M21 91Q26 81 30 88T39 88Q41 81 47 86', 'none', '#8C9C80', 1.4) + line(-71, -111, -58, 96, '#FFFFFF', 3, 'opacity=".65"'), 'translate(' + x + ' ' + y + ') rotate(-5) scale(' + s + ')');
  const notebook = (x, y, s = 1) => group(
    shadow(0, 57, 123, 13, .12) + path('M-124-41L85-56L131 44L-80 65Z', '#9A88A5') + path('M-124-47L85-62L131 38L-80 59Z', '#C7B9CF') + path('M-112-43L82-56L120 34L-78 51Z', '#FFF9E6') + line(-58, -45, -19, 46, '#D8CBB0', 1.5) +
    [0,1,2,3].map(j => line(-43 + j * 6, -29 + j * 17, 81 + j * 7, -38 + j * 17, '#D8DFCB', 2)).join('') + text('PLAN', -85, -14, 13, '#8F9D7E', 'transform="rotate(-5 -85 -14)"'), 'translate(' + x + ' ' + y + ') scale(' + s + ')');
  const priceBoard = (x,y,s=1) => group(
    shadow(0,151,154,15,.1) + path('M-146-121H137L150 139H-134Z','#A78E74') + rect(-146,-132,290,258,'#E7D5B4',14) + rect(-134,-120,266,233,'#FFFAE9',8) + rect(-119,-105,237,33,'#E3E9D4',5) + text('MARKET PRICE',0,-83,18,'#607B65','text-anchor="middle"') +
    [-40,0,40,80].map(yy=>line(-103,yy,108,yy,'#DDDCC8',1)).join('') + line(-103,-54,-103,81,'#ABB89B',2) + path('M-102 5L-67-21L-32 0L1-37L34-8L68 16L104 2','none','#AA91AF',5) + circle(104,2,6,'#AA91AF') + text('Sale price can change',0,101,12,'#8C967B','text-anchor="middle"'), 'translate('+x+' '+y+') scale('+s+')');
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" fill="none" role="img" aria-label="' + descriptions[index] + '" preserveAspectRatio="xMidYMid meet"><defs>',
    '<linearGradient id="' + prefix + '-wall" x1="110" y1="20" x2="820" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="#F8EDD9"/><stop offset="1" stop-color="#DCCDD4"/></linearGradient>',
    '<linearGradient id="' + prefix + '-alcove" x1="200" y1="60" x2="740" y2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#E5E9D1"/><stop offset="1" stop-color="#BFCFB6"/></linearGradient>',
    '<linearGradient id="' + prefix + '-wood" x1="260" y1="294" x2="560" y2="424" gradientUnits="userSpaceOnUse"><stop stop-color="#EDD0A8"/><stop offset=".5" stop-color="#DCB98E"/><stop offset="1" stop-color="#C89C74"/></linearGradient>',
    '<linearGradient id="' + prefix + '-woodEdge" x1="95" y1="360" x2="870" y2="420" gradientUnits="userSpaceOnUse"><stop stop-color="#BA8E65"/><stop offset=".4" stop-color="#D0A57D"/><stop offset="1" stop-color="#A87852"/></linearGradient>',
    '<linearGradient id="' + prefix + '-paper" x1="-70" y1="-100" x2="65" y2="110" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFF7"/><stop offset="1" stop-color="#F0EAD3"/></linearGradient>',
    '<linearGradient id="' + prefix + '-leather" x1="-100" y1="-25" x2="85" y2="75" gradientUnits="userSpaceOnUse"><stop stop-color="#D9A06E"/><stop offset="1" stop-color="#B3704C"/></linearGradient>',
    '<linearGradient id="' + prefix + '-pot" x1="-29" y1="-35" x2="24" y2="5" gradientUnits="userSpaceOnUse"><stop stop-color="#D58D65"/><stop offset="1" stop-color="#AE6E4F"/></linearGradient>',
    '<linearGradient id="' + prefix + '-headband" x1="-70" y1="-85" x2="70" y2="80" gradientUnits="userSpaceOnUse"><stop stop-color="#B9C8AA"/><stop offset=".5" stop-color="#94AC8C"/><stop offset="1" stop-color="#69876D"/></linearGradient>',
    '<linearGradient id="' + prefix + '-box" x1="-140" y1="-69" x2="-60" y2="-9" gradientUnits="userSpaceOnUse"><stop stop-color="#DFC59A"/><stop offset="1" stop-color="#BB9266"/></linearGradient>',
    '<filter id="' + prefix + '-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="5"/></filter></defs>',
    rect(0,0,960,540,url('wall')), path('M794 0H960V473L794 389Z','#CDC1C8'), path('M0 427L794 389L960 473V540H0Z','#CCB99F'), path('M0 423L794 384L960 468','none','#F4EBD1',9), line(794,0,794,384,'#BEAEB9',1.5),
    path('M108 382V129Q108 32 210 32H670Q773 32 773 129V382Z','#A29BA0',null,0,'opacity=".25"'), path('M121 380V132Q121 46 212 46H668Q760 46 760 132V380Z',url('alcove')), path('M128 153V132Q128 54 212 54H665','none','#F5F4DD',4), path('M48 0H184L495 389L310 404Z','#FFFBE8',null,0,'opacity=".23"'),
    path('M0 64L87 41V280L0 309Z','#A3B4AC'), path('M0 74L77 54V273L0 298Z','#E1E9D5'), line(0,154,77,133,'#B2C4AF',5), line(38,65,38,285,'#B2C4AF',5),
    path('M166 155L282 147L296 156L180 166Z','#EBD6B4'), path('M180 166L296 156V165L180 176Z','#B99E7D'), rect(197,105,20,50,'#B8A7C0',3,'transform="rotate(-4 197 155)"'), rect(221,116,17,38,'#D6BA90',2), rect(242,100,24,53,'#8DA184',3), line(246,108,260,108,'#C6D1AF',2),
    shadow(492,486,335,30,.11), path('M151 375L178 382V511L155 513Z','#9C7654'), path('M178 382L195 374V503L178 511Z','#B8926D'), path('M755 350L780 358V476L756 478Z','#956E4E'), path('M780 358L797 350V468L780 476Z','#BA936B'), path('M219 408L268 407V519L242 526L219 513Z','#AF835B'), path('M242 421L268 414V519L242 526Z','#C3996E'),
    path('M108 336L739 286Q750 285 759 292L873 350Q884 358 872 369L243 421Q225 423 211 414L99 354Q88 346 108 336Z',url('wood')), path('M98 351L215 413Q227 422 243 421L872 369V386L242 440Q225 442 211 432L98 370Z',url('woodEdge')), path('M111 344L224 405Q233 411 245 410L862 359','none','#F4D6AD',2.5,'opacity=".75"'), path('M268 431L715 393V417L269 455Z','#B68B62'), line(292,433,687,400,'#CAA27A',1.5), line(468,426,514,422,'#8D7355',4), line(470,424,512,420,'#E3C29C',2), plant(846,452,.74)
  ];
  if (index === 0) out.push(calendar(649,174,1.05), headphones(326,231,1.04), wallet(556,342,.83), notebook(314,375,.87), coinStack(719,383,3,.78), coin(761,395,.7), pen(440,368,38), group(path('M-31-20H25L37-9L28 25H-28Z','#F9E6C2')+circle(-21,-10,3,'#BBA37D')+line(-21,-10,-51,-35,'#9F8E74',1.3)+text('100',2,14,18,'#89775D','text-anchor="middle"'),'translate(416 296) rotate(-8)'));
  else if (index === 1) out.push(calendar(643,165,.85,true), bicycle(343,301,1.12), contract(641,307,.9), coinStack(530,409,3,.75), pen(746,364,31), group(rect(-65,-22,130,44,'#DDE6CF',8)+text('ROUTE',0,7,23,'#738F71','text-anchor="middle"'),'translate(422 117)'));
  else out.push(priceBoard(611,197,.92), contract(323,269,1.05,true), notebook(550,388,.86), wallet(733,356,.55), pen(419,356,38), group(shadow(0,38,75,10,.12)+rect(-72,-28,144,63,'#E8DEC6',8)+rect(-72,-34,144,63,'#FFF9E7',8)+text('PAYMENTS',0,-10,12,'#859776','text-anchor="middle"')+line(-50,4,49,4,'#C6D1B4',2)+text(reveal?'Check the issuer':'Check the terms',0,20,11,'#89997A','text-anchor="middle"'),'translate(233 380) rotate(-5)'));
  out.push('</svg>'); return out.join('');
}
