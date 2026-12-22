// Hullvinduet: tydelig hullnummer, par og index øverst, og tegning og video i samme vindu.
// Claude-visningen tillater ikke innebygd video. Der står den vanlige lenken til YouTube i stedet.
customElements.whenDefined('eiendom-velger').then(() => {
  const rot = document.querySelector('eiendom-velger').shadowRoot;
  const kanVideo = !/(^|\.)(claude\.ai|claudeusercontent\.com|claude\.site)$/.test(location.hostname) && location.origin !== 'null';
  const mobil = matchMedia('(max-width: 640px), (orientation: landscape) and (max-height: 500px)');
  const lag = (navn, egenskaper, ...barn) => { const e = Object.assign(document.createElement(navn), egenskaper); e.append(...barn); return e; };

  const stil = new CSSStyleSheet();
  stil.replaceSync(`
    .panel[data-hull]{--ev-bg:#fff}
    .panel[data-hull] .panel-head{align-items:center;gap:28px;padding:16px 28px;border:0;background:var(--par);color:#fff}
    .panel[data-hull] .sheet-handle{background:var(--par)}
    .panel[data-hull] .sheet-handle span{background:#ffffff80}
    .panel[data-hull] .panel-title{white-space:nowrap;font-size:40px;line-height:1;font-weight:600}
    .panel[data-hull] .badge{display:none}
    .panel[data-hull] .panel-close{margin:0 -10px 0 auto;width:44px;height:44px;color:#fff}
    .panel[data-hull] .panel-close:hover{background:#ffffff26}
    .panel[data-hull] .panel-close:focus-visible{outline-color:#fff;box-shadow:none}
    .tall{display:flex;gap:24px;margin:0;padding-left:28px;border-left:1px solid #ffffff59}
    .tall div{display:flex;align-items:baseline;gap:7px}
    .tall dt{font-size:16px}
    .tall dd{margin:0;font-size:28px;line-height:1;font-weight:600}
    .panel[data-hull] h3{margin:0 0 4px;font-size:18px;line-height:1.3;font-weight:600}
    .panel[data-hull] .fact{align-items:baseline;padding:5px 0}
    .panel[data-hull] .fact dd{font-weight:500;font-variant-numeric:tabular-nums}
    .panel[data-hull] .fact-skjult{display:none}
    .panel[data-hull] .fact-lengst :is(dt,dd){font-size:20px;font-weight:600;color:var(--ev-fg)}
    .guide p{margin:0;font-size:17px;line-height:1.5;color:#454b33}
    .guide{padding-bottom:4px}
    .galleri{display:flex;grid-area:faner;gap:4px;padding:4px;border-radius:10px;background:#eef0e6}
    .galleri button{flex:1;min-height:44px;border:0;border-radius:7px;background:none;color:#454b33;font:inherit;font-size:16px;font-weight:500;cursor:pointer}
    .galleri button[aria-pressed=true]{background:#fff;color:#20260f;font-weight:600;box-shadow:0 1px 3px #20260f33}
    .galleri button:focus-visible{outline:3px solid #2f5d34;outline-offset:1px}
    .film{grid-area:film;width:100%;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#20260f}
    .film iframe{display:block;width:100%;height:100%;border:0}
    .film .til-youtube{display:grid;place-items:center;height:100%;color:#fff;font-size:18px;font-weight:600}
    .panel-body:not([data-vis=video]) .film,.panel-body[data-vis=video] :is(.detail-media,.detail-side,.detail-main){display:none}
    .lengde-tittel{margin-bottom:-12px!important}
    .panel[data-video] .files-block{display:none}
    @media (min-width: 641px) and (min-height: 501px), (min-width: 641px) and (orientation: portrait){
      .galleri:not(.har-video){display:none}
      .galleri .bare-mobil{display:none}
      .panel[data-mode=modal][data-hull]{width:min(880px,100vw - 48px)}
      .panel[data-mode=modal][data-hull] .panel-body{grid-template:"faner side" auto "media side" 1fr "media main" auto "media steps" auto/minmax(0,350px) minmax(0,1fr);gap:14px 32px;padding:20px 28px 24px}
      .panel[data-mode=modal][data-hull] .panel-body[data-vis=video]{grid-template:"faner" auto "film" auto "steps" auto/minmax(0,1fr)}
      .panel[data-hull].is-portrait .slide{height:min(620px,100dvh - 238px)}
      .panel[data-hull] .slide img{border-radius:8px}
      .panel[data-hull] .film{max-height:calc(100dvh - 290px);width:auto;margin-inline:auto;max-width:100%}
      .panel-body[data-vis=video] .film{width:min(100%,(100dvh - 290px)*16/9)}
    }
    @media (max-width: 640px), (orientation: landscape) and (max-height: 500px){
      .panel[data-hull] .panel-head{gap:18px;padding:4px 18px 14px}
      .panel[data-hull] .panel-title{font-size:32px}
      .tall{gap:16px;padding-left:18px}
      .tall dd{font-size:24px}
      .galleri{order:-2}.film{order:-1}
      .guide,.lengde-tittel{order:0}
      .panel[data-hull].is-portrait .detail-media{order:1}.panel[data-hull] .files-block{order:2}.panel[data-hull] .steps{order:3}
      .panel[data-hull].is-portrait .panel-body{display:flex;flex-direction:column;align-items:stretch;gap:16px;padding:14px 20px 24px}
      .panel[data-hull].is-portrait .detail-media{position:static}
      .panel[data-hull].is-portrait .slide{height:auto;aspect-ratio:500/900}
      .panel-body[data-vis=hullet] .detail-media,.panel-body[data-vis=tegning] :is(.guide,.facts,.lengde-tittel){display:none}
    }
    @media (max-width: 359px){
      .panel[data-hull] .panel-head{gap:12px;padding:4px 14px 12px}
      .panel[data-hull] .panel-title{font-size:27px}
      .tall{gap:12px;padding-left:12px}
      .tall dt{font-size:14px}.tall dd{font-size:20px}
    }
    @media (orientation: landscape) and (max-height: 500px){
      .panel[data-hull] .sheet-handle{display:none}
      .panel[data-hull] .panel-head{gap:14px;padding:4px 14px}
      .panel[data-hull] .panel-title{font-size:26px}
      .tall{gap:12px;padding-left:14px}
      .tall dt{font-size:14px}.tall dd{font-size:20px}
      .panel[data-hull].is-portrait .panel-body{gap:12px;padding:10px 14px 16px}
      .galleri{flex:none}
      .panel[data-hull] .film{flex:none;align-self:center;width:min(100%,(100dvh - 134px)*16/9)}
    }`);
  rot.adoptedStyleSheets = [...rot.adoptedStyleSheets, stil];

  function bygg() {
    const panel = rot.querySelector('.panel'), kropp = panel?.querySelector('.panel-body'), fakta = kropp?.querySelector('.facts');
    if (!fakta || kropp.querySelector('.galleri')) return;
    const hode = panel.querySelector('.panel-head');
    hode.querySelector('.tall')?.remove();
    const rader = [...fakta.children], index = rader.find(r => r.firstChild.textContent === 'Index');
    const par = hode.querySelector('.badge').textContent.replace('Par', '').trim();
    panel.dataset.hull = '';
    panel.style.setProperty('--par', hode.querySelector('.dot').style.getPropertyValue('--c'));
    const tall = (navn, verdi) => lag('div', {}, lag('dt', { textContent: navn }), lag('dd', { textContent: verdi }));
    hode.querySelector('.panel-close').before(lag('dl', { className: 'tall' }, tall('Par', par), tall('Index', index.lastChild.textContent)));
    index.classList.add('fact-skjult');
    rader.find(r => r !== index).classList.add('fact-lengst');
    fakta.before(lag('h3', { className: 'lengde-tittel', textContent: 'Lengder' }));
    const guide = JSON.parse(document.getElementById('kartdata').textContent).guide;
    fakta.previousSibling.before(lag('section', { className: 'guide' }, lag('h3', { textContent: guide.tittel }), lag('p', { textContent: guide.tekst })));

    const lenke = kropp.querySelector('.files a[href*="youtube.com/watch"]'), video = kanVideo && lenke;
    panel.toggleAttribute('data-video', !!video);
    const film = lag('div', { className: 'film' }), faner = lag('div', { className: 'galleri' + (video ? ' har-video' : '') });
    faner.setAttribute('role', 'group');
    faner.setAttribute('aria-label', 'Velg visning');
    const vis = valg => {
      kropp.dataset.vis = valg;
      for (const k of faner.children) k.setAttribute('aria-pressed', k.dataset.valg === valg);
      film.replaceChildren(); // stopper videoen når man bytter
      if (valg === 'video') film.append(lag('iframe', {
        title: lenke.textContent,
        allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
        referrerPolicy: 'strict-origin-when-cross-origin',
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(new URL(lenke.href).searchParams.get('v'))}?autoplay=1&rel=0&playsinline=1`
      }));
      kropp.scrollTop = 0;
    };
    for (const [valg, tekst] of [['hullet', 'Hullet'], ['tegning', 'Tegning'], ...(video ? [['video', 'Video']] : [])]) {
      const k = lag('button', { type: 'button', textContent: tekst, className: valg === 'hullet' ? 'bare-mobil' : '' });
      k.dataset.valg = valg;
      k.addEventListener('click', () => vis(valg));
      faner.append(k);
    }
    kropp.querySelectorAll('.detail-media img').forEach(b => { b.loading = 'eager'; });
    kropp.prepend(faner, film);
    vis(mobil.matches ? 'hullet' : 'tegning');
  }
  // Sperrer siden innebygd video, vises lenken til YouTube der videoen skulle vært.
  document.addEventListener('securitypolicyviolation', h => {
    const film = rot.querySelector('.film'), lenke = rot.querySelector('.files a[href*="youtube.com/watch"]');
    if (!film?.firstChild || !lenke || !h.blockedURI.includes('youtube')) return;
    film.replaceChildren(lag('a', { className: 'til-youtube', href: lenke.href, target: '_blank', rel: 'noopener', textContent: 'Åpne videoen på YouTube' }));
  });
  new MutationObserver(bygg).observe(rot, { childList: true, subtree: true });
  mobil.addEventListener('change', () => { if (!mobil.matches) rot.querySelector('.panel-body[data-vis=hullet] .galleri [data-valg=tegning]')?.click(); });
  bygg();
});
