const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// ---- LANGUAGE SWITCH — jumps between the English site and the /pl/ version,
  // mapping the current page to its equivalent in the other language ----
  const langSwitch = document.getElementById('langSwitch');
  if(langSwitch){
    const currentLang = document.documentElement.lang === 'pl' ? 'pl' : 'en';
    langSwitch.value = currentLang;
    langSwitch.addEventListener('change', ()=>{
      const target = langSwitch.value;
      let path = window.location.pathname;
      if(target === 'pl'){
        if(!path.startsWith('/pl/')) path = '/pl' + path;
      } else if(path.startsWith('/pl/')){
        path = path.slice(3) || '/';
      }
      window.location.href = path;
    });
  }

  // scroll reveal
  const revealEls = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries)=>{
    let batch = 0;
    entries.forEach(e=>{
      if(e.isIntersecting){
        const el = e.target;
        if(!reduceMotion){
          // cards/paragraphs that enter together cascade in, 70ms apart
          el.style.transitionDelay = (Math.min(batch++, 5) * 70) + 'ms';
          el.addEventListener('transitionend', ()=>{ el.style.transitionDelay = ''; }, {once:true});
        }
        el.classList.add('in');
        io.unobserve(el);
      }
    });
  },{threshold:.15});
  revealEls.forEach(el=>io.observe(el));

  // section progress rail
  // Each dot gets a hover bubble with the section's name: its small label
  // ("PORTFOLIO" → "Portfolio"), else its heading, else "Intro" for the hero.
  function sectionLabel(sec, i){
    const pl = document.documentElement.lang === 'pl';
    const clean = (t)=>(t || '').replace(/\s+/g, ' ').trim();
    const named = [
      ['hero', 'Intro', 'Start'], ['about-hero', 'About', 'O mnie'], ['about', pl ? 'O mnie' : 'About', 'O mnie'],
      ['testi', 'Testimonials', 'Opinie'], ['final-cta', 'Contact', 'Kontakt'], ['contact-hero', 'Contact', 'Kontakt'],
      ['cs-detail', 'Overview', 'Przegląd'], ['cs-details', 'Project details', 'Szczegóły'], ['cs-body', 'Project', 'Projekt'],
    ];
    // on the About page the photo/bio block follows the intro — call it "Bio"
    if(sec.classList.contains('about') && document.querySelector('.about-hero')) return 'Bio';
    for(const [cls, en, plName] of named){ if(sec.classList.contains(cls)) return pl ? plName : en; }
    let kicker = clean(sec.querySelector('.kicker')?.textContent).replace(/\s*·.*$/, '');
    if(kicker){
      kicker = kicker.charAt(0).toUpperCase() + kicker.slice(1).toLowerCase();
      return pl ? kicker : kicker.replace(/\bi\b/g, 'I');
    }
    const h = clean(sec.querySelector('h1, h2, h3')?.textContent);
    if(h) return h.length > 30 ? h.slice(0, 28).replace(/\s+\S*$/, '') + '…' : h;
    return (pl ? 'Sekcja ' : 'Section ') + (i + 1);
  }

  const sections = document.querySelectorAll('section');
  const rail = document.getElementById('rail');
  sections.forEach((s,i)=>{
    const d = document.createElement('div');
    d.className='dot';
    d.dataset.i=i;
    d.setAttribute('role','button');
    d.setAttribute('tabindex','0');
    const label = sectionLabel(s, i);
    d.setAttribute('aria-label', (document.documentElement.lang === 'pl' ? 'Przejdź do: ' : 'Jump to: ') + label);
    const tip = document.createElement('span');
    tip.className = 'rail-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.textContent = label;
    d.appendChild(tip);
    const jump = ()=>s.scrollIntoView({behavior:'smooth', block:'start'});
    d.addEventListener('click', jump);
    d.addEventListener('keydown', (e)=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); jump(); } });
    rail.appendChild(d);
  });
  const dots = rail.querySelectorAll('.dot');
  const railIO = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      const idx = Array.from(sections).indexOf(e.target);
      if(e.isIntersecting){ dots.forEach(d=>{ d.classList.remove('active'); d.removeAttribute('aria-current'); }); dots[idx]?.classList.add('active'); dots[idx]?.setAttribute('aria-current','true'); }
    });
  },{threshold:.5});
  sections.forEach(s=>railIO.observe(s));

  // category filter pills — shared behavior for Portfolio and Products listing pages
  function wireFilterPills(filtersId, gridId){
    const filters = document.getElementById(filtersId);
    const grid = document.getElementById(gridId);
    if(!filters || !grid) return;
    const cards = Array.from(grid.querySelectorAll('.filter-card'));
    const pills = Array.from(filters.querySelectorAll('.pill'));
    const isPl = document.documentElement.lang === 'pl';
    // Semantics: a labelled group of toggle buttons, plus a polite live
    // region so screen-reader users hear how many items are showing.
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', isPl ? 'Filtruj według kategorii' : 'Filter by category');
    const status = document.createElement('p');
    status.className = 'filter-status';
    status.setAttribute('aria-live', 'polite');
    filters.insertAdjacentElement('afterend', status);
    const countText = (n)=> isPl
      ? `Wyświetlono: ${n} z ${cards.length}`
      : `Showing ${n} of ${cards.length}`;

    // Edge fades only on the side that can still scroll (tablet/phone row)
    function updateFades(){
      const max = filters.scrollWidth - filters.clientWidth;
      filters.classList.toggle('fade-left', filters.scrollLeft > 4);
      filters.classList.toggle('fade-right', max > 4 && filters.scrollLeft < max - 4);
    }
    filters.addEventListener('scroll', updateFades, {passive:true});
    window.addEventListener('resize', updateFades);
    updateFades();

    function select(btn, focus){
      pills.forEach(b=>{ const on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      const filter = btn.dataset.filter;
      let shown = 0;
      cards.forEach(card=>{
        const match = filter === 'all' || card.dataset.category === filter;
        const wasHidden = card.classList.contains('hide');
        card.classList.toggle('hide', !match);
        if(match){ shown++; if(wasHidden || focus){ card.classList.remove('just-shown'); void card.offsetWidth; card.classList.add('just-shown'); } }
      });
      status.textContent = filter === 'all' ? '' : countText(shown);
      // keep the chosen pill fully visible in the swipeable row (scroll the
      // row itself — scrollIntoView would also jerk the page vertically)
      if(filters.scrollWidth > filters.clientWidth){
        const left = btn.offsetLeft - (filters.clientWidth - btn.offsetWidth) / 2;
        filters.scrollTo({left, behavior: reduceMotion ? 'auto' : 'smooth'});
      }
      updateDock();
    }
    pills.forEach(btn=>{
      btn.setAttribute('type', 'button');
      btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false');
      btn.addEventListener('click', ()=>select(btn, true));
    });
    // ---- Phones/tablets: floating filter dock + bottom sheet ----
    // The pill row stays where it is (no sticky strip eating screen space
    // under the floating nav). Once it scrolls away, a small glass button
    // docks at the bottom of the screen — in thumb reach — showing the
    // current category; tapping it opens a bottom sheet with every category.
    const mq = window.matchMedia('(max-width:900px)');
    const counts = {};
    cards.forEach(c=>{ const k = c.dataset.category; counts[k] = (counts[k] || 0) + 1; });
    const T = isPl
      ? { title:'Filtruj według kategorii', close:'Zamknij', open:'Zmień kategorię', items:'pozycji' }
      : { title:'Filter by category', close:'Close', open:'Change category', items:'items' };
    const ICON_FILTER = '<svg class="fd-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 17h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".35"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="15" cy="17" r="3" fill="currentColor"/></svg>';
    const ICON_CHEV = '<svg class="fd-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14.5l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const ICON_CHECK = '<svg class="fs-check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".18"/><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".12"/><path d="M9 9l6 6M15 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const sheetId = filtersId + 'Sheet';
    // read labels now — the hover text-reveal later duplicates pill text
    const labels = pills.map(p=>p.textContent.trim());

    const dock = document.createElement('div');
    dock.className = 'filter-dock';
    dock.innerHTML = '<button type="button" class="filter-dock-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="'+sheetId+'">'
      + ICON_FILTER + '<span class="fd-label"></span><span class="fd-count"></span>' + ICON_CHEV + '</button>';
    const dockBtn = dock.querySelector('button');
    const backdrop = document.createElement('div');
    backdrop.className = 'filter-sheet-backdrop';
    const sheet = document.createElement('div');
    sheet.className = 'filter-sheet';
    sheet.id = sheetId;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', sheetId + 'Title');
    sheet.innerHTML = '<div class="fs-grip" aria-hidden="true"></div>'
      + '<div class="fs-head"><h2 class="fs-title" id="'+sheetId+'Title">'+T.title+'</h2>'
      + '<button type="button" class="fs-close" aria-label="'+T.close+'">'+ICON_CLOSE+'</button></div>'
      + '<div class="fs-list"></div>';
    const list = sheet.querySelector('.fs-list');
    const options = pills.map(p=>{
      const o = document.createElement('button');
      o.type = 'button';
      o.className = 'fs-option';
      const n = p.dataset.filter === 'all' ? cards.length : (counts[p.dataset.filter] || 0);
      o.innerHTML = '<span class="fs-name"></span><span class="fs-n">'+n+'</span>' + ICON_CHECK;
      o.querySelector('.fs-name').textContent = labels[pills.indexOf(p)];
      o.addEventListener('click', ()=>{
        select(p, true);
        closeSheet();
        // bring the results into view, just under the floating nav
        const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 74;
        const y = status.getBoundingClientRect().top + window.scrollY - navH - 28;
        window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion ? 'auto' : 'smooth' });
      });
      list.appendChild(o);
      return o;
    });
    document.body.append(dock, backdrop, sheet);

    function updateDock(){
      const active = pills.find(p=>p.classList.contains('active')) || pills[0];
      const n = active.dataset.filter === 'all' ? cards.length : (counts[active.dataset.filter] || 0);
      const label = labels[pills.indexOf(active)];
      dock.querySelector('.fd-label').textContent = label;
      dock.querySelector('.fd-count').textContent = n;
      dockBtn.setAttribute('aria-label', T.open + ': ' + label + ', ' + n + ' ' + T.items);
      options.forEach((o, i)=>{ const on = pills[i] === active; o.classList.toggle('is-active', on); o.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }

    let sheetOpen = false;
    function openSheet(){
      sheetOpen = true;
      document.body.classList.add('filter-sheet-open');
      sheet.classList.add('is-open'); backdrop.classList.add('is-open');
      dockBtn.setAttribute('aria-expanded', 'true');
      (options.find(o=>o.classList.contains('is-active')) || options[0]).focus({preventScroll:true});
    }
    function closeSheet(){
      if(!sheetOpen) return;
      sheetOpen = false;
      document.body.classList.remove('filter-sheet-open');
      sheet.classList.remove('is-open'); backdrop.classList.remove('is-open');
      dockBtn.setAttribute('aria-expanded', 'false');
      dockBtn.focus({preventScroll:true});
    }
    dockBtn.addEventListener('click', openSheet);
    backdrop.addEventListener('click', closeSheet);
    sheet.querySelector('.fs-close').addEventListener('click', closeSheet);
    sheet.addEventListener('keydown', (e)=>{
      if(e.key === 'Escape'){ e.preventDefault(); closeSheet(); return; }
      if(e.key !== 'Tab') return;
      const f = Array.from(sheet.querySelectorAll('button'));
      const first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    });
    // Swipe the sheet down to dismiss
    let dragY = null;
    sheet.addEventListener('touchstart', (e)=>{ if(list.scrollTop <= 0) dragY = e.touches[0].clientY; }, {passive:true});
    sheet.addEventListener('touchmove', (e)=>{
      if(dragY === null) return;
      const d = Math.max(0, e.touches[0].clientY - dragY);
      sheet.style.transform = d ? 'translateY(' + d + 'px)' : '';
    }, {passive:true});
    sheet.addEventListener('touchend', (e)=>{
      if(dragY === null) return;
      const d = e.changedTouches[0].clientY - dragY;
      dragY = null; sheet.style.transform = '';
      if(d > 80) closeSheet();
    });

    // Show the dock only while the pill row is scrolled off the top and
    // the grid is still on screen (hidden near the footer and on desktop).
    let dockTick = false;
    function placeDock(){
      dockTick = false;
      const fr = filters.getBoundingClientRect();
      const gr = grid.getBoundingClientRect();
      const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 74;
      // "scrolled away" = tucked behind the floating nav or above the screen
      const show = mq.matches && fr.bottom < navH + 14 && gr.bottom > window.innerHeight * 0.35;
      dock.classList.toggle('is-visible', show);
      if(!show && sheetOpen && !mq.matches) closeSheet();
    }
    window.addEventListener('scroll', ()=>{ if(!dockTick){ dockTick = true; requestAnimationFrame(placeDock); } }, {passive:true});
    window.addEventListener('resize', placeDock);
    updateDock(); placeDock();

    // Arrow keys move between pills (Home/End jump to the ends)
    filters.addEventListener('keydown', (e)=>{
      const i = pills.indexOf(document.activeElement);
      if(i < 0) return;
      let n = null;
      if(e.key === 'ArrowRight') n = (i + 1) % pills.length;
      else if(e.key === 'ArrowLeft') n = (i - 1 + pills.length) % pills.length;
      else if(e.key === 'Home') n = 0;
      else if(e.key === 'End') n = pills.length - 1;
      if(n === null) return;
      e.preventDefault();
      pills[n].focus();
    });
  }
  // the sticky filter row sits right under the fixed nav, whatever its height
  (function(){
    const nav = document.querySelector('header.nav');
    if(!nav) return;
    const setH = ()=>document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    setH(); window.addEventListener('resize', setH);
  })();
  wireFilterPills('portfolioFilters', 'portfolioGrid');
  wireFilterPills('productFilters', 'productsGrid');

  // testimonial carousel — slides are rendered server-side from CMS content;
  // this just handles which one is visible.
  const testiSlides = Array.from(document.querySelectorAll('.testi-slide'));
  const testiDotsWrap = document.getElementById('testiDots');
  let tIndex = testiSlides.findIndex(s=>s.classList.contains('active'));
  if(tIndex < 0) tIndex = 0;

  if(testiSlides.length && testiDotsWrap){
    testiSlides.forEach((_,i)=>{
      const d = document.createElement('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Show testimonial ' + (i+1) + ' of ' + testiSlides.length);
      if(i===tIndex){ d.classList.add('active'); d.setAttribute('aria-current','true'); }
      d.addEventListener('click', ()=>{ tIndex = i; renderTesti(); });
      testiDotsWrap.appendChild(d);
    });
    function renderTesti(){
      testiSlides.forEach((slide,i)=>slide.classList.toggle('active', i===tIndex));
      Array.from(testiDotsWrap.children).forEach((d,i)=>{ d.classList.toggle('active', i===tIndex); if(i===tIndex) d.setAttribute('aria-current','true'); else d.removeAttribute('aria-current'); });
    }
    const testiPrevBtn = document.getElementById('testiPrev');
    const testiNextBtn = document.getElementById('testiNext');
    if(testiPrevBtn) testiPrevBtn.addEventListener('click', ()=>{ tIndex=(tIndex-1+testiSlides.length)%testiSlides.length; renderTesti(); });
    if(testiNextBtn) testiNextBtn.addEventListener('click', ()=>{ tIndex=(tIndex+1)%testiSlides.length; renderTesti(); });
  }

  // ---- SIDE MENU ----
  const menuBtn = document.getElementById('menuBtn');
  const sideMenu = document.getElementById('sideMenu');
  const menuOverlay = document.getElementById('menuOverlay');
  const menuClose = document.getElementById('menuClose');
  function openSideMenu(){
    sideMenu.removeAttribute('inert');
    sideMenu.classList.add('open'); menuOverlay.classList.add('open');
    menuBtn.classList.add('is-open'); document.body.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded','true');
    menuBtn.setAttribute('aria-label', document.documentElement.lang === 'pl' ? 'Zamknij menu' : 'Close menu');
    // on phones the close button is the morphing hamburger in the header
    const firstLink = sideMenu.querySelector('.side-menu-links a');
    setTimeout(()=>(menuClose.offsetParent ? menuClose : (firstLink || menuBtn)).focus({preventScroll:true}), 30);
    menuIn();
  }
  // Desktop side panel, GSAP: the panel opens from the right edge (clip
  // reveal), then the brand row, big links (staggered rise) and footer
  // links follow; closing clips it back to the edge. Phones keep their own
  // full-screen menu; without GSAP or with reduced motion, the CSS slide.
  const menuDesktop = window.matchMedia('(min-width: 901px)');
  const useMenuGsap = ()=> !!window.gsap && !reduceMotion && menuDesktop.matches;
  if(window.gsap) document.documentElement.classList.add('gsap-menu');
  let menuClosing = null;
  function menuIn(){
    if(!useMenuGsap()) return;
    const g = window.gsap;
    if(menuClosing){ menuClosing.kill(); menuClosing = null; }
    const links = sideMenu.querySelectorAll('.side-menu-links a');
    g.timeline({ defaults:{ overwrite:'auto' } })
      .fromTo(sideMenu, { clipPath:'inset(0 0 0 100%)' }, { clipPath:'inset(0 0 0 0%)', duration:.8, ease:'expo.inOut' }, 0)
      .fromTo(sideMenu.querySelector('.side-menu-top'), { opacity:0, y:-12 }, { opacity:1, y:0, duration:.6, ease:'power3.out' }, .35)
      .fromTo(links, { yPercent:70, opacity:0 }, { yPercent:0, opacity:1, duration:.9, ease:'expo.out', stagger:.07, clearProps:'transform' }, .32)
      .fromTo(sideMenu.querySelector('.side-menu-foot'), { opacity:0, y:20 }, { opacity:1, y:0, duration:.7, ease:'power3.out' }, .6);
  }
  function closeSideMenu(){
    const wasOpen = sideMenu.classList.contains('open');
    if(wasOpen && useMenuGsap() && !menuClosing){
      // let the panel clip back to the edge first, then finish closing
      menuOverlay.classList.remove('open');
      menuClosing = window.gsap.to(sideMenu, { clipPath:'inset(0 0 0 100%)', duration:.55, ease:'power3.inOut', onComplete(){ menuClosing = null; finishClose(true); } });
      menuBtn.classList.remove('is-open');
      return;
    }
    if(menuClosing) return;
    finishClose(wasOpen);
  }
  function finishClose(wasOpen){
    sideMenu.style.clipPath = '';
    sideMenu.classList.remove('open'); menuOverlay.classList.remove('open');
    menuBtn.classList.remove('is-open'); document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded','false');
    menuBtn.setAttribute('aria-label', document.documentElement.lang === 'pl' ? 'Otwórz menu' : 'Open menu');
    sideMenu.setAttribute('inert','');
    if(wasOpen) menuBtn.focus();
  }
  // keep Tab inside the open menu
  sideMenu.addEventListener('keydown', (e)=>{
    if(e.key !== 'Tab') return;
    const f = Array.from(sideMenu.querySelectorAll('a[href], button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])')).filter(el=>el.offsetParent !== null);
    if(!menuClose.offsetParent) f.unshift(menuBtn);
    if(!f.length) return;
    const first = f[0], last = f[f.length-1];
    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  });
  menuBtn.addEventListener('click', ()=>{
    sideMenu.classList.contains('open') ? closeSideMenu() : openSideMenu();
  });
  menuClose.addEventListener('click', closeSideMenu);
  menuOverlay.addEventListener('click', closeSideMenu);
  document.querySelectorAll('.side-menu-links a').forEach(a=>a.addEventListener('click', closeSideMenu));
  document.addEventListener('keydown', (e)=>{ if(e.key==='Escape') closeSideMenu(); });

  // ---- TEXT REVEAL: split headings into per-word masks, animate in ----
  function splitReveal(el){
    function walk(node){
      if(node.nodeType === Node.TEXT_NODE){
        const frag = document.createDocumentFragment();
        // split on ordinary whitespace only: a non-breaking space (Polish
        // sierotki, set at build time) keeps its two words in one unit
        const tokens = node.textContent.split(/([ \t\n\r\f]+)/);
        tokens.forEach(tok=>{
          if(tok==='' || /^[ \t\n\r\f]+$/.test(tok)){ frag.appendChild(document.createTextNode(tok)); return; }
          const mask = document.createElement('span');
          mask.className = 'word-mask';
          const inner = document.createElement('span');
          inner.className = 'word-inner';
          inner.textContent = tok;
          mask.appendChild(inner);
          frag.appendChild(mask);
        });
        node.parentNode.replaceChild(frag, node);
      } else if(node.nodeType === Node.ELEMENT_NODE){
        Array.from(node.childNodes).forEach(walk);
      }
    }
    Array.from(el.childNodes).forEach(walk);
    let i = 0;
    el.querySelectorAll('.word-inner').forEach(w=>{ w.style.transitionDelay = (i*38)+'ms'; i++; });
  }

  const splitTitles = document.querySelectorAll('.split-title');
  splitTitles.forEach(el=>splitReveal(el));

  const splitIO = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting){ e.target.classList.add('in'); splitIO.unobserve(e.target); }
    });
  },{threshold:.3});

  splitTitles.forEach(el=>{
    if(!el.closest('.hero')) splitIO.observe(el);
  });

  // ---- HERO ENTRANCE — plays when the intro loader hands over (or right
  // away when there's no intro): the frame opens out, the media settles
  // from a zoom, the words rise, then the button. See _includes/intro.njk.
  (function(){
    const hero = document.querySelector('.hero');
    if(!hero) return;
    function go(){
      hero.classList.add('is-in');
      hero.querySelectorAll('.split-title').forEach(el=>{
        setTimeout(()=>el.classList.add('in'), reduceMotion ? 0 : (el.id === 'heroSub' ? 700 : 450));
      });
      setTimeout(()=>hero.classList.add('is-settled'), 1700);
    }
    if(window.__heroGo) go(); else document.addEventListener('hero:go', go, { once:true });
    // fallback if the intro script never ran
    setTimeout(()=>{ if(!hero.classList.contains('is-in')) go(); }, 6000);
  })();

  // ---- PROJECT CARDS — Tunchiii-style entrance: as a card scrolls in, its
  // image frame opens out of an inset, the image settles from a zoom
  // (1.42 → 1.06), the title/category follow; afterwards the image drifts
  // gently with scroll (parallax inside the frame). Portfolio + Products
  // (homepage sections and listing pages). ----
  (function(){
    const cards = Array.from(document.querySelectorAll('[data-project]'));
    if(!cards.length) return;
    const motion = document.documentElement.classList.contains('motion') && !reduceMotion;
    if(!motion || !('IntersectionObserver' in window)){ cards.forEach(c=>c.classList.add('is-revealed','is-settled')); return; }
    const io = new IntersectionObserver((entries)=>{
      let n = 0;
      entries.forEach(e=>{
        if(!e.isIntersecting) return;
        const c = e.target; io.unobserve(c);
        const delay = Math.min(n++, 3) * 90;   // cards entering together stagger slightly
        setTimeout(()=>{
          c.classList.add('is-revealed');
          setTimeout(()=>c.classList.add('is-settled'), 1600);
        }, delay);
      });
    }, { rootMargin: '0px 0px -14% 0px' });
    cards.forEach(c=>io.observe(c));

    // parallax: image moves -2.5% → +2.5% while its frame crosses the screen
    const imgs = cards.map(c=>{ const m = c.querySelector('[data-media]'); return m && { m, img: m.querySelector('img') }; }).filter(x=>x && x.img);
    let t = false;
    function upd(){
      t = false;
      const vh = window.innerHeight;
      imgs.forEach(({m, img})=>{
        const r = m.getBoundingClientRect();
        if(r.bottom < -100 || r.top > vh + 100) return;
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        img.style.translate = '0 ' + ((p - .5) * 5).toFixed(2) + '%';
      });
    }
    window.addEventListener('scroll', ()=>{ if(!t){ t = true; requestAnimationFrame(upd); } }, { passive:true });
    window.addEventListener('resize', upd);
    upd();
  })();

  // ---- MEDIA REVEALS — project images open out of an inset as they scroll
  // in (clip + settle from a slight zoom), then the case-study cover drifts
  // gently with scroll. Listing grids, case-study cover and section media.
  (function(){
    if(reduceMotion || !document.documentElement.classList.contains('motion')) return;
    const sel = [
      '.cs-hero-img',
      '.cs-section .cs-grid-item > .cs-media-img',
      '.cs-section .cs-grid-item > .cs-media-video-wrap',
      '.cs-section .cs-grid-item > .cs-media-lottie-wrap'
    ].join(',');
    const els = Array.from(document.querySelectorAll(sel));
    if(!els.length || !('IntersectionObserver' in window)) return;
    els.forEach(el=>el.classList.add('mreveal'));
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{
        if(!e.isIntersecting) return;
        const el = e.target;
        io.unobserve(el);
        el.classList.add('in');
        setTimeout(()=>el.classList.add('mreveal-done'), 1900);
      });
    }, { rootMargin: '0px 0px -14% 0px' });
    els.forEach(el=>io.observe(el));

    // gentle parallax on the case-study cover image
    const cover = document.querySelector('.cs-hero-img');
    const coverMedia = cover && cover.querySelector('img, video, .cs-hero-lottie');
    if(coverMedia){
      cover.classList.add('has-parallax');
      let t = false;
      const upd = ()=>{
        t = false;
        const r = cover.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        coverMedia.style.translate = '0 ' + ((p - .5) * 5).toFixed(2) + '%';
      };
      window.addEventListener('scroll', ()=>{ if(!t){ t = true; requestAnimationFrame(upd); } }, { passive:true });
      upd();
    }
  })();

  // ---- PAGE THEME ON SCROLL (homepage) — whichever [data-theme] section
  // crosses the middle of the screen sets the whole page's colours. ----
  (function(){
    if(!document.querySelector('.hero--frame')) return;
    const secs = Array.from(document.querySelectorAll('[data-theme]'));
    if(!secs.length) return;
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const COLORS = { light:'#edf0f3', dark:'#0a0b10', accent:'#d6e6ff' };
    root.classList.add('theme-motion');
    let current = null, ticking = false;
    function update(){
      ticking = false;
      const mid = window.innerHeight / 2;
      let theme = 'light';
      for(const s of secs){
        const r = s.getBoundingClientRect();
        if(r.top <= mid && r.bottom > mid){ theme = s.dataset.theme || 'light'; break; }
      }
      if(theme === current) return;
      current = theme;
      root.setAttribute('data-page-theme', theme);
      document.dispatchEvent(new CustomEvent('theme:change'));
      if(meta && COLORS[theme]) meta.setAttribute('content', COLORS[theme]);
    }
    window.addEventListener('scroll', ()=>{ if(!ticking){ ticking = true; requestAnimationFrame(update); } }, { passive:true });
    window.addEventListener('resize', update);
    update();
  })();

  // ---- HERO SLIDESHOW — autoplay (6.5s per slide, segmented progress),
  // side wipe between slides, "Now showing" card, prev / pause / next,
  // swipe on touch, arrow keys, pauses when hovered, off-screen or in a
  // background tab. Reduced motion: no autoplay, instant changes. ----
  (function(){
    const region = document.querySelector('[data-slider]');
    if(!region) return;
    const slides = Array.from(region.querySelectorAll('[data-slide]'));
    const hero = region.closest('.hero');
    const card = hero.querySelector('[data-hero-card]');
    const cardTitle = hero.querySelector('[data-card-title]');
    const cardCat = hero.querySelector('[data-card-cat]');
    const cardThumb = hero.querySelector('[data-card-thumb]');
    const cur = hero.querySelector('[data-slide-current]');
    const segs = Array.from(hero.querySelectorAll('[data-slide-progress] > *'));
    const prevBtn = hero.querySelector('[data-slide-prev]');
    const nextBtn = hero.querySelector('[data-slide-next]');
    const toggle = hero.querySelector('[data-slide-toggle]');
    const status = hero.querySelector('[data-slide-status]');
    const controls = hero.querySelector('[data-slider-controls]');
    const DURATION = 6500;
    const OUT = 'cubic-bezier(.16,1,.3,1)', INOUT = 'cubic-bezier(.87,0,.13,1)';
    const animated = !reduceMotion && !!Element.prototype.animate;
    let index = 0, busy = false, userPaused = !animated, hoverPaused = false, offscreen = false, started = false;
    let timer = null, running = [];
    const pad = n => (n < 10 ? '0' : '') + n;
    const media = sl => sl.querySelector('img, video');

    function setCard(sl){
      if(!card) return;
      if(cardTitle) cardTitle.textContent = sl.dataset.title || '';
      if(cardCat) cardCat.textContent = sl.dataset.cat || '';
      if(cardThumb && sl.dataset.thumb) cardThumb.src = sl.dataset.thumb;
      const href = sl.dataset.href;
      if(href){ card.href = href; card.classList.remove('is-static'); card.removeAttribute('tabindex'); }
      else { card.removeAttribute('href'); card.classList.add('is-static'); }
    }
    function syncVideos(){
      slides.forEach((sl, i)=>{
        const v = sl.querySelector('[data-slide-video]');
        if(!v) return;
        if(i === index && !reduceMotion && !offscreen){ if(v.preload === 'none') v.preload = 'auto'; const p = v.play(); if(p && p.catch) p.catch(()=>{}); }
        else v.pause();
      });
    }
    function paintProgress(){
      segs.forEach((sg, i)=>{
        sg.classList.toggle('is-done', i < index);
        const bar = sg.querySelector('i');
        if(bar && bar._anim){ bar._anim.cancel(); bar._anim = null; }
        if(bar) bar.style.transform = i < index ? 'scaleX(1)' : 'scaleX(0)';
      });
    }
    function paused(){ return userPaused || hoverPaused || offscreen || document.hidden || !started; }
    function startTimer(){
      stopTimer();
      if(!animated || !segs.length) return;
      const bar = segs[index].querySelector('i');
      timer = bar.animate([{ transform:'scaleX(0)' }, { transform:'scaleX(1)' }], { duration: DURATION, easing:'linear', fill:'forwards' });
      bar._anim = timer;
      timer.onfinish = ()=>go(index + 1, 1);
      if(paused()) timer.pause();
    }
    function stopTimer(){ if(timer){ timer.onfinish = null; timer.cancel(); timer = null; } }
    function syncTimer(){ if(!timer) return; paused() ? timer.pause() : timer.play(); }

    function go(next, dir){
      if(busy) running.forEach(a=>a.finish());
      next = (next + slides.length) % slides.length;
      if(next === index) return;
      const from = slides[index], to = slides[next];
      index = next;
      if(cur) cur.textContent = pad(index + 1);
      stopTimer(); paintProgress(); setCard(to);
      to.removeAttribute('aria-hidden'); from.setAttribute('aria-hidden', 'true');
      if(status && (userPaused || !animated)) status.textContent = (index + 1) + ' / ' + slides.length + ': ' + (to.dataset.title || '');
      syncVideos();
      if(!animated){ from.classList.remove('is-active'); to.classList.add('is-active'); return; }
      busy = true;
      to.style.visibility = 'visible'; to.style.zIndex = 2; from.style.zIndex = 1;
      const tm = media(to), fm = media(from);
      running = [
        to.animate([{ clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1100, easing: INOUT }),
        tm ? tm.animate([{ transform: `scale(1.25) translateX(${dir > 0 ? 8 : -8}%)` }, { transform: 'none' }], { duration: 1600, easing: OUT }) : null,
        fm ? fm.animate([{ transform: 'none' }, { transform: `scale(1.08) translateX(${dir > 0 ? -6 : 6}%)` }], { duration: 1100, easing: INOUT, fill: 'forwards' }) : null,
        card ? card.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 600, delay: 350, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }) : null,
      ].filter(Boolean);
      running[0].onfinish = ()=>{
        from.classList.remove('is-active'); to.classList.add('is-active');
        to.style.visibility = ''; to.style.zIndex = ''; from.style.zIndex = '';
        running.forEach(a=>{ if(a !== running[0]) a.finish(); });
        if(fm) fm.getAnimations().forEach(a=>a.cancel());
        busy = false; running = [];
        startTimer();
      };
    }

    if(slides.length < 2){ syncVideos(); return; }
    segs.forEach((sg, i)=>sg.addEventListener('click', ()=>{ if(i !== index) go(i, i > index ? 1 : -1); }));
    if(prevBtn) prevBtn.addEventListener('click', ()=>go(index - 1, -1));
    if(nextBtn) nextBtn.addEventListener('click', ()=>go(index + 1, 1));
    if(toggle){
      const label = ()=>{ toggle.classList.toggle('is-paused', userPaused); toggle.setAttribute('aria-label', userPaused ? toggle.dataset.labelPlay : toggle.dataset.labelPause); };
      label();
      toggle.addEventListener('click', ()=>{
        userPaused = !userPaused; label();
        if(!timer && !userPaused) startTimer(); else syncTimer();
      });
    }
    // pause while the visitor is looking at the card / controls
    [card, controls].forEach(el=>{ if(!el) return;
      el.addEventListener('mouseenter', ()=>{ hoverPaused = true; syncTimer(); });
      el.addEventListener('mouseleave', ()=>{ hoverPaused = false; syncTimer(); });
      el.addEventListener('focusin', ()=>{ hoverPaused = true; syncTimer(); });
      el.addEventListener('focusout', ()=>{ hoverPaused = false; syncTimer(); });
    });
    if(controls) controls.addEventListener('keydown', (e)=>{
      if(e.key === 'ArrowLeft'){ e.preventDefault(); go(index - 1, -1); }
      if(e.key === 'ArrowRight'){ e.preventDefault(); go(index + 1, 1); }
    });
    // swipe
    let sx = null, sy = null;
    region.parentElement.addEventListener('touchstart', (e)=>{ sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive:true });
    region.parentElement.addEventListener('touchend', (e)=>{
      if(sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if(Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    // only run while the hero is on screen and the tab is visible
    if('IntersectionObserver' in window){
      new IntersectionObserver((en)=>{ offscreen = !en[0].isIntersecting; syncTimer(); syncVideos(); }, { threshold: 0.15 }).observe(hero);
    }
    document.addEventListener('visibilitychange', syncTimer);
    // start once the hero entrance has played
    function begin(){ setTimeout(()=>{ started = true; syncVideos(); startTimer(); }, 1500); }
    if(window.__heroGo) begin(); else document.addEventListener('hero:go', begin, { once:true });
  })();

  // ---- "Copy email address" button (contact section) ----
  document.querySelectorAll('[data-copy]').forEach(btn=>{
    const label = btn.querySelector('span');
    const original = label ? label.textContent : '';
    btn.addEventListener('click', async ()=>{
      try { await navigator.clipboard.writeText(btn.dataset.copy); }
      catch(e){ window.location.href = 'mailto:' + btn.dataset.copy; return; }
      btn.classList.add('is-copied'); if(label) label.textContent = btn.dataset.copied || 'Copied';
      setTimeout(()=>{ btn.classList.remove('is-copied'); if(label) label.textContent = original; }, 2200);
    });
  });

  // ---- HERO ROTATING WORD — typewriter: after a pause the word is deleted
  // letter by letter and the next one typed in, with a blinking cursor.
  // Loops use → explore → trust → experience. Pauses off-screen / in a
  // background tab; static first word (no cursor) for reduced motion. ----
  (function(){
    const rot = document.getElementById('heroRotator');
    if(!rot) return;
    const words = (rot.dataset.words || '').split('|').filter(Boolean);
    const el = rot.querySelector('.hero-rot-word');
    if(!el || words.length < 2 || reduceMotion) return;
    const caret = document.createElement('span');
    caret.className = 'hero-caret'; caret.setAttribute('aria-hidden', 'true');
    rot.appendChild(caret);
    const HOLD = 2200, DEL = 55, TYPE = 95, GAP = 260;
    let i = 0, timer = null, visible = true, running = false, step = null;
    const wait = (fn, ms)=>{ clearTimeout(timer); step = fn; timer = setTimeout(()=>{ if(visible && !document.hidden){ step = null; fn(); } else { running = false; } }, ms); };
    function erase(){
      const t = el.textContent;
      rot.classList.add('is-typing');
      if(t.length){ el.textContent = t.slice(0, -1); wait(erase, DEL); }
      else { i = (i + 1) % words.length; wait(type, GAP); }
    }
    function type(){
      const target = words[i], t = el.textContent;
      if(t.length < target.length){ el.textContent = target.slice(0, t.length + 1); wait(type, TYPE); }
      else { rot.classList.remove('is-typing'); wait(erase, HOLD); }
    }
    function resume(){
      if(running || !visible || document.hidden) return;
      running = true;
      const fn = step || erase; wait(fn, step ? 120 : HOLD);
    }
    if('IntersectionObserver' in window){
      new IntersectionObserver((en)=>{ visible = en[0].isIntersecting; if(visible) resume(); }, { threshold: .2 }).observe(rot);
    }
    document.addEventListener('visibilitychange', resume);
    function begin(){ setTimeout(()=>{ running = true; wait(erase, HOLD); }, 1000); }
    if(window.__heroGo) begin(); else document.addEventListener('hero:go', begin, { once:true });
  })();

  // ---- HERO SCROLL PARALLAX — media sinks, headline lifts and fades ----
  (function(){
    const hero = document.querySelector('.hero--frame');
    if(!hero || reduceMotion) return;
    let ticking = false;
    function update(){
      ticking = false;
      const r = hero.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      hero.style.setProperty('--hp', p.toFixed(3));
      hero.classList.toggle('is-scrolled', p > 0.001);
    }
    window.addEventListener('scroll', ()=>{ if(!ticking){ ticking = true; requestAnimationFrame(update); } }, { passive:true });
    update();
  })();

  // ---- HERO HANDWRITE — "Digital designer" wipes in like a pen stroke, after the sub-heading reveals ----
  const heroHandwrite = document.getElementById('heroHandwrite');
  if(heroHandwrite){
    setTimeout(()=>heroHandwrite.classList.add('in'), 700);
  }

  // ---- CUSTOM CURSOR (dot + lagging ring) ----
  const cursorDot = document.getElementById('cursorDot');
  const cursorRing = document.getElementById('cursorRing');
  let mouseX = window.innerWidth/2, mouseY = window.innerHeight/2;
  let ringX = mouseX, ringY = mouseY;
  let cursorActive = false;
  window.addEventListener('mousemove', (e)=>{
    mouseX = e.clientX; mouseY = e.clientY;
    cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%,-50%)`;
    if(!cursorActive){ cursorDot.style.opacity = 1; cursorRing.style.opacity = 1; cursorActive = true; }
  });
  window.addEventListener('mouseleave', ()=>{ cursorDot.style.opacity = 0; cursorRing.style.opacity = 0; });
  (function ringLoop(){
    if(reduceMotion) return;
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    cursorRing.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%,-50%)`;
    requestAnimationFrame(ringLoop);
  })();
  document.querySelectorAll('a, button, .service-card, .case-card, .prod-card, .rail .dot').forEach(el=>{
    el.addEventListener('mouseenter', ()=>cursorRing.classList.add('grow'));
    el.addEventListener('mouseleave', ()=>cursorRing.classList.remove('grow'));
  });

  // ---- HERO PARALLAX TILT ----
  const heroSection = document.getElementById('s1');
  const heroTitle = document.getElementById('heroTitle');
  let heroPX = 0, heroPY = 0;
  if(heroSection && !reduceMotion && !heroSection.classList.contains('hero--frame')){
    heroSection.addEventListener('mousemove', (e)=>{
      const r = heroSection.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      heroPX = px; heroPY = py;
      if(heroTitle){
        heroTitle.style.transform = `perspective(900px) rotateY(${px*4}deg) rotateX(${-py*4}deg) translate(${px*10}px, ${py*6}px)`;
      }
    });
    heroSection.addEventListener('mouseleave', ()=>{
      if(heroTitle) heroTitle.style.transform = 'none';
      heroPX = 0; heroPY = 0;
    });
  }

  // ---- HERO GRADIENT + GRID — gradient drifts and the grid warps toward the cursor ----
  const blobWraps = document.querySelectorAll('.blob-wrap');
  const heroGrid = document.querySelector('.hero-grid');
  if(blobWraps.length || heroGrid){
    let blobX = 0, blobY = 0;
    (function heroFxLoop(){
      if(reduceMotion) return;
      blobX += (heroPX - blobX) * 0.045;
      blobY += (heroPY - blobY) * 0.045;
      blobWraps.forEach((wrap, i)=>{
        const dir = i % 2 === 0 ? 1 : -1;
        const strength = 90 + i * 40;
        wrap.style.transform = `translate(${blobX * strength * dir}px, ${blobY * strength}px)`;
      });
      if(heroGrid){
        heroGrid.style.transform =
          `perspective(700px) rotateX(${-blobY * 9}deg) rotateY(${blobX * 9}deg) scale(1.08) translate(${blobX * -26}px, ${blobY * -26}px)`;
      }
      requestAnimationFrame(heroFxLoop);
    })();
  }

  // ---- BIG QUOTE — word-by-word color fill tied to scroll progress (50%–100% through viewport) ----
  const fillTitle = document.querySelector('.fill-title');
  if(fillTitle){
    (function wrapFillWords(el){
      function walk(node){
        if(node.nodeType === Node.TEXT_NODE){
          const frag = document.createDocumentFragment();
          node.textContent.split(/([ \t\n\r\f]+)/).forEach(tok=>{
            if(tok==='' || /^[ \t\n\r\f]+$/.test(tok)){ frag.appendChild(document.createTextNode(tok)); return; }
            const span = document.createElement('span');
            span.className = 'fill-word';
            span.textContent = tok;
            frag.appendChild(span);
          });
          node.parentNode.replaceChild(frag, node);
        } else if(node.nodeType === Node.ELEMENT_NODE){
          Array.from(node.childNodes).forEach(walk);
        }
      }
      Array.from(el.childNodes).forEach(walk);
    })(fillTitle);

    const fillWords = fillTitle.querySelectorAll('.fill-word');
    let fillTicking = false;
    function updateFill(){
      fillTicking = false;
      const rect = fillTitle.getBoundingClientRect();
      const vh = window.innerHeight;
      // progress 0 when the heading is at 50% down the viewport, progress 1 once it reaches the top
      const start = vh * 0.5;
      let progress = (start - rect.top) / start;
      progress = reduceMotion ? 1 : Math.min(1, Math.max(0, progress));
      const n = fillWords.length;
      fillWords.forEach((w, i)=>{
        w.classList.toggle('filled', progress >= i / n);
      });
    }
    window.addEventListener('scroll', ()=>{
      if(!fillTicking){ fillTicking = true; requestAnimationFrame(updateFill); }
    }, {passive:true});
    updateFill();
  }

  // ---- FOOTER NAME — scales to fill the full width of the footer, margin preserved by .wrap padding ----
  const footWord = document.querySelector('.foot-word');
  if(footWord){
    function fitFootWord(){
      const cs = getComputedStyle(footWord);
      const padding = parseFloat(cs.paddingLeft || 0) + parseFloat(cs.paddingRight || 0);
      const targetWidth = footWord.clientWidth - padding;
      if(!targetWidth) return;
      // block + overflow:hidden means scrollWidth can never read smaller than
      // clientWidth, so measure the true (unclamped) text width by briefly
      // switching to a shrink-to-fit box instead.
      const prevDisplay = footWord.style.display;
      const prevWidth = footWord.style.width;
      footWord.style.fontSize = '100px';
      footWord.style.display = 'inline-block';
      footWord.style.width = 'auto';
      const naturalWidth = footWord.scrollWidth - padding;
      footWord.style.display = prevDisplay;
      footWord.style.width = prevWidth;
      if(!naturalWidth) return;
      const newSize = 100 * (targetWidth / naturalWidth);
      footWord.style.fontSize = newSize + 'px';
    }
    fitFootWord();
    window.addEventListener('resize', fitFootWord);
    if(document.fonts && document.fonts.ready){
      document.fonts.ready.then(fitFootWord);
    }
  }

  // ---- BUTTON TEXT REVEAL — hovering slides the current label up and out
  // while an identical duplicate slides up to take its place. The mask is
  // always built as a fresh inner <span> rather than turning the target
  // itself into the mask, so it's never affected by any padding the target
  // has (a filter pill, say) — see the CSS .reveal-mask comment for why that
  // matters. ----
  function makeRevealMask(target){
    if(!target || target.dataset.reveal) return;
    const html = target.innerHTML.trim();
    if(!html) return;
    target.dataset.reveal = 'true';
    target.innerHTML =
      '<span class="reveal-mask">' +
        '<span class="reveal-layer reveal-original">' + html + '</span>' +
        '<span class="reveal-layer reveal-clone" aria-hidden="true">' + html + '</span>' +
      '</span>';
  }

  // Every ".btn" is built the same way now — a ".btn-label" span that gets
  // the text-reveal mask, and, where there's an icon, a ".btn-icon" span that
  // instead nudges a few pixels in the direction it points (an arrow flipping
  // to reveal an identical arrow underneath animated nothing, so icons get a
  // more legible, purposeful hover of their own — see the CSS .btn-icon rules).
  // A .btn with no span children (rare) falls back to masking the whole element.
  document.querySelectorAll('.btn').forEach(btn=>{
    const spanChildren = Array.from(btn.children).filter(c=>c.tagName==='SPAN');
    if(spanChildren.length){
      spanChildren.forEach(span=>{
        if(span.classList.contains('btn-icon')) return;
        makeRevealMask(span);
      });
    } else {
      makeRevealMask(btn);
    }
  });

  // Filter pills are label-only — mask the whole element.
  document.querySelectorAll('.filter-pills .pill').forEach(makeRevealMask);

  // Top-nav "Menu" button — reveal only the text label, leave the burger
  // icon lines alone so they keep their own hover animation untouched.
  makeRevealMask(document.querySelector('.menu-btn > span:first-child'));

  // Testimonial prev/next arrows get their own directional nudge instead of
  // the text-reveal treatment (see the CSS #testiPrev/#testiNext rules) —
  // intentionally not masked here.

  // ---- MARQUEE HELPER — auto-scrolls, and is swipeable/draggable ----
  // Native overflow-x:auto gives touch swipe for free; a rAF loop drives the
  // idle auto-scroll, and pointer events add click-and-drag for mouse users.
  // The item list is rendered twice in the markup, so once the scroll passes
  // one full set's width we jump back by that width for a seamless loop.
  // Shared by the portfolio marquee and the photography marquee below.
  function initMarquee(container, trackSelector, speed){
    if(!container) return;
    const track = container.querySelector(trackSelector);
    if(!track) return;
    let setWidth = 0;
    function measureSetWidth(){ setWidth = track.scrollWidth / 2; }
    measureSetWidth();
    window.addEventListener('resize', measureSetWidth);

    let autoScroll = !reduceMotion;
    let userPaused = reduceMotion;
    let dragging = false;
    // the track's items are rendered twice for the seamless loop — hide the
    // duplicate half from screen readers and the Tab order
    const kids = Array.from(track.children);
    kids.slice(Math.ceil(kids.length/2)).forEach(el=>{ el.setAttribute('aria-hidden','true'); el.setAttribute('inert',''); });
    container.addEventListener('focusin', ()=>{ autoScroll = false; });
    container.addEventListener('focusout', ()=>{ autoScroll = !userPaused; });
    let dragStartX = 0;
    let dragStartScroll = 0;

    function wrapScroll(){
      if(setWidth <= 0) return;
      if(container.scrollLeft >= setWidth) container.scrollLeft -= setWidth;
      else if(container.scrollLeft < 0) container.scrollLeft += setWidth;
    }

    // Track the position as a float and write a rounded value: phones
    // (iOS Safari especially) ignore fractional scrollLeft changes, so
    // "+= 0.6" every frame never actually moved the strip on mobile.
    let pos = container.scrollLeft;
    let touching = false;
    let resumeTimer = null;
    let last = performance.now();
    (function marqueeLoop(now){
      const dt = Math.min(64, (now || performance.now()) - last); // steady speed at any refresh rate
      last = now || performance.now();
      if(autoScroll && !dragging && !touching && setWidth > 0){
        // if the visitor scrolled it themselves, carry on from there
        if(Math.abs(container.scrollLeft - Math.round(pos)) > 2) pos = container.scrollLeft;
        pos += speed * (dt / 12);   // ≈ 40–50px a second, the same on 60Hz phones and 120Hz screens
        if(pos >= setWidth) pos -= setWidth;
        container.scrollLeft = Math.round(pos);
      }
      requestAnimationFrame(marqueeLoop);
    })();

    // Mouse: pause while hovering. (Touch devices fire a fake mouseenter on
    // tap with no mouseleave, which used to stop the strip for good — so
    // only real mouse pointers count here.)
    container.addEventListener('pointerenter', (e)=>{ if(e.pointerType === 'mouse') autoScroll = false; });
    container.addEventListener('pointerleave', (e)=>{ if(e.pointerType === 'mouse') autoScroll = !userPaused; });
    // Touch: pause while the finger is down / swiping, resume shortly after
    container.addEventListener('touchstart', ()=>{ touching = true; clearTimeout(resumeTimer); }, {passive:true});
    const endTouch = ()=>{ clearTimeout(resumeTimer); resumeTimer = setTimeout(()=>{ touching = false; pos = container.scrollLeft; }, 1800); };
    container.addEventListener('touchend', endTouch, {passive:true});
    container.addEventListener('touchcancel', endTouch, {passive:true});

    container.addEventListener('pointerdown', (e)=>{
      if(e.pointerType && e.pointerType !== 'mouse') return; // let touch/pen use native swipe scrolling
      dragging = true;
      container.classList.add('dragging');
      dragStartX = e.clientX;
      dragStartScroll = container.scrollLeft;
    });
    window.addEventListener('pointermove', (e)=>{
      if(!dragging) return;
      container.scrollLeft = dragStartScroll - (e.clientX - dragStartX);
    });
    window.addEventListener('pointerup', ()=>{
      if(!dragging) return;
      dragging = false;
      container.classList.remove('dragging');
    });

    container.addEventListener('scroll', wrapScroll, {passive:true});
    if(document.fonts && document.fonts.ready){
      document.fonts.ready.then(measureSetWidth);
    }
  }

  initMarquee(document.getElementById('caseMarquee'), '.case-track', 0.6);
  // Photography — same continuous, swipeable marquee, slightly slower.
  initMarquee(document.getElementById('photoMarquee'), '.photo-track', 0.5);

  // ---- LIGHTBOX — click any [data-lightbox-src] element to view it
  // full-size. Handles three kinds of content via [data-lightbox-type]:
  // "image" (default), "video", and "lottie". ----
  (function(){
    let overlay = document.querySelector('.lightbox');
    if(!overlay){
      overlay = document.createElement('div');
      overlay.className = 'lightbox';
      overlay.setAttribute('hidden', '');
      overlay.innerHTML =
        '<button type="button" class="lightbox-close" aria-label="Close">\u00d7</button>' +
        '<img class="lightbox-img" alt="">' +
        '<video class="lightbox-video" controls playsinline></video>' +
        '<div class="lightbox-lottie"></div>';
      document.body.appendChild(overlay);
    }
    const img = overlay.querySelector('.lightbox-img');
    const video = overlay.querySelector('.lightbox-video');
    const lottieBox = overlay.querySelector('.lightbox-lottie');
    const closeBtn = overlay.querySelector('.lightbox-close');
    let lottieInstance = null;

    function resetMedia(){
      img.hidden = true; img.src = '';
      video.hidden = true; video.pause(); video.removeAttribute('src'); video.load();
      lottieBox.hidden = true;
      lottieBox.style.aspectRatio = '';
      if(lottieInstance){ lottieInstance.destroy(); lottieInstance = null; }
      lottieBox.innerHTML = '';
    }

    function openLightbox(src, alt, type){
      if(!src) return; // no URL (image/video) and no animationData (lottie)
      resetMedia();
      if(type === 'video'){
        video.hidden = false;
        video.src = src;
        video.muted = false;
        video.play().catch(()=>{});
      } else if(type === 'lottie'){
        lottieBox.hidden = false;
        // Size the box to the animation's own artboard (its "w"/"h" fields)
        // instead of a fixed square, so it isn't stretched/cropped.
        if(src && src.w && src.h){
          lottieBox.style.aspectRatio = src.w + ' / ' + src.h;
        }
        if(window.lottie && src){
          lottieInstance = window.lottie.loadAnimation({
            container: lottieBox,
            renderer: 'svg',
            rendererSettings: { progressiveLoad: true, preserveAspectRatio: 'xMidYMid meet' },
            loop: true,
            autoplay: true,
            animationData: src,
          });
        }
      } else {
        img.hidden = false;
        img.src = src;
        img.alt = alt || '';
      }
      overlay.removeAttribute('hidden');
      document.body.classList.add('lightbox-open');
      document.dispatchEvent(new CustomEvent('lightbox:open'));
    }
    function closeLightbox(){
      overlay.setAttribute('hidden', '');
      resetMedia();
      document.body.classList.remove('lightbox-open');
      document.dispatchEvent(new CustomEvent('lightbox:close'));
    }

    document.addEventListener('click', (e)=>{
      const trigger = e.target.closest('[data-lightbox-src]');
      if(trigger){
        e.preventDefault();
        const type = trigger.getAttribute('data-lightbox-type') || 'image';
        const alt = trigger.getAttribute('data-lightbox-alt');
        if(type === 'lottie'){
          const inner = trigger.querySelector('.cs-media-lottie');
          if(inner && inner._lottieAnimationData) openLightbox(inner._lottieAnimationData, alt, 'lottie');
          else if(inner && window.__loadLottieData) window.__loadLottieData(inner).then((d) => openLightbox(d, alt, 'lottie')).catch(()=>{});
        } else {
          openLightbox(trigger.getAttribute('data-lightbox-src'), alt, type);
        }
        return;
      }
      if(e.target === overlay || e.target === closeBtn){
        closeLightbox();
      }
    });
    document.addEventListener('keydown', (e)=>{
      if(e.key === 'Escape') closeLightbox();
    });
  })();

  // ---- CONTACT FORM — submits via fetch (so we can show our own success
  // modal instead of a full-page redirect/reload) to whatever endpoint is
  // configured in the CMS's "Contact form submission endpoint" field
  // (site.contactFormEndpoint). Works for both the EN and /pl/ forms, which
  // share this same markup/attribute contract. ----
  (function(){
    const form = document.querySelector('[data-contact-form]');
    if(!form) return;

    let modal = document.querySelector('.form-modal');
    if(!modal){
      modal = document.createElement('div');
      modal.className = 'form-modal';
      modal.setAttribute('hidden', '');
      modal.innerHTML =
        '<div class="form-modal-card">' +
          '<button type="button" class="form-modal-close" aria-label="Close">\u00d7</button>' +
          '<div class="form-modal-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></div>' +
          '<h3 class="form-modal-title"></h3>' +
          '<p class="form-modal-message"></p>' +
        '</div>';
      document.body.appendChild(modal);
    }
    const closeBtn = modal.querySelector('.form-modal-close');
    const titleEl = modal.querySelector('.form-modal-title');
    const messageEl = modal.querySelector('.form-modal-message');

    function openModal(title, message){
      titleEl.textContent = title;
      messageEl.textContent = message;
      modal.removeAttribute('hidden');
      document.body.classList.add('form-modal-open');
    }
    function closeModal(){
      modal.setAttribute('hidden', '');
      document.body.classList.remove('form-modal-open');
    }
    modal.addEventListener('click', (e)=>{
      if(e.target === modal || e.target === closeBtn) closeModal();
    });
    document.addEventListener('keydown', (e)=>{
      if(e.key === 'Escape' && !modal.hasAttribute('hidden')) closeModal();
    });

    const errorEl = form.querySelector('.form-error');
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', function(e){
      e.preventDefault();
      if(!form.action){
        if(errorEl){
          errorEl.textContent = form.getAttribute('data-error-text') || 'Something went wrong — please try again.';
          errorEl.hidden = false;
        }
        return;
      }
      if(errorEl) errorEl.hidden = true;
      const labelEl = submitBtn && submitBtn.querySelector('.btn-label');
      const labelOriginal = labelEl ? labelEl.textContent : '';
      if(submitBtn) submitBtn.disabled = true;
      if(labelEl && form.getAttribute('data-sending-text')) labelEl.textContent = form.getAttribute('data-sending-text');
      const data = new FormData(form);
      fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' },
      }).then((res) => {
        if(res.ok){
          form.reset();
          openModal(
            form.getAttribute('data-modal-title') || 'Message sent!',
            form.getAttribute('data-modal-message') || ''
          );
        } else {
          throw new Error('Submit failed');
        }
      }).catch(() => {
        if(errorEl){
          errorEl.textContent = form.getAttribute('data-error-text') || 'Something went wrong — please try again.';
          errorEl.hidden = false;
        }
      }).finally(() => {
        if(submitBtn) submitBtn.disabled = false;
        if(labelEl) labelEl.textContent = labelOriginal;
      });
    });
  })();

  // ---- ANIMATED (Lottie/Bodymovin) elements + GALLERY MEDIA autoplay ----
  // Two kinds of Lottie element share the [data-lottie-inline] attribute,
  // each carrying its animation JSON as a nested
  // <script type="application/json"> (fetched server-side at build time --
  // see lib/fetchCollection.js / lib/fetchSiteSettings.js -- and NOT via a
  // browser-side fetch of the Sanity file URL, which Sanity's file CDN
  // blocks with no CORS headers):
  //  - the nav/side-menu logo (.brand-logo-lottie) — always autoplays, as
  //    it's small and meant to be a persistent bit of branding.
  //  - a gallery attachment (.cs-media-lottie), and any gallery video
  //    (.cs-media-video) — these start paused; playback is driven by the
  //    hover/in-viewport controller below, so a page with many clips
  //    doesn't autoplay all of them at once. Clicking still opens the
  //    full-size lightbox (wired up above via [data-lightbox-src]).
  //
  // Each gallery Lottie still re-checks its desired play state once its
  // `DOMLoaded` event fires (rather than assuming an earlier play()/pause()
  // call already took effect), since building the SVG from the animation
  // data isn't instantaneous even when the data itself is already inline.
  (function(){
    // Lottie + gallery video playback controller.
    //  - Animation data is only downloaded/parsed/built when the element is
    //    near the viewport (logo excepted — it's tiny).
    //  - Anything animated only runs while it's on screen, the tab is
    //    visible and the lightbox is closed.
    //  - "Heavy" animations (big files — e.g. Figma exports with dozens of
    //    text layers, masks and effects) cost ~25-30ms per frame to redraw
    //    even on a fast laptop. They still play when scrolled into view, but:
    //    stepped at 24fps by our own ticker, only the most visible one at a
    //    time, and *paused while the page is actively scrolling* (resuming
    //    ~150ms after scrolling stops) — so the browser's frame budget goes
    //    to smooth scrolling first. Upload as MP4 for perfectly smooth motion.
    //  - Always the SVG renderer: the canvas renderer draws a blank frame
    //    for files with image assets + mattes, so don't use it.
    const state = new Map();       // el -> { hovering, inView, ratio }
    let lightboxOpen = false;
    const HEAVY_BYTES = 400000;
    const HEAVY_FPS = 24;
    let scrolling = false, scrollTimer = 0;

    function visibleToUser(){ return !lightboxOpen && !document.hidden; }
    function canRun(){ return visibleToUser() && !reduceMotion; }

    // ---- 30fps ticker for heavy animations ----
    const ticking = new Set();
    let rafId = 0, lastStep = 0;
    function tick(now){
      rafId = 0;
      if(!ticking.size) return;
      if(now - lastStep >= 1000 / HEAVY_FPS - 1){
        const dt = lastStep ? Math.min(now - lastStep, 100) : 0;
        lastStep = now;
        ticking.forEach((el) => {
          const anim = el._lottieInstance;
          if(!anim || !anim.isLoaded) return;
          const fr = anim.frameRate || 30;
          let f = (el._heavyFrame || 0) + dt / 1000 * fr;
          const total = anim.totalFrames || 1;
          if(f >= total) f = f % total;
          el._heavyFrame = f;
          anim.goToAndStop(Math.floor(f), true);
        });
      }
      rafId = requestAnimationFrame(tick);
    }
    function startTick(el){ ticking.add(el); if(!rafId){ lastStep = 0; rafId = requestAnimationFrame(tick); } }
    function stopTick(el){ ticking.delete(el); }

    function play(el){
      if(el.tagName === 'VIDEO'){ el.play().catch(()=>{}); return; }
      const anim = el._lottieInstance;
      if(!anim) return;
      if(el._heavy){ anim.pause(); startTick(el); el.classList.add('has-played'); }
      else anim.play();
    }
    function rewind(el){
      if(el.tagName === 'VIDEO'){ if(el.paused) el.currentTime = 0; return; }
      const anim = el._lottieInstance;
      if(!anim || !anim.isLoaded) return;
      el._heavyFrame = 0;
      anim.goToAndStop(0, true);
    }
    function pause(el){
      if(el.tagName === 'VIDEO'){ el.pause(); return; }
      stopTick(el);
      const anim = el._lottieInstance;
      if(anim) anim.pause();
    }
    function wants(el){
      const s = state.get(el);
      return !!s && canRun() && (s.hovering || s.inView);
    }
    function syncAll(){
      // Heavy ones: only the single most-visible one autoplays, never while
      // scrolling; hovering always plays (even with reduced motion, since
      // it's a deliberate action).
      let best = null, bestRatio = 0;
      state.forEach((s, el) => {
        if(el._heavy && s.inView && s.ratio > bestRatio){ bestRatio = s.ratio; best = el; }
      });
      state.forEach((s, el) => {
        let on;
        if(el._heavy){
          on = visibleToUser() && (s.hovering || (el === best && !scrolling && !reduceMotion));
        } else on = wants(el);
        if(on) play(el); else pause(el);
      });
    }

    function loadData(el){
      if(el._lottieDataPromise) return el._lottieDataPromise;
      const dataScript = el.querySelector('script[type="application/json"]');
      let p;
      if(dataScript){
        const text = dataScript.textContent;
        p = Promise.resolve(text);
      } else if(el.dataset.lottieUrl){
        p = fetch(el.dataset.lottieUrl).then((r) => r.ok ? r.text() : Promise.reject(r.status));
      } else {
        p = Promise.reject('no data');
      }
      el._lottieDataPromise = p.then((text) => {
        const data = JSON.parse(text);
        el._lottieAnimationData = data;
        el._lottieBytes = text.length;
        return { data, bytes: text.length };
      });
      el._lottieDataPromise.catch(() => {});
      return el._lottieDataPromise;
    }
    window.__loadLottieData = (el) => loadData(el).then((r) => r.data);

    function build(el){
      if(el._lottieBuilding || !window.lottie) return;
      el._lottieBuilding = true;
      loadData(el).then(({ data, bytes }) => {
        el.innerHTML = '';
        const isLogo = el.classList.contains('brand-logo-lottie');
        const isHeroItem = el.classList.contains('cs-hero-lottie') || el.classList.contains('hero-bg-lottie') || el.classList.contains('bigquote-bg-lottie');
        el._heavy = !isLogo && bytes > HEAVY_BYTES;
        const anim = window.lottie.loadAnimation({
          container: el,
          renderer: 'svg',
          loop: true,
          autoplay: isLogo && !reduceMotion,
          animationData: data,
          rendererSettings: { progressiveLoad: true, preserveAspectRatio: isHeroItem ? 'xMidYMid slice' : 'xMidYMid meet' },
        });
        el._lottieInstance = anim;
        anim.addEventListener('DOMLoaded', () => {
          if(isLogo) return;
          if(!state.has(el)) return;
          // Still frame: a quarter of the way in, past any build-in intro.
          // Wait on the first frame until it's actually in view.
          el._heavyFrame = 0;
          anim.goToAndStop(0, true);
          if(el._heavy) el.classList.add('is-heavy');
          syncAll();
        });
      }).catch(() => { el._lottieBuilding = false; });
    }

    // Logo builds straight away; everything else lazily.
    const lazy = [];
    document.querySelectorAll('[data-lottie-inline]').forEach((el) => {
      if(el.classList.contains('brand-logo-lottie')) build(el);
      else lazy.push(el);
    });
    if(lazy.length){
      const start = () => {
        if('IntersectionObserver' in window){
          const near = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if(entry.isIntersecting){ near.unobserve(entry.target); build(entry.target); }
            });
          }, { rootMargin: '400px 0px' });
          lazy.forEach((el) => near.observe(el));
        } else lazy.forEach(build);
      };
      // Let the page paint and become interactive before any heavy parsing.
      if(document.readyState === 'complete') setTimeout(start, 200);
      else window.addEventListener('load', () => setTimeout(start, 200), { once: true });
    }

    const items = [...document.querySelectorAll('.cs-media-video, .cs-media-lottie')].concat(lazy.filter((el) => !el.classList.contains('cs-media-lottie')));
    if(!items.length) return;

    items.forEach((el) => {
      state.set(el, { hovering: false, inView: false, ratio: 0 });
      const wrap = el.closest('.cs-media-video-wrap, .cs-media-lottie-wrap') || (el.classList.contains('cs-hero-lottie') ? el : null);
      if(wrap){
        wrap.addEventListener('mouseenter', () => { state.get(el).hovering = true; syncAll(); });
        wrap.addEventListener('mouseleave', () => { state.get(el).hovering = false; syncAll(); });
      }
    });

    if('IntersectionObserver' in window){
      const io = new IntersectionObserver((entries) => {
        const exits = [];
        entries.forEach((entry) => {
          const s = state.get(entry.target);
          if(!s) return;
          // "In view" = at least half of it on screen, or — for media taller
          // than the screen — it fills at least half the screen.
          const r = entry.intersectionRect.height;
          const vh = window.innerHeight || 1;
          s.inView = entry.isIntersecting && (entry.intersectionRatio >= 0.5 || r >= vh * 0.5);
          s.ratio = entry.intersectionRatio;
          // Fully off screen again → rewind, so it starts from the beginning
          // the next time it comes into view.
          if(!entry.isIntersecting) exits.push(entry.target);
        });
        syncAll();
        exits.forEach(rewind);
      }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
      items.forEach((el) => io.observe(el));
    } else {
      state.forEach((s) => { s.inView = true; });
    }

    // Pause heavy animations during active scrolling, resume when it stops.
    window.addEventListener('scroll', () => {
      if(!scrolling){ scrolling = true; if(ticking.size) syncAll(); }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { scrolling = false; syncAll(); }, 150);
    }, { passive: true });

    document.addEventListener('visibilitychange', syncAll);
    document.addEventListener('lightbox:open', () => { lightboxOpen = true; syncAll(); });
    document.addEventListener('lightbox:close', () => { lightboxOpen = false; syncAll(); });
  })();


// ---- SCROLL PROGRESS BAR + BACK-TO-TOP ----
(function(){
  const bar = document.getElementById('scrollProgress');
  const isPl = document.documentElement.lang === 'pl';
  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'to-top';
  top.setAttribute('aria-label', isPl ? 'Wróć na górę' : 'Back to top');
  top.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  top.addEventListener('click', ()=>{
    window.scrollTo({top:0, behavior: reduceMotion ? 'auto' : 'smooth'});
    const m = document.getElementById('main'); if(m) m.focus({preventScroll:true});
  });
  document.body.appendChild(top);
  let ticking = false;
  function update(){
    ticking = false;
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if(bar) bar.style.setProperty('--p', p.toFixed(4));
    top.classList.toggle('show', window.scrollY > 700);
  }
  window.addEventListener('scroll', ()=>{ if(!ticking){ ticking = true; requestAnimationFrame(update); } }, {passive:true});
  window.addEventListener('resize', update);
  update();
})();

// ---- STAT COUNT-UP — the big number counts up once when it scrolls into view.
// Screen readers get the final value immediately (the animated copy is aria-hidden). ----
(function(){
  const el = document.querySelector('.stats .num-big');
  if(!el || reduceMotion) return;
  const text = el.textContent.trim();
  const m = text.match(/(\d[\d.,]*)/);
  if(!m) return;
  const raw = m[1];
  const target = parseFloat(raw.replace(/,/g,''));
  if(!isFinite(target) || target <= 0) return;
  const decimals = (raw.split('.')[1] || '').length;
  const useCommas = raw.indexOf(',') > -1;
  const pre = text.slice(0, m.index), post = text.slice(m.index + raw.length);
  const fmt = (v)=>{
    let t = v.toFixed(decimals);
    if(useCommas){ const [a,b] = t.split('.'); t = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.'+b : ''); }
    return pre + t + post;
  };
  const live = document.createElement('span'); live.setAttribute('aria-hidden','true'); live.textContent = fmt(0);
  const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
  el.textContent = ''; el.appendChild(sr); el.appendChild(live);
  const io = new IntersectionObserver((entries)=>{
    if(!entries[0].isIntersecting) return;
    io.disconnect();
    const dur = 1400, t0 = performance.now();
    (function tick(now){
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      live.textContent = fmt(target * eased);
      if(k < 1) requestAnimationFrame(tick); else live.textContent = text;
    })(t0);
  }, {threshold:.4});
  io.observe(el);
})();

// ---- ABOUT PHOTO STACK — prints stacked at angles; click/tap (or the ↻
// button, or Enter/Space on it) sends the top photo flying to the back. ----
(function(){
  const stack = document.getElementById('photoStack');
  if(!stack) return;
  const items = Array.from(stack.querySelectorAll('.photo-stack-item'));
  let order = items.map((_, i)=>i);          // order[pos] = item index
  function paint(){ order.forEach((idx, pos)=>items[idx].setAttribute('data-pos', pos < 5 ? pos : 'x')); }
  let busy = false;
  function next(){
    if(busy || items.length < 2) return;
    busy = true;
    const top = items[order[0]];
    if(reduceMotion){ order.push(order.shift()); paint(); busy = false; return; }
    top.classList.add('fly');
    setTimeout(()=>{
      order.push(order.shift());
      paint();
      top.classList.remove('fly');
      setTimeout(()=>{ busy = false; }, 350);
    }, 380);
  }
  stack.addEventListener('click', next);
  // entrance: prints drop in one after another when scrolled into view
  if(!reduceMotion){
    stack.classList.add('pre');
    const io = new IntersectionObserver((es)=>{
      if(!es[0].isIntersecting) return;
      io.disconnect();
      items.slice().reverse().forEach((it, i)=>{ it.style.transitionDelay = (i*110) + 'ms'; });
      requestAnimationFrame(()=>stack.classList.remove('pre'));
      setTimeout(()=>items.forEach((it)=>{ it.style.transitionDelay = ''; }), 1600);
    }, {threshold:.25});
    io.observe(stack);
  }
})();

// ---- SKILLS & TOOLS — pills fall into place when the section scrolls in ----
(function(){
  const grid = document.querySelector('.skills-grid');
  if(!grid || reduceMotion) return;
  const chips = Array.from(grid.querySelectorAll('.skill-chip'));
  if(!chips.length) return;
  const rand = (a,b)=>a + Math.random()*(b-a);
  chips.forEach((c, i)=>{
    c.style.setProperty('--d', Math.round(i*45 + rand(0,260)) + 'ms');
    c.style.setProperty('--spin', rand(-50,50).toFixed(1) + 'deg');
    c.style.setProperty('--rest', rand(-3,3).toFixed(1) + 'deg');
  });
  grid.classList.add('will-drop');
  const io = new IntersectionObserver((es)=>{
    if(!es[0].isIntersecting) return;
    io.disconnect();
    grid.classList.add('dropping');
    const longest = chips.length*45 + 260 + 1100;
    setTimeout(()=>{ grid.classList.remove('will-drop','dropping'); grid.classList.add('dropped'); }, longest);
  }, {threshold:.3});
  io.observe(grid);
})();

// ---- "6+ years" glass card — light follows the cursor, gentle 3D tilt ----
(function(){
  const card = document.querySelector('.stats-figure');
  if(!card || !window.matchMedia('(hover:hover)').matches) return;
  card.addEventListener('pointermove', (e)=>{
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--mx', (x*100).toFixed(1) + '%');
    card.style.setProperty('--my', (y*100).toFixed(1) + '%');
    if(!reduceMotion){
      card.style.setProperty('--ty', ((x - .5) * 8).toFixed(2) + 'deg');
      card.style.setProperty('--tx', ((.5 - y) * 8).toFixed(2) + 'deg');
    }
  });
  card.addEventListener('pointerleave', ()=>{
    card.style.setProperty('--tx', '0deg'); card.style.setProperty('--ty', '0deg');
  });
})();

// ---- FLOATING NAV THEME — dark glass over dark sections, light glass over
// light ones. Samples what's behind the bar at a few points (left / centre /
// right) and goes light when most of it is light. ----
(function(){
  const nav = document.querySelector('header.nav');
  if(!nav) return;
  const parse = (c)=>{ const m = c && c.match(/rgba?\(([^)]+)\)/); if(!m) return null; const p = m[1].split(',').map(parseFloat); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; };
  const lum = ({r,g,b})=>(0.299*r + 0.587*g + 0.114*b) / 255;
  function bgAt(x, y){
    const stack = document.elementsFromPoint(x, y);
    for(const el of stack){
      if(nav.contains(el) || el.closest('.scroll-progress,.rail,.to-top,.cursor-dot,.cursor-ring,.side-menu,.side-menu-overlay')) continue;
      let e = el;
      while(e && e !== document.documentElement){
        // page background follows the scroll theme (and may be mid-fade):
        // use the theme itself rather than the animating colour
        if(e === document.body && document.documentElement.dataset.pageTheme){
          return document.documentElement.dataset.pageTheme === 'dark' ? 0.05 : 0.92;
        }
        const cs = getComputedStyle(e);
        const c = parse(cs.backgroundColor);
        if(c && c.a > 0.5) return lum(c);
        if(cs.backgroundImage && cs.backgroundImage !== 'none'){
          const g = parse(cs.backgroundImage);   // first colour stop of a gradient
          if(g) return lum(g);
        }
        e = e.parentElement;
      }
      break;
    }
    const th = document.documentElement.dataset.pageTheme;
    if(th) return th === 'dark' ? 0.05 : 0.92;
    return lum(parse(getComputedStyle(document.body).backgroundColor) || {r:237,g:240,b:243});
  }
  let ticking = false;
  document.addEventListener('theme:change', ()=>requestAnimationFrame(()=>update()));
  function update(){
    ticking = false;
    const r = nav.getBoundingClientRect();
    const y = r.bottom - 4;
    const xs = [r.left + r.width*0.12, r.left + r.width*0.5, r.left + r.width*0.88];
    const light = xs.filter((x)=>bgAt(x, y) > 0.6).length >= 2;
    nav.classList.toggle('nav-light', light);
    document.body.classList.toggle('dark-nav', !light);
  }
  const req = ()=>{ if(!ticking){ ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', req, {passive:true});
  window.addEventListener('resize', req);
  window.addEventListener('load', req);
  update();
})();

// ---- RELATED WORK ROW — arrow buttons, mouse drag, button states ----
(function(){
  document.querySelectorAll('.related-work').forEach((sec)=>{
    const row = sec.querySelector('.related-grid');
    if(!row) return;
    const btns = sec.querySelectorAll('.related-btn');
    const step = ()=>{ const c = row.querySelector('.case-card, .prod-card'); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 24) : row.clientWidth * 0.8; };
    function update(){
      const max = row.scrollWidth - row.clientWidth - 2;
      btns.forEach((b)=>{ b.disabled = b.dataset.dir === '-1' ? row.scrollLeft <= 2 : row.scrollLeft >= max; });
      sec.classList.toggle('no-overflow', row.scrollWidth <= row.clientWidth + 2);
    }
    btns.forEach((b)=>b.addEventListener('click', ()=>{
      row.scrollBy({left: step() * Number(b.dataset.dir), behavior: reduceMotion ? 'auto' : 'smooth'});
    }));
    row.addEventListener('scroll', ()=>requestAnimationFrame(update), {passive:true});
    window.addEventListener('resize', update);
    update();
    // keyboard: arrow keys when the row is focused
    row.addEventListener('keydown', (e)=>{
      if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); row.scrollBy({left: step() * (e.key === 'ArrowRight' ? 1 : -1), behavior: reduceMotion ? 'auto' : 'smooth'}); }
    });
    // mouse drag (touch uses native swipe)
    let down = false, startX = 0, startL = 0, moved = false;
    row.addEventListener('pointerdown', (e)=>{ if(e.pointerType !== 'mouse') return; down = true; moved = false; startX = e.clientX; startL = row.scrollLeft; });
    window.addEventListener('pointermove', (e)=>{
      if(!down) return;
      const dx = e.clientX - startX;
      if(Math.abs(dx) > 5){ moved = true; row.classList.add('dragging'); }
      if(moved) row.scrollLeft = startL - dx;
    });
    window.addEventListener('pointerup', ()=>{
      if(!down) return; down = false;
      if(moved){ row.classList.remove('dragging'); const s = step(); row.scrollTo({left: Math.round(row.scrollLeft / s) * s, behavior: reduceMotion ? 'auto' : 'smooth'}); }
    });
    row.addEventListener('click', (e)=>{ if(moved){ e.preventDefault(); moved = false; } }, true);
  });
})();

// ---- CARD → PAGE TRANSITION — the clicked card's image morphs into the
// banner of the page it opens and its title glides into the headline (see
// style.css). The banner picture is preloaded while the pointer is on the
// card; on click we wait for it (at most ~0.6s) so the morph lands on a real
// image instead of an empty frame. Only one element may carry each name at a
// time, so earlier marks are cleared first. ----
(function(){
  if(reduceMotion || !window.CSSViewTransitionRule) return;
  const CARD = 'a[data-project], a.case-card, a.prod-card, a.project';
  const mediaOf = a => a.querySelector('[data-media]') || a.querySelector('.case-thumb, .prod-thumb');
  const titleOf = a => a.querySelector('.project-title, .case-body h3, .prod-head h3, h3');
  const cache = new Map();   // banner url -> Promise (resolves when decoded)

  function preload(a){
    const url = a && a.dataset.hero;
    if(!url) return Promise.resolve();
    if(!cache.has(url)){
      // ask for exactly the file the banner will load: the build turns Sanity
      // images into a srcset (lib/images.js), so mirror its widths and sizes
      const im = new Image();
      im.decoding = 'async';
      if(/^https:\/\/cdn\.sanity\.io\/images\//.test(url) && !/[?&]w=\d/.test(url)){
        const j = url.includes('?') ? '&' : '?';
        im.sizes = '(max-width: 1280px) 92vw, 1240px';
        im.srcset = [400, 700, 1000, 1400, 2000].map(w=>url + j + 'w=' + w + '&auto=format&q=80 ' + w + 'w').join(', ');
        im.src = url + j + 'w=1000&auto=format&q=80';
      } else {
        im.src = url;
      }
      cache.set(url, (im.decode ? im.decode() : new Promise(r=>{ im.onload = im.onerror = r; })).catch(()=>{}));
    }
    return cache.get(url);
  }
  const near = e => { const a = e.target.closest && e.target.closest(CARD); if(a) preload(a); };
  document.addEventListener('pointerover', near, { passive:true });
  document.addEventListener('pointerdown', near, { passive:true });
  document.addEventListener('focusin', near);
  // cards already on screen: warm their banners when the browser is idle
  const idle = window.requestIdleCallback || (fn=>setTimeout(fn, 1500));
  idle(()=>{ document.querySelectorAll(CARD).forEach(a=>{ const r = a.getBoundingClientRect(); if(r.bottom > 0 && r.top < innerHeight) preload(a); }); });

  function clearMarks(){
    document.querySelectorAll('[data-vt-mark]').forEach(n=>{ n.style.viewTransitionName = ''; n.removeAttribute('data-vt-mark'); });
  }
  function mark(el, name){ if(el){ el.style.viewTransitionName = name; el.setAttribute('data-vt-mark', ''); } }

  let pending = false;
  document.addEventListener('click', e=>{
    const a = e.target.closest && e.target.closest(CARD);
    if(!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if(a.target && a.target !== '_self') return;
    const url = new URL(a.href, location.href);
    if(url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    if(pending) return;
    pending = true;
    clearMarks();
    // this page's own banner / headline must not compete for the names
    document.documentElement.classList.remove('from-card');
    mark(mediaOf(a), 'card-media');
    mark(titleOf(a), 'card-title');
    try{
      sessionStorage.setItem('dw-card', '1');
      const ci = (mediaOf(a)||a).tagName === 'IMG' ? mediaOf(a) : (mediaOf(a)||a).querySelector('img');
      if(ci && ci.complete && ci.naturalWidth){
        sessionStorage.setItem('dw-card-img', ci.currentSrc || ci.src);
        sessionStorage.setItem('dw-card-pos', getComputedStyle(ci).objectPosition);
      } else { sessionStorage.removeItem('dw-card-img'); }
    }catch(_){}
    let gone = false;
    const go = ()=>{ if(gone) return; gone = true; pending = false; location.href = a.href; };
    preload(a).then(go);
    setTimeout(go, 350);   // never hold the click long — the card picture stands in meanwhile
  });
  // back to a page restored from cache: drop stale marks after the transition
  window.addEventListener('pageshow', e=>{ if(e.persisted){ pending = false; setTimeout(clearMarks, 1000); } });
})();
