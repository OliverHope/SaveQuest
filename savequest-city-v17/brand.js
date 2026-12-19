/* Local identity marks for SaveQuest's fictional companies and instruments. */
const SaveQuestBrand = (() => {
  const brands = {
    pixel: {ink:['#a34731','#ffc0a6'],paper:['#f7e1d5','#4a332d'],shape:'<path d="M13 11h18v6h6v12h-6v6H19v8h-6z" fill="currentColor"/><path d="M21 19h8v8h-8z" fill="var(--sq-brand-paper)"/>',description:'Makes video games and earns money from players.'},
    nova: {ink:['#66529b','#d7c6ff'],paper:['#eae3f6','#373047'],shape:'<ellipse cx="25" cy="26" rx="17" ry="8" transform="rotate(-35 25 26)"/><ellipse cx="25" cy="26" rx="17" ry="8" transform="rotate(35 25 26)"/><circle cx="25" cy="26" r="4" fill="currentColor" stroke="none"/>',description:'Builds AI software for businesses.'},
    cloudline: {ink:['#326d89','#a7d8ee'],paper:['#dfedf1','#273e48'],shape:'<path d="M9 29l30-15-9 12-9 1-4 9-4-7z" fill="currentColor" stroke="none"/><path d="M25 35h13M29 40h8"/>',description:'Runs passenger flights and sells airline tickets.'},
    terra: {ink:['#8c6229','#efcf92'],paper:['#f3e8cd','#433a29'],shape:'<path d="M10 34l11-19 8 12 5-7 9 14"/><path d="M11 40h31M20 33h12"/>',description:'Produces energy; fuel prices affect its business.'},
    green: {ink:['#356a48','#badba5'],paper:['#dfebd8','#2e412f'],shape:'<path d="M38 12C18 10 10 22 17 34c13 7 24-2 21-22Z"/><path d="M14 40l18-20M22 30h10M23 29V19"/>',description:'Builds and operates renewable energy projects.'},
    fresh: {ink:['#a34f49','#ffbdb2'],paper:['#f5e1d9','#49312e'],shape:'<path d="M12 24h28l-4 17H16z"/><path d="M19 24v-6a7 7 0 0 1 14 0v6M22 29v7M30 29v7"/>',description:'Sells everyday groceries through its stores.'},
    med: {ink:['#32747b','#a8e1de'],paper:['#deefeb','#293f40'],shape:'<path d="M20 11h12v10h10v12H32v10H20V33H10V21h10z" fill="currentColor" stroke="none"/>',description:'Develops medicines and healthcare products.'},
    citybank: {ink:['#47658c','#bdd5f5'],paper:['#e2e9f2','#2e3b4d'],shape:'<path d="M11 20l15-9 15 9M12 40h28M17 25v10M26 25v10M35 25v10"/><path d="M10 20h32"/>',description:'Earns money from lending and banking services.'},
    route: {ink:['#936522','#f1d08d'],paper:['#f2e7cb','#433b2b'],shape:'<path d="M13 38V21a7 7 0 0 1 7-7h14M28 8l7 6-7 6M13 38h22"/><circle cx="13" cy="38" r="4" fill="var(--sq-brand-paper)"/><circle cx="37" cy="38" r="4" fill="currentColor" stroke="none"/>',description:'Moves goods for shops and other businesses.'},
    chip: {ink:['#6d578c','#dec8f6'],paper:['#ece3f2','#3c3048'],shape:'<rect x="15" y="15" width="22" height="22" rx="3"/><path d="M21 9v6M31 9v6M21 37v6M31 37v6M9 21h6M9 31h6M37 21h6M37 31h6"/><path d="M22 22h8v8h-8z" fill="currentColor" stroke="none"/>',description:'Designs chips used in electronics and computing.'},
    sovereign: {ink:['#487665','#bcdcc4'],paper:['#e2ecdf','#2f4238'],shape:'<path d="M11 22l15-11 15 11M12 41h28M17 27v9M26 27v9M35 27v9M11 22h30"/><path d="M22 9V5h8"/>',description:'A loan to the fictional city government.'},
    corporate: {ink:['#816333','#e7d19f'],paper:['#eee6d4','#403a2c'],shape:'<path d="M12 19l14-8 14 8v17l-14 8-14-8zM12 19l14 8 14-8M26 27v17M20 15l14 8"/>',description:'A loan to the fictional Route Delivery business.'},
    highyield: {ink:['#9b5541','#ffc3a5'],paper:['#f3e1d2','#47352c'],shape:'<path d="M11 13l15 29 15-29h-9l-6 13-6-13z" fill="currentColor" stroke="none"/>',description:'A higher-risk loan to Venture Works.'},
    deposit: {ink:['#46744b','#c1dfa8'],paper:['#e1ebd8','#30412d'],shape:'<path d="M14 19h24v22H14zM11 19h30M18 11h16v8"/><path d="M20 27h12M26 24v12"/>',description:'Cash set aside for a fixed term and annual rate.'},
    broad: {ink:['#46766d','#b0ded0'],paper:['#dfeee5','#2b423a'],shape:'<circle cx="26" cy="26" r="16"/><path d="M10 26h32M26 10c-12 8-12 24 0 32 12-8 12-24 0-32Z"/>',description:'A fund holding shares in all ten city companies.'},
    tech: {ink:['#62598f','#d4cdf9'],paper:['#e8e4f2','#36324a'],shape:'<path d="M15 15l22 22M37 15L15 37"/><circle cx="15" cy="15" r="5" fill="var(--sq-brand-paper)"/><circle cx="37" cy="15" r="5" fill="var(--sq-brand-paper)"/><circle cx="15" cy="37" r="5" fill="var(--sq-brand-paper)"/><circle cx="37" cy="37" r="5" fill="var(--sq-brand-paper)"/>',description:'A fund combining three technology-related companies.'},
    energy: {ink:['#946a2b','#efcf92'],paper:['#f0e7ce','#433c2a'],shape:'<path d="M29 9L13 29h11l-2 14 17-22H28z" fill="currentColor" stroke="none"/>',description:'A fund holding conventional and renewable energy businesses.'},
    defensive: {ink:['#577250','#c6dfa7'],paper:['#e5ecd9','#37432f'],shape:'<path d="M26 10l15 6v11c0 8-9 14-15 17-6-3-15-9-15-17V16z"/><path d="M19 26l5 5 10-11"/>',description:'A fund combining grocery and healthcare shares.'},
    balanced: {ink:['#4b7181','#bbdce9'],paper:['#e2eced','#2f4046'],shape:'<rect x="11" y="11" width="12" height="30" rx="3"/><rect x="29" y="11" width="12" height="12" rx="3" fill="currentColor"/><rect x="29" y="29" width="12" height="12" rx="3"/>',description:'A fund combining shares and government and corporate bonds.'},
    index: {ink:['#456b55','#c1dda9'],paper:['#e5eddb','#344430'],shape:'<path d="M11 37l10-9 8 3 12-17M33 14h8v8"/><path d="M11 12v30h31"/>',description:'The price of a basket of ten fictional city companies.'}
  };
  const key=id=>['short','standard','long'].includes(id)?'deposit':id;
  function icon(id){const b=brands[key(id)]||brands.index;return '<svg data-company-icon="'+id+'" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="--sq-brand-paper:light-dark('+b.paper[0]+','+b.paper[1]+');color:light-dark('+b.ink[0]+','+b.ink[1]+')"><rect width="52" height="52" rx="13" fill="var(--sq-brand-paper)" stroke="none"/>'+b.shape+'</svg>';}
  return Object.freeze({icon,description:id=>brands[key(id)]?.description||'A fictional instrument in the SaveQuest economy.'});
})();
globalThis.SaveQuestBrand=SaveQuestBrand;

/* A single clear symbol at the scale of a lesson window. Full art stays in lessons. */
function SaveQuestLessonIcon(id,index,status){
  const symbols={
    money:['<path d="M14 22h32v25H14zM14 22v-6h27v6"/><path d="M37 31h10v9H37z"/><circle cx="41" cy="35.5" r="1" fill="currentColor" stroke="none"/>','<path d="M16 23h32l-4 26H20zM24 23v-5a8 8 0 0 1 16 0v5"/>','<circle cx="32" cy="32" r="19"/><circle cx="32" cy="32" r="10"/><path d="M32 32L49 15M43 15h6v6"/>'],
    bank:['<path d="M11 25l21-13 21 13M13 50h38M20 30v14M32 30v14M44 30v14M11 25h42"/>','<circle cx="23" cy="23" r="5"/><circle cx="41" cy="41" r="5"/><path d="M45 16L19 48"/>','<path d="M14 48V34h10v14M27 48V25h10v23M40 48V15h10v33"/><path d="M12 52h42"/>'],
    debt:['<path d="M15 13h27l7 7v32H15zM39 13v11h10M23 32h17M23 40h12"/>','<path d="M14 16h36v32H14zM14 24h36M23 34h18M23 41h10"/><path d="M24 16v-5M40 16v-5"/>','<path d="M32 12l21 8v14c0 10-13 17-21 21-8-4-21-11-21-21V20zM32 24v12"/><circle cx="32" cy="44" r="1.7" fill="currentColor" stroke="none"/>'],
    business:['<path d="M32 12v20h20A20 20 0 0 0 32 12ZM25 19a20 20 0 1 0 20 20H25z"/>','<path d="M13 48V15M13 48h39M20 37l10-11 9 7 13-18"/>','<path d="M18 14h29v38H18zM25 25l3 3 6-7M38 25h3M25 39l3 3 6-7M38 39h3"/>'],
    portfolio:['<rect x="14" y="14" width="14" height="14" rx="2"/><rect x="36" y="14" width="14" height="14" rx="2"/><rect x="14" y="36" width="14" height="14" rx="2"/><rect x="36" y="36" width="14" height="14" rx="2"/>','<path d="M15 14h34v37H15zM15 26h34M28 26v25M40 26v25"/>','<path d="M18 17a22 22 0 0 1 35 15M53 18v14H39M46 47A22 22 0 0 1 11 32M11 46V32h14"/>'],
    flags:['<path d="M18 53V12M18 15c10-9 18 9 30-1v22c-12 10-20-8-30 1"/>'],
    pause:['<circle cx="32" cy="32" r="21"/><path d="M26 23v18M38 23v18"/>'],
    security:['<circle cx="23" cy="24" r="10"/><path d="M30 31l19 19M41 42l6-6M35 36l5-5"/>']
  };
  const lock='<rect x="19" y="29" width="26" height="23" rx="5"/><path d="M24 29V20a8 8 0 0 1 16 0v9M32 39v5"/>';
  return '<svg data-lesson-icon="'+id+':'+index+'" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(status==='locked'?lock:(symbols[id]||symbols.money)[index]||symbols.money[0])+'</svg>';
}
