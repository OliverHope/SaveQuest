/* SaveQuest lesson dioramas. All geometry is local, deterministic, and text free. */
function renderSaveQuestRoom(moduleId, lessonIndex, status) {
  const palettes = {
    money:     { a: '#DF8850', b: '#F3BE7D', c: '#66886D', wall: '#F4E7D7', side: '#E8D9C6', floor: '#D5BBA0' },
    bank:      { a: '#3E8D81', b: '#8FC5B0', c: '#D6AF66', wall: '#E5EDE0', side: '#CADACB', floor: '#B7C7B4' },
    debt:      { a: '#657CAD', b: '#A8B9D2', c: '#DAA060', wall: '#E7EAF0', side: '#D0D9E5', floor: '#B8C6D5' },
    business:  { a: '#C96953', b: '#E9A98A', c: '#648C85', wall: '#F3E3D8', side: '#E5CDBE', floor: '#D7B5A0' },
    portfolio: { a: '#778A68', b: '#B4C49A', c: '#9D87AB', wall: '#ECECDB', side: '#D8DEC7', floor: '#BBC6A6' },
    flags:     { a: '#C39B45', b: '#E7CA7E', c: '#BD6A5B', wall: '#F3EAD6', side: '#E8DAB6', floor: '#D1BC91' },
    pause:     { a: '#8F89B3', b: '#C1B8D7', c: '#819C83', wall: '#EEEBF1', side: '#DDD7E5', floor: '#C7C4D1' },
    security:  { a: '#5D7293', b: '#9DB2CB', c: '#65A89A', wall: '#E4EBEC', side: '#CFDCE0', floor: '#AEBFC6' }
  };
  const names = {
    money: ['Комната расходов', 'Комната желаний', 'Комната цели накоплений'],
    bank: ['Комната банковского процента', 'Комната условий вклада', 'Комната реальной доходности'],
    debt: ['Комната займа', 'Комната облигаций', 'Комната риска невозврата'],
    business: ['Комната владения бизнесом', 'Комната рыночной цены', 'Комната ажиотажа'],
    portfolio: ['Комната фондов', 'Комната распределения активов', 'Комната ребалансировки'],
    flags: ['Комната подозрительных предложений', 'Комната подмены личности'],
    pause: ['Комната паузы', 'Комната восстановления'],
    security: ['Комната личных данных', 'Комната защиты доступа']
  };
  const key = Object.prototype.hasOwnProperty.call(palettes, moduleId) ? moduleId : 'money';
  const p = palettes[key];
  const index = Math.max(0, Math.min(names[key].length - 1, Number.isFinite(Number(lessonIndex)) ? Math.floor(Number(lessonIndex)) : 0));
  const ink = '#514E46', cream = '#FFF8E9', paper = '#FFFCF3', wood = '#A78669', darkWood = '#80654F';
  const out = [];
  const edge = ' stroke="' + ink + '" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"';
  const poly = (pts, fill, stroke = true) => '<polygon points="' + pts + '" fill="' + fill + '"' + (stroke ? edge : '') + '/>';
  const path = (d, fill = 'none', color = ink, sw = 1.7) => '<path d="' + d + '" fill="' + fill + '" stroke="' + color + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
  const rect = (x, y, w, h, fill, r = 0, stroke = true) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"' + (stroke ? edge : '') + '/>';
  const ellipse = (x, y, rx, ry, fill, stroke = true) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (stroke ? edge : '') + '/>';
  const circle = (x, y, r, fill, stroke = true) => ellipse(x, y, r, r, fill, stroke);
  const line = (x1, y1, x2, y2, color = ink, sw = 1.7) => path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, 'none', color, sw);
  const group = (s, transform) => '<g' + (transform ? ' transform="' + transform + '"' : '') + '>' + s + '</g>';
  // The first point is the rear ground corner. Width runs right, depth runs left.
  const box = (x, y, w, d, h, top = cream, left = p.a, right = p.b) => {
    const b = [x + w, y + w * .25], c = [x + w - d, y + (w + d) * .25], a = [x - d, y + d * .25];
    return poly(a[0] + ',' + (a[1] - h) + ' ' + c[0] + ',' + (c[1] - h) + ' ' + c + ' ' + a, left)
      + poly(b[0] + ',' + (b[1] - h) + ' ' + c[0] + ',' + (c[1] - h) + ' ' + c + ' ' + b, right)
      + poly(x + ',' + (y - h) + ' ' + b[0] + ',' + (b[1] - h) + ' ' + c[0] + ',' + (c[1] - h) + ' ' + a[0] + ',' + (a[1] - h), top);
  };
  const shadow = (x, y, rx, ry) => ellipse(x, y, rx, ry, '#5E594D18', false);
  const coinStack = (x, y, n = 3, s = 1) => {
    let sgm = '';
    for (let i = 0; i < n; i++) sgm += rect(x - 15 * s, y - 5 * i * s - 5 * s, 30 * s, 6 * s, '#D6AE58', 2 * s) + ellipse(x, y - 5 * i * s - 5 * s, 15 * s, 5 * s, '#F1D58D');
    return sgm;
  };
  const pot = (x, y, s = 1, color = p.a, type = 0) => {
    let leaves = '';
    if (type === 0) leaves = path('M' + x + ' ' + (y - 25 * s) + 'L' + x + ' ' + (y - 80 * s), 'none', '#5B7659', 2.4)
      + poly((x) + ',' + (y - 50 * s) + ' ' + (x - 30 * s) + ',' + (y - 69 * s) + ' ' + (x - 25 * s) + ',' + (y - 40 * s), '#7C9B6C')
      + poly(x + ',' + (y - 65 * s) + ' ' + (x + 25 * s) + ',' + (y - 89 * s) + ' ' + (x + 28 * s) + ',' + (y - 57 * s), '#A6BA89')
      + poly(x + ',' + (y - 71 * s) + ' ' + (x - 8 * s) + ',' + (y - 100 * s) + ' ' + (x + 13 * s) + ',' + (y - 88 * s), '#5F8260');
    else if (type === 1) leaves = poly((x - 26 * s) + ',' + (y - 32 * s) + ' ' + (x - 33 * s) + ',' + (y - 68 * s) + ' ' + (x - 15 * s) + ',' + (y - 56 * s) + ' ' + x + ',' + (y - 96 * s) + ' ' + (x + 12 * s) + ',' + (y - 56 * s) + ' ' + (x + 28 * s) + ',' + (y - 74 * s) + ' ' + (x + 27 * s) + ',' + (y - 34 * s), '#6F9372');
    else leaves = poly(x + ',' + (y - 95 * s) + ' ' + (x + 35 * s) + ',' + (y - 58 * s) + ' ' + (x + 20 * s) + ',' + (y - 30 * s) + ' ' + (x - 18 * s) + ',' + (y - 32 * s) + ' ' + (x - 34 * s) + ',' + (y - 60 * s), '#8EA780') + line(x, y - 34 * s, x, y - 77 * s, '#587553', 2);
    return shadow(x, y + 4 * s, 28 * s, 9 * s) + leaves + poly((x - 24 * s) + ',' + (y - 31 * s) + ' ' + (x + 24 * s) + ',' + (y - 31 * s) + ' ' + (x + 18 * s) + ',' + y + ' ' + (x - 17 * s) + ',' + y, color) + ellipse(x, y - 31 * s, 24 * s, 7 * s, cream);
  };
  const table = (x, y, w = 130, d = 72, h = 63) => box(x - d + 6, y + d * .25, 10, 9, h - 5, darkWood, darkWood, wood) + box(x + w - 13, y + w * .25, 10, 9, h - 5, darkWood, darkWood, wood) + box(x + w - d - 9, y + (w + d) * .25 - 2, 10, 9, h - 5, darkWood, darkWood, wood) + box(x, y, w, d, h, cream, wood, '#BD9E7C');
  const littlePaper = (x, y, w = 48, h = 53, color = paper) => poly(x + ',' + y + ' ' + (x + w) + ',' + (y + 8) + ' ' + (x + w - 5) + ',' + (y + h) + ' ' + (x - 5) + ',' + (y + h - 8), color);
  const bag = (x, y, s = 1, color = p.a) => path('M' + (x - 10 * s) + ' ' + (y - 37 * s) + 'v-' + (12 * s) + 'q' + (10 * s) + ' -' + (16 * s) + ' ' + (20 * s) + ' 0v' + (12 * s)) + poly((x - 24 * s) + ',' + (y - 38 * s) + ' ' + (x + 21 * s) + ',' + (y - 31 * s) + ' ' + (x + 26 * s) + ',' + y + ' ' + (x - 28 * s) + ',' + (y - 8 * s), color) + poly((x + 21 * s) + ',' + (y - 31 * s) + ' ' + (x + 29 * s) + ',' + (y - 37 * s) + ' ' + (x + 34 * s) + ',' + (y - 7 * s) + ' ' + (x + 26 * s) + ',' + y, p.b);
  const basket = (x, y, s = 1) => path('M' + (x - 23 * s) + ' ' + (y - 23 * s) + 'q' + (23 * s) + ' -' + (51 * s) + ' ' + (46 * s) + ' 0') + poly((x - 34 * s) + ',' + (y - 23 * s) + ' ' + (x + 35 * s) + ',' + (y - 16 * s) + ' ' + (x + 27 * s) + ',' + (y + 12 * s) + ' ' + (x - 29 * s) + ',' + (y + 4 * s), '#C7945B') + line(x - 20 * s, y - 16 * s, x - 16 * s, y + 1 * s, '#8D603F') + line(x - 2 * s, y - 13 * s, x, y + 4 * s, '#8D603F') + line(x + 17 * s, y - 11 * s, x + 15 * s, y + 6 * s, '#8D603F');
  const clock = (x, y, r = 32) => circle(x + 3, y + 3, r, p.a) + circle(x, y, r, cream) + [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return line(x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6), x + Math.sin(a) * (r - 10), y - Math.cos(a) * (r - 10), p.a, 2); }).join('') + line(x, y, x + r * .38, y - r * .28, ink, 2.8) + line(x, y, x, y - r * .54, ink, 2.8) + circle(x, y, 3, ink, false);
  const chair = (x, y, s = 1) => line(x - 27 * s, y - 22 * s, x - 32 * s, y + 24 * s, darkWood, 5) + line(x + 29 * s, y - 19 * s, x + 36 * s, y + 26 * s, darkWood, 5) + poly((x - 32 * s) + ',' + (y - 78 * s) + ' ' + (x + 27 * s) + ',' + (y - 65 * s) + ' ' + (x + 34 * s) + ',' + (y - 18 * s) + ' ' + (x - 28 * s) + ',' + (y - 31 * s), p.a) + box(x - 13 * s, y - 18 * s, 66 * s, 52 * s, 13 * s, p.b, p.a, p.a) + path('M' + (x - 39 * s) + ' ' + (y - 38 * s) + 'l' + (10 * s) + ' ' + (5 * s) + 'v' + (26 * s) + 'M' + (x + 40 * s) + ' ' + (y - 20 * s) + 'l' + (12 * s) + ' ' + (-3 * s) + 'v' + (26 * s), 'none', darkWood, 5);
  const shield = (x, y, s = 1, color = p.c) => poly(x + ',' + (y - 45 * s) + ' ' + (x + 33 * s) + ',' + (y - 32 * s) + ' ' + (x + 27 * s) + ',' + (y + 5 * s) + ' ' + x + ',' + (y + 27 * s) + ' ' + (x - 27 * s) + ',' + (y + 5 * s) + ' ' + (x - 33 * s) + ',' + (y - 32 * s), color) + path('M' + (x - 14 * s) + ' ' + (y - 8 * s) + 'l' + (10 * s) + ' ' + (11 * s) + ' ' + (20 * s) + ' -' + (23 * s), 'none', cream, 4 * s);
  const padlock = (x, y, s = 1, color = p.a) => path('M' + (x - 16 * s) + ' ' + (y - 13 * s) + 'v-' + (18 * s) + 'a' + (16 * s) + ' ' + (16 * s) + ' 0 0 1 ' + (32 * s) + ' 0v' + (18 * s), 'none', ink, 6 * s) + rect(x - 26 * s, y - 14 * s, 52 * s, 39 * s, color, 5 * s) + circle(x, y + 1 * s, 4 * s, cream, false) + line(x, y + 1 * s, x, y + 11 * s, cream, 3 * s);
  const phone = (x, y, w = 61, h = 107) => rect(x + 5, y + 5, w, h, p.a, 9) + rect(x, y, w, h, ink, 9) + rect(x + 5, y + 8, w - 10, h - 20, '#E8F0E7', 5, false) + rect(x + w * .33, y + 3, w * .34, 4, '#B3B7AE', 2, false) + circle(x + w / 2, y + h - 6, 2, cream, false);
  const wallShelf = (x, y, w = 98) => box(x, y, w, 23, 8, cream, wood, '#C0A387') + line(x - 11, y + 8, x - 11, y + 23, darkWood, 4) + line(x + w - 12, y + w * .25 + 6, x + w - 12, y + w * .25 + 20, darkWood, 4);
  const framed = (x, y, w, h, content, fill = cream) => rect(x + 3, y + 3, w, h, p.a, 3) + rect(x, y, w, h, fill, 3) + content;
  const mask = (x, y, s = 1) => path('M' + (x - 31 * s) + ' ' + (y - 18 * s) + 'Q' + x + ' ' + (y - 31 * s) + ' ' + (x + 31 * s) + ' ' + (y - 18 * s) + 'L' + (x + 25 * s) + ' ' + (y + 10 * s) + 'Q' + x + ' ' + (y + 35 * s) + ' ' + (x - 25 * s) + ' ' + (y + 10 * s) + 'Z', p.c) + ellipse(x - 13 * s, y - 4 * s, 8 * s, 4 * s, cream) + ellipse(x + 13 * s, y - 4 * s, 8 * s, 4 * s, cream) + path('M' + (x - 9 * s) + ' ' + (y + 15 * s) + 'q' + (9 * s) + ' -' + (5 * s) + ' ' + (18 * s) + ' 0');

  out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none" role="img" aria-label="' + names[key][index] + '" preserveAspectRatio="xMidYMid meet">');
  // A cutaway toy room, seen through the heavy frame of a city window.
  out.push(rect(25, 17, 590, 326, '#C7B29B', 19), rect(36, 27, 568, 305, cream, 13));
  out.push(rect(46, 37, 548, 285, p.wall, 7, false));
  out.push(poly('72,111 320,53 320,223 72,281', p.wall, false));
  out.push(poly('320,53 568,111 568,281 320,223', p.side, false));
  out.push(poly('72,281 320,223 568,281 320,327', p.floor, false));
  out.push(line(320, 54, 320, 223, '#A598854F', 1.4), line(73, 281, 320, 223, '#A5988570', 1.4), line(320, 223, 567, 281, '#A5988570', 1.4));
  out.push(line(90, 271, 319, 217, cream, 3), line(321, 217, 550, 271, cream, 3));
  out.push(poly('177,276 321,243 465,277 321,307', '#F6EBDD88', false));
  out.push(poly('196,276 321,247 445,277 321,301', '#FFF7E835', false));
  // Inset ceiling and a tiny three dimensional pendant establish scale.
  out.push(poly('72,111 320,53 568,111 550,118 320,65 90,118', cream, false));
  out.push(line(321, 65, 321, 87, '#817E70', 1.3));
  out.push(poly('307,92 321,83 335,92 330,100 312,100', p.a));
  out.push(ellipse(321, 99, 9, 3, '#FFE8B2', false));

  let scene = '';
  if (key === 'money' && index === 0) {
    scene += wallShelf(168, 146, 98) + bag(207, 142, .6, p.c) + box(247, 147, 23, 18, 30, cream, p.a, p.b);
    scene += framed(377, 97, 82, 62, circle(418, 128, 19, p.b) + path('M409 128l7 7 15-20', 'none', p.a, 4));
    scene += shadow(327, 282, 135, 23) + table(292, 248, 152, 84, 65);
    scene += box(325, 182, 47, 28, 19, p.c, '#4D6F59', '#88A08A');
    scene += littlePaper(368, 167, 28, 61) + path('M365 220l5-3 5 5 5-3 5 5 5-3', 'none', '#A99C87', 1.4);
    scene += circle(379, 185, 6, p.b) + coinStack(311, 193, 3, .7);
    scene += circle(235, 244, 13, '#B16D50') + poly('246,233 253,211 266,214 268,244', p.c) + basket(247, 256, 1.05);
    scene += bag(438, 268, .85, p.a);
  } else if (key === 'money' && index === 1) {
    scene += framed(174, 98, 79, 69, path('M211 120c-12-16-30 4 0 27 30-23 12-43 0-27Z', p.a, p.a, 1.2));
    scene += wallShelf(398, 162, 85) + box(420, 163, 26, 22, 38, p.b, p.a, p.c);
    scene += shadow(289, 286, 132, 22) + box(252, 265, 100, 79, 49, cream, p.a, p.b);
    scene += path('M218 207l15-33 25 4 16 24 45 14q10 6 4 14l-91-9-18-8Z', cream) + poly('216,211 325,226 320,235 213,219', p.c) + line(247, 188, 264, 191, p.a, 2) + line(252, 196, 270, 199, p.a, 2);
    scene += box(403, 270, 63, 53, 35, cream, p.c, '#98AC91');
    scene += bag(406, 242, .8, '#B5BDA1') + littlePaper(362, 267, 32, 23, cream);
    scene += coinStack(348, 280, 2, .8) + coinStack(378, 294, 1, .6);
    scene += pot(492, 259, .57, p.a, 0);
  } else if (key === 'money' && index === 2) {
    scene += framed(183, 97, 90, 78, circle(228, 135, 29, p.a) + circle(228, 135, 20, cream) + circle(228, 135, 11, p.c) + circle(228, 135, 4, cream, false));
    scene += shadow(375, 285, 116, 22) + box(335, 274, 143, 83, 27, cream, p.c, '#A4B49A');
    scene += group(circle(316, 223, 29, cream) + circle(316, 223, 23, '#D7D9C8') + circle(411, 242, 29, cream) + circle(411, 242, 23, '#D7D9C8') + path('M316 223l38-43 25 56-63-13 70-32 25 51M352 180l-13-3M382 190l10-25 16 3', 'none', p.a, 4.5) + circle(379, 236, 6, ink) + line(379, 236, 391, 231, ink, 2.5), 'translate(0 0)');
    scene += box(227, 270, 54, 45, 37, cream, p.b, p.a) + path('M211 225v-11q11-10 22 0v13', 'none', darkWood, 4);
    scene += rect(145, 211, 51, 61, '#F8F1DB', 11) + ellipse(170, 212, 25, 7, '#C6BBA2') + coinStack(171, 260, 4, .87) + ellipse(170, 212, 14, 3, p.a, false);
    scene += coinStack(209, 286, 2, .65);
  } else if (key === 'bank' && index === 0) {
    scene += framed(362, 96, 123, 80, rect(379, 138, 19, 20, p.b, 2) + rect(409, 122, 19, 36, p.a, 2) + rect(439, 110, 19, 48, p.c, 2));
    scene += shadow(317, 280, 140, 21) + box(232, 247, 226, 70, 70, cream, p.a, p.b);
    scene += poly('253,181 253,129 341,150 341,203', '#EAF8F37A') + poly('253,129 341,150 347,146 259,125', '#C2D8CA') + line(253, 131, 253, 180, p.a, 3) + line(341, 150, 341, 202, p.a, 3);
    scene += box(375, 192, 49, 32, 15, p.a, '#326E64', p.c) + coinStack(360, 202, 5, .76) + coinStack(400, 213, 3, .7);
    scene += littlePaper(278, 186, 36, 26) + circle(290, 200, 5, p.c);
    scene += pot(496, 258, .68, p.c, 1);
    scene += box(164, 267, 42, 37, 21, cream, p.c, '#B8C4A5') + bag(167, 242, .6, p.a);
  } else if (key === 'bank' && index === 1) {
    scene += framed(154, 102, 102, 96, rect(163, 111, 84, 20, p.a, 1, false) + line(175, 103, 175, 116, ink, 4) + line(233, 103, 233, 116, ink, 4) + [0, 1, 2].map(r => [0, 1, 2, 3].map(c => rect(169 + c * 20, 140 + r * 16, 11, 9, (r === 1 && c === 2) ? p.c : '#C7D5C4', 1, false)).join('')).join(''));
    scene += shadow(369, 282, 91, 23) + box(339, 276, 95, 74, 34, cream, p.a, p.b);
    scene += rect(319, 115, 91, 134, '#E5F0E255', 43) + ellipse(365, 246, 45, 10, '#C2D6C7');
    scene += box(343, 232, 53, 33, 7, cream, p.c, p.a) + path('M339 135h49M340 225h48', 'none', darkWood, 5) + path('M346 140q-2 34 18 42-19 10-17 38h34q2-28-17-38 20-8 18-42Z', '#F9E6B9') + poly('350,207 377,207 381,220 347,220', p.c, false) + line(364, 181, 364, 203, p.c, 2);
    scene += padlock(414, 240, .52, p.a) + coinStack(262, 278, 4, .85) + littlePaper(437, 264, 40, 35);
  } else if (key === 'bank' && index === 2) {
    scene += wallShelf(171, 155, 95) + coinStack(206, 145, 4, .75) + coinStack(246, 155, 2, .65);
    scene += framed(393, 101, 88, 65, path('M408 146l15-21 17 10 23-22', 'none', p.a, 4) + poly('454,113 466,109 463,122', p.a, false));
    scene += shadow(326, 290, 133, 18) + box(295, 277, 81, 60, 16, cream, p.a, p.b);
    scene += line(321, 270, 321, 159, darkWood, 7) + circle(321, 161, 8, p.c) + line(230, 177, 417, 160, p.a, 6);
    scene += line(239, 177, 216, 229, ink, 1.6) + line(239, 177, 261, 233, ink, 1.6) + line(407, 161, 383, 214, ink, 1.6) + line(407, 161, 431, 218, ink, 1.6);
    scene += ellipse(238, 234, 40, 9, p.c) + ellipse(407, 219, 40, 9, p.c);
    scene += basket(238, 223, .73) + circle(222, 200, 10, p.a) + poly('241,202 246,180 257,183 259,208', '#7F9E79');
    scene += basket(407, 208, .73) + circle(402, 191, 8, p.a);
    scene += coinStack(464, 284, 5, .83);
  } else if (key === 'debt' && index === 0) {
    scene += framed(169, 104, 85, 72, circle(211, 140, 22, p.b) + path('M198 140h27m-8-8 8 8-8 8', 'none', p.a, 3));
    scene += shadow(323, 281, 139, 20) + table(282, 249, 167, 86, 66);
    scene += littlePaper(289, 183, 57, 48) + circle(315, 213, 9, p.a) + path('M307 213l6 6 11-13', 'none', cream, 2.5) + line(350, 189, 329, 226, darkWood, 4);
    scene += coinStack(380, 208, 5, .87) + coinStack(413, 219, 2, .7);
    scene += box(191, 264, 61, 43, 45, p.b, p.a, '#7285AB') + padlock(192, 253, .47, p.c);
    scene += path('M217 254c12-25 37 10 48-10s30 10 41-9', 'none', '#B5A890', 5) + path('M217 254c12-25 37 10 48-10s30 10 41-9', 'none', cream, 1.8);
    scene += pot(492, 255, .6, p.c, 2);
  } else if (key === 'debt' && index === 1) {
    scene += wallShelf(175, 145, 90) + box(197, 138, 23, 15, 23, cream, p.a, p.c) + box(234, 148, 23, 15, 35, cream, p.a, p.b);
    scene += shadow(327, 282, 139, 22) + table(279, 249, 180, 90, 60);
    scene += littlePaper(296, 177, 91, 58, p.b) + littlePaper(301, 171, 91, 58, cream) + poly('307,180 385,192 381,220 303,208', '#E6EBF0') + circle(343, 201, 15, p.c) + circle(343, 201, 8, cream);
    scene += path('M369 182l-5 41', 'none', '#9DAAB8', 1.3) + [0, 1, 2, 3, 4].map(i => line(368 - i, 184 + i * 7, 371 - i, 184 + i * 7, ink, 1)).join('');
    scene += box(409, 230, 35, 29, 18, cream, p.a, p.b) + box(411, 219, 35, 29, 12, cream, p.a, p.b) + coinStack(231, 256, 4, .8);
    scene += littlePaper(379, 262, 34, 20, cream) + circle(391, 273, 4, p.c);
  } else if (key === 'debt' && index === 2) {
    scene += framed(172, 103, 89, 68, path('M185 123l21 8 15 24 25-2', 'none', p.a, 4) + poly('238,148 250,153 240,160', p.a, false));
    scene += shadow(328, 285, 151, 24) + poly('191,266 319,236 464,269 332,302', '#68778A', false);
    scene += box(251, 269, 88, 63, 28, cream, p.a, p.b) + box(394, 274, 88, 63, 28, cream, p.a, p.b);
    scene += box(255, 242, 78, 59, 9, '#D6B38C', wood, '#C5A281') + box(402, 247, 78, 59, 9, '#D6B38C', wood, '#C5A281');
    scene += [0, 1, 2, 3].map(i => line(224 + i * 18, 238 + i * 4.5, 194 + i * 18, 253 + i * 4.5, darkWood, 1)).join('');
    scene += [0, 1, 2, 3].map(i => line(371 + i * 18, 243 + i * 4.5, 341 + i * 18, 258 + i * 4.5, darkWood, 1)).join('');
    scene += poly('305,250 323,254 322,287 311,281', p.c) + poly('337,258 356,263 346,283 330,277', '#B69677');
    scene += line(215, 236, 215, 200, p.a, 4) + line(285, 253, 285, 216, p.a, 4) + line(359, 254, 359, 215, p.a, 4) + line(430, 272, 430, 234, p.a, 4) + line(215, 202, 285, 218, p.a, 3) + line(359, 217, 430, 236, p.a, 3);
    scene += coinStack(426, 235, 4, .7) + box(181, 264, 31, 25, 34, p.c, '#A8774C', '#E0B477');
  } else if (key === 'business' && index === 0) {
    scene += pot(161, 255, .65, p.c, 2) + shadow(329, 283, 139, 22);
    scene += box(266, 259, 185, 88, 99, cream, p.a, p.b);
    scene += poly('196,158 274,139 451,182 373,202', cream) + poly('196,158 274,139 274,159 196,178', p.a) + poly('196,158 373,202 373,222 196,178', p.a);
    scene += [0, 1, 2, 3, 4].map(i => poly((204 + i * 34) + ',' + (160 + i * 8.5) + ' ' + (222 + i * 34) + ',' + (164.5 + i * 8.5) + ' ' + (222 + i * 34) + ',' + (184.5 + i * 8.5) + ' ' + (204 + i * 34) + ',' + (180 + i * 8.5), cream, false)).join('');
    scene += poly('227,192 304,211 304,257 227,238', '#6E9189') + poly('322,215 350,222 350,269 322,262', '#8A5E4E');
    scene += line(265, 202, 265, 247, cream, 3) + line(230, 217, 301, 234, cream, 3) + circle(341, 245, 2.5, p.b, false);
    scene += box(435, 275, 36, 28, 30, cream, p.c, '#A3BAA2') + box(456, 258, 24, 21, 24, p.b, p.a, '#D79773') + bag(194, 278, .64, p.c);
  } else if (key === 'business' && index === 1) {
    scene += shadow(330, 285, 139, 22) + box(307, 271, 90, 56, 14, cream, p.a, p.b) + line(324, 254, 324, 211, p.a, 13);
    scene += rect(203, 100, 239, 126, p.a, 8) + rect(214, 110, 216, 102, '#3D5856', 3, false) + line(235, 193, 407, 193, '#9BBDB1', 1) + line(235, 129, 235, 193, '#9BBDB1', 1);
    scene += path('M238 181l28-28 29 14 29-34 25 22 28-32 27 12', 'none', '#EFC695', 5) + circle(324, 133, 5, '#F8E8CF') + circle(377, 123, 5, '#F8E8CF');
    scene += box(185, 275, 35, 29, 32, cream, p.c, '#A4BAAA') + box(227, 285, 35, 29, 57, cream, p.c, '#A4BAAA') + box(457, 271, 35, 29, 75, cream, p.a, p.b);
    scene += coinStack(387, 290, 4, .8) + coinStack(417, 285, 2, .7);
  } else if (key === 'business' && index === 2) {
    scene += framed(161, 105, 89, 75, poly('177,143 198,134 206,115 215,134 235,142 215,150 207,170 198,151', p.b));
    scene += shadow(316, 285, 147, 22) + box(274, 269, 111, 75, 43, cream, p.a, p.b);
    scene += group(poly('281,178 333,151 350,199 291,208', p.c) + ellipse(342, 175, 13, 26, '#D0DDD1') + ellipse(342, 175, 6, 17, '#506D63') + poly('279,179 291,208 266,212 258,184', p.b) + poly('286,209 304,205 306,230 292,232', darkWood), 'rotate(-12 302 194)');
    scene += path('M381 140l15-12M390 163l22-3M385 187l19 11', 'none', p.a, 3);
    scene += box(431, 283, 43, 34, 32, cream, p.a, p.b) + box(458, 260, 43, 34, 32, cream, p.a, p.b) + box(438, 237, 43, 34, 32, cream, p.a, p.b);
    scene += bag(203, 274, .78, p.c) + littlePaper(219, 220, 25, 29, cream);
  } else if (key === 'portfolio' && index === 0) {
    scene += framed(174, 103, 80, 68, [0, 1, 2].map(i => rect(187 + i * 20, 145 - i * 10, 13, 16 + i * 10, [p.a, p.c, p.b][i], 1)).join(''));
    scene += shadow(331, 285, 146, 22) + box(234, 267, 236, 72, 32, cream, p.a, p.b);
    scene += pot(234, 235, .68, p.c, 0) + pot(326, 255, .82, '#BD986E', 1) + pot(420, 278, .74, p.a, 2);
    scene += box(160, 277, 35, 29, 29, cream, p.a, p.b) + box(178, 262, 24, 21, 23, cream, p.c, '#C9BBD0');
    scene += wallShelf(405, 146, 77) + box(432, 143, 24, 20, 26, cream, p.a, p.b) + box(468, 152, 17, 17, 17, cream, p.c, '#C6B8CD');
  } else if (key === 'portfolio' && index === 1) {
    scene += framed(169, 101, 92, 82, circle(215, 142, 30, p.a) + path('M215 142V112A30 30 0 0 1 244 150Z', p.c, ink, 1.7) + path('M215 142l29 8a30 30 0 0 1-48 18Z', p.b, ink, 1.7));
    scene += shadow(337, 283, 141, 22) + box(266, 261, 204, 93, 34, cream, p.a, p.b);
    scene += box(259, 227, 55, 60, 21, '#D7E2BF', p.a, p.b) + box(321, 243, 55, 60, 21, '#DACAE2', p.c, '#B7A1C4') + box(383, 258, 55, 60, 21, '#E6C7A1', '#B89467', '#D6B083');
    scene += box(253, 200, 25, 24, 32, cream, p.a, p.b) + box(281, 207, 25, 24, 32, cream, p.a, p.b) + box(314, 216, 25, 24, 24, cream, p.c, '#C6B4CE') + box(343, 223, 25, 24, 24, cream, p.c, '#C6B4CE') + box(381, 233, 25, 24, 17, cream, '#B98E5C', '#DABC93');
    scene += pot(491, 263, .58, p.c, 0);
  } else if (key === 'portfolio' && index === 2) {
    scene += framed(172, 99, 96, 71, path('M187 134h64M197 122l-12 12 12 12M241 122l12 12-12 12', 'none', p.a, 3));
    scene += shadow(336, 286, 148, 22) + box(227, 269, 244, 68, 32, cream, p.a, p.b);
    scene += box(227, 239, 63, 52, 9, '#D8E2BF', p.a, p.b) + box(316, 261, 63, 52, 9, '#D5C4DE', p.c, '#AF99BD') + box(403, 283, 63, 52, 9, '#EBD2AD', '#B58D59', '#D4B084');
    scene += box(225, 228, 27, 27, 35, cream, p.a, p.b) + box(254, 235, 27, 27, 35, cream, p.a, p.b) + box(225, 191, 27, 27, 24, cream, p.a, p.b);
    scene += box(314, 250, 27, 27, 35, cream, p.c, '#C2ACCC') + box(343, 257, 27, 27, 35, cream, p.c, '#C2ACCC') + box(402, 272, 27, 27, 35, cream, '#B58D59', '#D4B084') + box(431, 279, 27, 27, 35, cream, '#B58D59', '#D4B084');
    scene += box(336, 177, 29, 27, 27, cream, p.a, p.b) + path('M283 168q52-46 105 13', 'none', p.c, 3) + poly('379,174 391,184 390,168', p.c, false);
  } else if (key === 'flags' && index === 0) {
    scene += framed(167, 102, 84, 77, poly('183,120 231,125 226,164 178,159', cream) + poly('205,127 211,139 224,142 213,150 211,163 202,153 189,154 194,141 188,130', p.a));
    scene += shadow(327, 282, 138, 22) + table(287, 248, 165, 89, 61);
    scene += box(308, 189, 79, 54, 49, cream, p.b, p.a) + poly('287,153 366,173 384,159 306,139', p.b) + poly('254,167 286,153 308,159 276,173', cream) + path('M313 167q3-23 18-13v21q0 12-10 7', 'none', p.c, 5);
    scene += group(circle(352, 166, 35, '#EAF0DF88') + circle(352, 166, 27, '#FFFFFF13') + path('M376 190l36 36', 'none', darkWood, 14) + path('M376 190l36 36', 'none', p.c, 8) + path('M329 158q7-15 17-17', 'none', cream, 4), 'translate(-18 -8)');
    scene += mask(432, 236, .62) + coinStack(233, 256, 3, .72);
  } else if (key === 'flags' && index === 1) {
    scene += line(210, 105, 210, 122, p.a, 2) + mask(210, 145, 1.1);
    scene += shadow(329, 283, 141, 21) + table(292, 250, 168, 89, 62);
    scene += box(302, 196, 78, 50, 20, cream, p.a, p.b) + group(rect(277, 146, 87, 22, ink, 10) + rect(277, 146, 22, 32, p.c, 8) + rect(342, 146, 22, 32, p.c, 8), 'rotate(14 320 163)');
    scene += path('M360 179c33-2 25 28 11 22s-19 11-5 12 16 12 1 15', 'none', ink, 3);
    scene += [0, 1, 2].map(r => [0, 1, 2].map(c => rect(289 + c * 13, 181 + r * 9, 8, 5, cream, 1, false)).join('')).join('');
    scene += littlePaper(403, 183, 49, 59, cream) + poly('423,193 437,208 424,222 411,207', p.b) + poly('419,218 427,219 430,235 422,230 415,233', p.a) + poly('435,219 447,221 443,235 432,233', p.c);
    scene += padlock(222, 271, .67, p.a) + pot(487, 263, .56, p.c, 1);
  } else if (key === 'pause' && index === 0) {
    scene += clock(218, 132, 41) + wallShelf(397, 156, 80) + pot(442, 159, .4, p.c, 2);
    scene += shadow(309, 283, 132, 23) + chair(306, 249, 1.13);
    scene += table(427, 270, 51, 49, 53) + ellipse(426, 219, 23, 11, cream) + ellipse(426, 215, 18, 8, p.a) + rect(420, 209, 5, 10, cream, 1, false) + rect(429, 211, 5, 10, cream, 1, false);
    scene += box(185, 271, 42, 35, 23, cream, p.c, '#AFBCA6') + poly('160,250 201,260 200,266 159,256', '#E7D6B8') + poly('166,240 206,250 201,260 160,250', cream);
    scene += pot(496, 270, .72, p.c, 0);
  } else if (key === 'pause' && index === 1) {
    scene += framed(162, 102, 116, 87, rect(172, 112, 96, 67, '#C6DAD1', 0, false) + circle(245, 132, 12, '#EFCE96', false) + poly('172,162 198,136 231,173 251,153 268,170 268,179 172,179', '#8FA78F', false) + line(220, 112, 220, 179, cream, 3));
    scene += shadow(333, 285, 140, 21) + chair(310, 252, 1.14) + pot(465, 264, .95, p.c, 0);
    scene += table(218, 264, 49, 45, 53) + ellipse(217, 212, 18, 7, cream) + rect(204, 192, 24, 19, '#E3C19C', 4) + ellipse(216, 192, 12, 4, '#B58761') + path('M228 195q16-2 9 10h-8', 'none', '#B58761', 3) + path('M211 181q-5-7 1-12m9 12q-5-7 1-12', 'none', '#A69BAD', 1.3);
    scene += poly('280,218 309,224 331,215 335,239 312,247 282,239', cream) + line(309, 224, 312, 247, '#CABBA6', 1.5);
    scene += box(393, 282, 40, 31, 13, cream, p.a, p.b) + box(391, 267, 42, 29, 7, '#D7C8DF', p.a, p.b);
  } else if (key === 'security' && index === 0) {
    scene += framed(166, 101, 91, 75, littlePaper(185, 113, 42, 49, cream) + path('M184 121l19 23 23-15', 'none', p.a, 1.8) + circle(204, 143, 7, p.c));
    scene += shadow(340, 283, 137, 22) + box(298, 271, 130, 88, 130, cream, p.a, p.b);
    scene += poly('219,163 327,189 327,279 219,253', '#D4DFDF') + poly('231,177 316,198 316,265 231,244', '#71858D');
    scene += littlePaper(247, 195, 43, 51, cream) + poly('242,197 272,218 290,204', '#D7B179') + littlePaper(268, 205, 38, 41, p.b);
    scene += poly('328,178 390,144 390,244 328,279', p.a) + poly('340,186 379,165 379,237 340,260', p.b) + circle(359, 211, 16, cream) + circle(359, 211, 7, p.a) + line(359, 197, 359, 225, p.a, 3) + line(345, 211, 373, 211, p.a, 3);
    scene += shield(419, 263, .87, p.c) + box(180, 277, 37, 27, 28, cream, p.c, '#95C1AF');
  } else if (key === 'security' && index === 1) {
    scene += wallShelf(165, 145, 89) + box(200, 143, 38, 30, 30, cream, p.a, p.b) + padlock(200, 130, .35, p.c);
    scene += shadow(329, 283, 137, 22) + box(290, 268, 132, 86, 33, cream, p.a, p.b);
    scene += box(316, 230, 55, 47, 12, cream, p.a, p.b) + phone(288, 108, 78, 132) + shield(328, 174, .79, p.c);
    scene += box(435, 270, 55, 41, 58, cream, p.a, p.b) + poly('407,224 443,233 443,267 407,258', '#DCE6E2');
    scene += [0, 1, 2].map(r => [0, 1, 2].map(c => circle(415 + c * 10, 234 + r * 9 + c * 2.3, 2, p.a, false)).join('')).join('');
    scene += circle(234, 258, 16, p.c) + circle(234, 258, 8, cream) + path('M246 268l29 19 9-11-8-5-5 5-17-14', p.c) + pot(488, 254, .55, p.c, 1);
  }
  out.push(key === 'portfolio' ? group(scene, 'translate(0 -18)') : scene);
  // Front jambs and sill overlap the room, so it remains a believable window.
  out.push(poly('36,37 48,45 48,311 36,326', '#D8C6AF', false));
  out.push(poly('592,45 604,37 604,326 592,311', '#AA9279', false));
  out.push(poly('36,316 49,307 592,307 604,316 604,332 36,332', '#E5D4BB'));
  out.push(poly('49,307 592,307 578,315 61,315', cream, false));
  out.push(line(49, 46, 590, 46, '#FFF9E8', 2), line(47, 50, 47, 305, '#FFF9E8', 2), line(59, 326, 579, 326, '#AF977D', 1.1));
  const complete = ['complete', 'completed', 'done', 'passed'].includes(String(status));
  if (complete) out.push(circle(573, 58, 14, p.c), path('M566 58l5 5 9-11', 'none', cream, 2.7));
  out.push('</svg>');
  return out.join('');
}
