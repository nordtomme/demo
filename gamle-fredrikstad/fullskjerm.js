// Kartet i full skjerm. Liggende telefon starter slik, ellers åpnes det med knappen «Full skjerm».
// Kartet fyller hele flaten, flyttes med én finger og kan zoomes ut til hele banen synes.
customElements.whenDefined('eiendom-velger').then(() => {
  const velger = document.querySelector('eiendom-velger'), rot = velger.shadowRoot, side = document.documentElement;
  const liggende = matchMedia('(orientation: landscape) and (max-height: 500px) and (min-width: 560px)');
  const lag = (navn, egenskaper, ...barn) => { const e = Object.assign(document.createElement(navn), egenskaper); e.append(...barn); return e; };

  const ytre = new CSSStyleSheet();
  ytre.replaceSync(`
    html.full,html.full body{overflow:hidden}
    html.full eiendom-velger{position:fixed;inset:0;z-index:5;align-self:stretch;padding:0!important}
    /* Siden går helt ut til kanten av telefonen, så innholdet må holdes unna kamerautsparingen. */
    @media (orientation: landscape) and (max-height: 500px) and (min-width: 560px){
      .side{padding-left:max(8px,env(safe-area-inset-left));padding-right:env(safe-area-inset-right)}
      eiendom-velger{--ev-panel-width:calc(100vw - var(--kart) - 7px - max(8px,env(safe-area-inset-left)))}
    }`);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, ytre];
  const stil = new CSSStyleSheet();
  stil.replaceSync(`
    .full-knapp{width:auto!important;padding:0 14px;font-size:15px!important;white-space:nowrap;align-self:flex-start}
    .map-controls[data-corner$=right] .full-knapp{align-self:flex-end}
    .full-kilde{display:none}
    @media (max-width: 640px), (orientation: landscape) and (max-height: 500px){
      .map-controls{display:flex!important}
      :host(:not([data-full])) .map-controls .map-btn:not(.full-knapp){display:none}
      .map-controls .map-btn{min-width:44px;height:44px}
    }
    :host([data-full]) .map-area>:not(.map,.visually-hidden){display:none!important}
    :host([data-full]) .map{height:100vh;height:100dvh;aspect-ratio:auto!important;border-radius:0!important;background:#dfe3cf}
    :host([data-full]) .map-stage{inset:0 auto auto 0;width:var(--b);height:var(--h)}
    :host([data-full]) .map-controls{inset:calc(10px + env(safe-area-inset-top)) auto auto calc(10px + env(safe-area-inset-left))}
    :host([data-full]) .map-controls .full-knapp{align-self:flex-start}
    :host([data-full]) .full-kilde{display:block;position:absolute;z-index:2;right:env(safe-area-inset-right);bottom:0;margin:0;padding:3px 10px calc(3px + env(safe-area-inset-bottom));border-radius:6px 0 0 0;background:#ffffffd9;color:#454b33;font-size:12px;line-height:1.4}
    .full-kilde a{color:#2f5d34}
    @media (orientation: landscape) and (max-height: 500px){
      .panel[data-mode=panel]{padding-right:env(safe-area-inset-right)}
      .panel[data-hull] .panel-head{box-shadow:env(safe-area-inset-right) 0 0 var(--par)}
    }`);
  rot.adoptedStyleSheets = [...rot.adoptedStyleSheets, stil];

  function koble(kart) {
    const { root, stage, model: { view } } = kart, forhold = view.width / view.height;
    const vanlig = { clamp: kart.clamp, reset: kart.reset, updateIcons: kart.updateIcons, touchPan: kart.touchPan };
    let full = false, automatisk = false, vilHaFull = true, rullet = 0;
    const flate = () => ({ b: root.clientWidth, h: root.clientHeight });
    const grunn = () => { const { b, h } = flate(), w = Math.min(b, h * forhold); return { w, h: w / forhold }; };
    // Delen av skjermen som ikke er dekket av hullvinduet på telefon.
    const synlig = () => {
      const { b, h } = flate(), panel = rot.querySelector('.panel[data-mode=panel].is-open');
      if (!panel) return { b, h };
      return panel.offsetWidth < b ? { b: b - panel.offsetWidth, h } : { b, h: Math.max(120, h - panel.offsetHeight) };
    };
    const mål = () => { const g = grunn(); stage.style.setProperty('--b', g.w + 'px'); stage.style.setProperty('--h', g.h + 'px'); };

    kart.clamp = function () {
      if (!full) return vanlig.clamp.call(this);
      const g = grunn(), s = synlig(), innenfor = (t, plass, lengde) => lengde <= plass ? (plass - lengde) / 2 : Math.min(0, Math.max(plass - lengde, t));
      this.tx = innenfor(this.tx, s.b, g.w * this.scale);
      this.ty = innenfor(this.ty, s.h, g.h * this.scale);
    };
    kart.reset = function () {
      if (!full) return vanlig.reset.call(this);
      if (!root.clientHeight) return;
      mål();
      const { b, h } = flate(), g = grunn();
      this.scale = Math.max(b / g.w, h / g.h);
      // Starter midt på banen, ikke midt på kartbildet.
      const midt = n => { const v = this.markers.map(m => m[n]); return (Math.min(...v) + Math.max(...v)) / 2 * g.w * this.scale / view.width; };
      this.tx = b / 2 - midt('x');
      this.ty = h / 2 - midt('y');
      this.applyTransform();
      visValgt();
    };
    kart.updateIcons = function () {
      if (!full) return vanlig.updateIcons.call(this);
      const bredde = grunn().w * this.scale, t = bredde / view.width, størrelse = Math.max(20, Math.min(30, bredde / 26)) / 28;
      for (const { g, x, y } of this.markers) g.setAttribute('transform', `translate(${x} ${y}) scale(${størrelse / t})`);
    };
    // Flytter kartet så det valgte hullet ligger midt i den synlige delen.
    function visValgt() {
      const id = velger.hasAttribute('data-panel-open') && location.hash.match(/^#hull-(.+)$/)?.[1];
      const m = id && kart.markers.find(m => m.g.parentNode.dataset.id === id);
      if (!full || !m) return;
      const t = grunn().w * kart.scale / view.width, s = synlig();
      kart.tx = s.b / 2 - m.x * t;
      kart.ty = s.h / 2 - m.y * t;
      kart.applyTransform();
    }

    const knapp = lag('button', { type: 'button', className: 'map-btn full-knapp' });
    kart.controls.prepend(knapp);
    root.append(lag('p', { className: 'full-kilde' }, 'Demo fra ', lag('a', { href: 'https://imagemap.app/', textContent: 'imagemap.app' }), '. Kart: © ',
      lag('a', { href: 'https://www.openstreetmap.org/copyright', textContent: 'OpenStreetMap' }), ', Overture Maps'));
    const merk = () => { knapp.textContent = !full ? 'Full skjerm' : liggende.matches ? 'Scorekort' : 'Lukk full skjerm'; };

    function sett(på, auto = false) {
      automatisk = på && auto;
      if (på === full) return merk();
      if (på) rullet = scrollY;
      full = på;
      velger.toggleAttribute('data-full', på);
      side.classList.toggle('full', på);
      document.querySelectorAll('header, .kort, footer').forEach(e => { e.inert = på; });
      merk();
      kart.setTouchPan(på ? 'one-finger-when-zoomed' : vanlig.touchPan);
      kart.reset();
      if (!på) { kart.placeControls(); scrollTo(0, rullet); }
    }
    // Skjuler også nettleserens egne felt der telefonen tillater det (Android, ikke iPhone).
    const ekte = på => { if (matchMedia('(pointer: coarse)').matches) (på ? side.requestFullscreen?.() : document.fullscreenElement && document.exitFullscreen())?.catch?.(() => {}); };
    knapp.addEventListener('click', () => { const på = !full; if (liggende.matches) vilHaFull = på; ekte(på); sett(på); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && full && !e.defaultPrevented && !velger.hasAttribute('data-panel-open')) sett(false); });
    liggende.addEventListener('change', () => { if (liggende.matches ? vilHaFull && !full : automatisk) sett(liggende.matches, true); else merk(); });
    root.addEventListener('wheel', e => {
      if (!full || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const r = root.getBoundingClientRect(), d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      kart.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.max(-100, Math.min(100, d)) * .003));
    }, { passive: false, capture: true });
    new ResizeObserver(() => { if (full) { mål(); kart.applyTransform(); } }).observe(root);
    const etterPanel = () => requestAnimationFrame(() => velger.hasAttribute('data-panel-open') ? visValgt() : full && kart.applyTransform());
    new MutationObserver(etterPanel).observe(velger, { attributes: true, attributeFilter: ['data-panel-open'] });
    addEventListener('hashchange', etterPanel);
    rot.addEventListener('click', e => { if (e.target.closest?.('.steps')) etterPanel(); });
    merk();
    kart.placeControls();
    if (liggende.matches) sett(true, true);
  }

  const klar = () => velger.map?.root?.isConnected && (koble(velger.map), true);
  if (!klar()) { const o = new MutationObserver(() => { if (klar()) o.disconnect(); }); o.observe(rot, { childList: true, subtree: true }); }
});
