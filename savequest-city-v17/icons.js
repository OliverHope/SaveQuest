/* Local icon adapter for the standalone demo. The host's Lucide takes priority. */
(()=>{
  'use strict';
  if(globalThis.lucide)return;
  const shapes={
    house:'<path d="M3 11 12 3l9 8M5 10v11h14V10M9 21v-7h6v7"/>',
    landmark:'<path d="m3 8 9-5 9 5H3Zm0 13h18M5 18V11m7 7V11m7 7V11M4 18h16"/>',
    'hand-coins':'<circle cx="16" cy="6" r="3"/><path d="M16 4.5v3M3 14h4l4 3h5a2 2 0 0 0 0-4h-5M3 21h5l11-3 3-5M3 13v9"/>',
    'building-2':'<path d="M4 21V5l10-2v18M14 9h6v12M2 21h20M8 7v1m0 4v1m0 4v1m3-11v1m0 4v1m0 4v1m6-4v1m0 3v1"/>',
    'chart-pie':'<path d="M11 3a9 9 0 1 0 10 10H11V3Zm3 0v7h7a9 9 0 0 0-7-7Z"/>',
    flag:'<path d="M5 22V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
    'clock-3':'<circle cx="12" cy="12" r="9"/><path d="M12 6v6h5"/>',
    'shield-check':'<path d="m12 2 9 4v6c0 5-6 9-9 10-3-1-9-5-9-10V6l9-4Zm-5 10 3 3 7-7"/>',
    sparkles:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Zm7-1v4m-2-2h4M4 19v4m-2-2h4"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    'circle-check':'<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
    newspaper:'<path d="M4 4h16v16H4V4Zm3 4h4v4H7V8Zm7 0h3m-3 4h3M7 16h10"/>',
    x:'<path d="m6 6 12 12M18 6 6 18"/>',
    'arrow-right':'<path d="M3 12h17m-7-7 7 7-7 7"/>',
    'arrow-left':'<path d="M21 12H4m7-7-7 7 7 7"/>',
    trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3a5 5 0 0 0 5 5m9-8h4v3a5 5 0 0 1-5 5M12 14v7m-5 0h10"/>',
    'lock-keyhole-open':'<rect x="5" y="10" width="14" height="12" rx="2"/><path d="M9 10V6a4 4 0 0 1 8 0m-5 9v3"/><circle cx="12" cy="14" r="1"/>',
    wallet:'<path d="M4 6V4h15v4M4 6h16v15H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm11 6h7v5h-7v-5Z"/><circle cx="18" cy="14.5" r=".5"/>',
    'piggy-bank':'<path d="M5 8 4 4l5 2a9 9 0 0 1 11 6h2v5h-3l-1 4h-3l-1-3H9l-1 3H5l-1-5a6 6 0 0 1 1-8Zm5-1h4M2 11l-1-1"/><circle cx="17" cy="11" r=".5"/>'
  };
  const size=value=>Number.isFinite(Number(value))&&Number(value)>0&&Number(value)<=128?String(Number(value)):'24';
  function createIcons(options={}){
    const root=options.root||globalThis.document;
    if(!root||typeof root.querySelectorAll!=='function')return;
    const attrs=options.attrs||{},width=size(attrs.width),height=size(attrs.height);
    for(const placeholder of root.querySelectorAll('[data-lucide]')){
      const name=placeholder.getAttribute('data-lucide');
      if(!Object.prototype.hasOwnProperty.call(shapes,name))continue;
      if(placeholder.getAttribute('data-sq-icon-rendered')===name&&placeholder.querySelector('svg'))continue;
      placeholder.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="'+width+'" height="'+height+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:block">'+shapes[name]+'</svg>';
      placeholder.setAttribute('data-sq-icon-rendered',name);placeholder.setAttribute('aria-hidden','true');
      placeholder.style.display='inline-flex';placeholder.style.fontStyle='normal';placeholder.style.lineHeight='0';placeholder.style.verticalAlign='middle';placeholder.style.flexShrink='0';
    }
  }
  globalThis.lucide=Object.freeze({createIcons});
})();
