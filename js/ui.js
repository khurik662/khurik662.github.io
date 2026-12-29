// DOM layer: loader, hero, exhibit panel, modal, bubble, minimap, cursor.

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class UI {
  constructor({ PROFILE, PROJECTS, I18N, TECH, getLang }) {
    Object.assign(this, { PROFILE, PROJECTS, I18N, TECH, getLang });
    this.panelIdx = -1;
    this.modalIdx = -1;
    this.bubbleTimer = 0;
    this.bubbleUntil = 0;
    this.cursor = { x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2 };
  }

  get L() { return this.I18N[this.getLang()]; }

  init({ stops, total, onJump, onLang }) {
    this.onJump = onJump;
    // minimap
    const mm = $('#mm-stops');
    mm.innerHTML = stops.map((s, k) => `<button class="mm-stop" data-k="${k}" style="left:${(s / total) * 100}%"></button>`).join('');
    mm.querySelectorAll('.mm-stop').forEach((b) => b.addEventListener('click', () => onJump(+b.dataset.k)));
    document.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', (e) => {
      e.preventDefault();
      onJump(el.dataset.jump === 'last' ? 'last' : +el.dataset.jump);
    }));

    // language
    $('#lang-toggle').addEventListener('click', () => {
      const next = this.getLang() === 'en' ? 'ru' : 'en';
      onLang(next);
      this.applyLang();
    });

    // panel
    $('#p-open').addEventListener('click', () => this.openModal(this.panelIdx));
    document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => this.closeModal()));

    // cursor
    if (!matchMedia('(pointer: coarse)').matches) {
      document.body.classList.add('has-cursor');
      const loop = () => {
        const c = this.cursor;
        c.rx += (c.x - c.rx) * 0.18;
        c.ry += (c.y - c.ry) * 0.18;
        $('.c-dot').style.transform = `translate(${c.x}px, ${c.y}px)`;
        $('.c-ring').style.transform = `translate(${c.rx}px, ${c.ry}px)`;
        requestAnimationFrame(loop);
      };
      loop();
      document.addEventListener('pointerover', (e) => {
        if (e.target.closest('a, button')) $('#cursor').classList.add('link');
      });
      document.addEventListener('pointerout', (e) => {
        if (e.target.closest('a, button')) $('#cursor').classList.remove('link');
      });
    }

    this.applyLang();
  }

  applyLang() {
    const L = this.L;
    const lang = this.getLang();
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const v = L[el.dataset.i18n];
      if (typeof v === 'string') el.textContent = v;
    });
    document.querySelectorAll('#lang-toggle span').forEach((s) => s.classList.toggle('on', s.dataset.l === lang));
    const stops = [L.stops[0], ...this.PROJECTS.map((p) => p[lang].title), L.stops[1]];
    document.querySelectorAll('.mm-stop').forEach((b, k) => { b.textContent = stops[k] || ''; });
    $('#hero-stack').innerHTML = this.TECH.map((t) => `<span>${esc(t)}</span>`).join('');
    $('.hero-name').textContent = this.PROFILE.name;
    $('#logo-name').textContent = this.PROFILE.handle;
    this.renderContacts();
    if (this.panelIdx >= 0) this.fillPanel(this.panelIdx);
    if (this.modalIdx >= 0) this.fillModal(this.modalIdx);
  }

  renderContacts(selector = '#contact-row') {
    const P = this.PROFILE;
    const L = this.L;
    const items = [];
    if (P.telegram) items.push(`<a class="btn btn-solid" href="${esc(P.telegram)}" target="_blank" rel="noopener">Telegram ↗</a>`);
    if (P.email) items.push(`<a class="btn${P.telegram ? '' : ' btn-solid'}" href="mailto:${esc(P.email)}">${esc(P.email)}</a>`);
    items.push(`<a class="btn ${items.length ? '' : 'btn-solid'}" href="${esc(P.github)}" target="_blank" rel="noopener">${esc(L.profile)} ↗</a>`);
    if (P.linkedin) items.push(`<a class="btn" href="${esc(P.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>`);
    if (P.resume) items.push(`<a class="btn" href="${esc(P.resume)}" target="_blank" rel="noopener">${esc(L.resume)} ↓</a>`);
    $(selector).innerHTML = items.join('');
  }

  // ── Loader ──
  trackLoading(getFrac) {
    let shown = 0;
    this.loadingTick = () => {
      shown += (Math.max(getFrac(), shown + 0.004 > 0.9 ? shown : shown + 0.004) - shown) * 0.12;
      const pct = Math.min(99, Math.round(shown * 100));
      $('#loader-num').textContent = pct;
      $('#loader-bar').style.width = `${pct}%`;
      if (!this.loaded) requestAnimationFrame(this.loadingTick);
    };
    this.loadingTick();
  }

  finishLoading(cb) {
    this.loaded = true;
    $('#loader-num').textContent = '100';
    $('#loader-bar').style.width = '100%';
    setTimeout(() => {
      $('#loader').classList.add('done');
      document.body.classList.add('ready');
      cb && cb();
    }, 350);
  }

  // ── Hero ──
  setHero(amt, ready) {
    const h = $('#hero');
    h.style.opacity = amt;
    h.style.visibility = amt < 0.01 ? 'hidden' : 'visible';
    h.style.translate = `0 ${(1 - amt) * -40}px`;
    $('#scroll-hint').classList.toggle('show', ready && amt > 0.9);
  }

  // ── Exhibit panel ──
  fillPanel(i) {
    const p = this.PROJECTS[i];
    const c = p[this.getLang()];
    const panel = $('#panel');
    panel.style.setProperty('--pa', p.accent);
    $('#p-num').textContent = String(i + 1).padStart(2, '0');
    $('.of').textContent = `/ ${String(this.PROJECTS.length).padStart(2, '0')}`;
    $('#p-title').textContent = c.title;
    $('#p-sub').textContent = c.subtitle;
    $('#p-short').textContent = c.short;
    $('#p-tags').innerHTML = p.tags.map((t) => `<span>${esc(t)}</span>`).join('');
    const code = $('#p-code');
    code.hidden = !p.repo;
    if (p.repo) code.href = p.repo;
    const live = $('#p-live');
    live.hidden = !p.live;
    if (p.live) live.href = p.live;
  }

  showPanel(i, side) {
    const panel = $('#panel');
    if (this.panelIdx !== i) {
      this.panelIdx = i;
      this.fillPanel(i);
    }
    panel.classList.toggle('right', side < 0);
    panel.classList.add('show');
  }

  // Screen area the exhibit panel leaves free (used on phones)
  freeRect(i, side) {
    const panel = $('#panel');
    if (this.panelIdx !== i) {
      this.panelIdx = i;
      this.fillPanel(i);
    }
    panel.classList.toggle('right', side < 0);
    const top = $('#top').offsetHeight;
    const map = $('#minimap').offsetTop;
    const r = { left: 0, right: innerWidth, top, bottom: map };
    const w = panel.offsetWidth;
    if (w > innerWidth * 0.6) r.bottom = panel.offsetTop;
    else if (side < 0) r.right = panel.offsetLeft;
    else r.left = panel.offsetLeft + w;
    return r;
  }

  hidePanel() { $('#panel').classList.remove('show'); }
  setFinal(on) { $('#final').classList.toggle('show', on); }

  // ── Minimap ──
  setStop(k) { document.querySelectorAll('.mm-stop').forEach((b, j) => b.classList.toggle('active', j === k)); }
  setProgress(f) { $('#mm-fill').style.width = `${Math.min(100, f * 100)}%`; }

  // ── Bubble ──
  say(text, ms = 3000, force = false) {
    if (!force && performance.now() < this.bubbleUntil - 600) return;
    $('#bubble-text').textContent = text;
    $('#bubble').classList.add('show');
    this.bubbleUntil = performance.now() + ms;
    clearTimeout(this.bubbleTimer);
    this.bubbleTimer = setTimeout(() => $('#bubble').classList.remove('show'), ms);
  }
  hush() {
    if ($('#bubble').classList.contains('show')) {
      $('#bubble').classList.remove('show');
      this.bubbleUntil = 0;
    }
  }
  placeBubble(x, y, visible) {
    const b = $('#bubble');
    b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(0, -100%)`;
    if (!visible) b.classList.remove('show');
  }

  // ── Cursor ──
  moveCursor(x, y) { this.cursor.x = x; this.cursor.y = y; }
  setCursor(mode, label) {
    const c = $('#cursor');
    if (this._mode === mode) return;
    this._mode = mode;
    c.classList.toggle('big', mode === 'big');
    if (mode !== 'big') c.classList.toggle('link', mode === 'link');
    $('#c-label').textContent = label;
  }

  // ── Modal ──
  modalOpen() { return this.modalIdx >= 0; }

  openModal(i) {
    if (i < 0) return;
    this.modalIdx = i;
    this.fillModal(i);
    $('#modal').classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    $('#modal .modal-card').scrollTop = 0;
  }

  closeModal() {
    this.modalIdx = -1;
    $('#modal').classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(() => { if (this.modalIdx < 0) $('#m-main').innerHTML = ''; }, 500);
  }

  fillModal(i) {
    const p = this.PROJECTS[i];
    const c = p[this.getLang()];
    const L = this.L;
    $('#modal').style.setProperty('--pa', p.accent);
    $('#m-num').textContent = String(i + 1).padStart(2, '0');
    $('#m-title').textContent = c.title;
    $('#m-sub').textContent = c.subtitle;
    $('#m-text').innerHTML = c.body.map((t) => `<p>${esc(t)}</p>`).join('');
    $('#m-pipeline').innerHTML = c.pipeline
      ? `<h3 class="mono">${esc(L.pipeline)}</h3><div class="pipeline">${c.pipeline.map((s) => `<span>${esc(s)}</span>`).join('<em>→</em>')}</div>`
      : '';
    $('#m-features').innerHTML = c.features.map(([t, d], k) => `<li><i>${String(k + 1).padStart(2, '0')}</i><div><b>${esc(t)}</b>${esc(d)}</div></li>`).join('');
    $('#m-tags').innerHTML = p.tags.map((t) => `<span>${esc(t)}</span>`).join('');
    const actions = [p.repo
      ? `<a class="btn btn-solid" href="${p.repo}" target="_blank" rel="noopener">${esc(L.code)} ↗</a>`
      : `<span class="btn btn-muted">${esc(L.noCode)}</span>`];
    if (p.live) actions.push(`<a class="btn" href="${p.live}" target="_blank" rel="noopener">${esc(L.live)} ↗</a>`);
    $('#m-actions').innerHTML = actions.join('');

    // media
    const media = [];
    if (p.gif) media.push({ src: p.gif, cap: c.captions[0] });
    p.images.forEach((src, k) => { if (!(p.gif && k === 0)) media.push({ src, cap: c.captions[k] || '' }); });
    if (p.gif && !media.find((m) => m.src === p.images[0])) media.push({ src: p.images[0], cap: c.captions[0] });
    const show = (k) => {
      const m = media[k];
      $('#m-main').innerHTML = `<img src="${m.src}" alt="${esc(m.cap)}">${m.cap ? `<span class="cap">${esc(m.cap)}</span>` : ''}${
        p.live ? `<button class="btn btn-solid launch">${esc(L.tryLive)} ▶</button>` : ''}`;
      const launch = $('#m-main .launch');
      if (launch) launch.addEventListener('click', () => {
        $('#m-main').innerHTML = `<iframe src="${p.live}" title="${esc(c.title)} live demo" loading="lazy"></iframe>`;
        document.querySelectorAll('#m-thumbs button').forEach((b) => b.classList.remove('on'));
      });
      document.querySelectorAll('#m-thumbs button').forEach((b, j) => b.classList.toggle('on', j === k));
    };
    $('#m-thumbs').innerHTML = media.length > 1
      ? media.map((m, k) => `<button aria-label="${esc(m.cap)}"><img src="${m.src}" alt=""></button>`).join('')
      : '';
    document.querySelectorAll('#m-thumbs button').forEach((b, k) => b.addEventListener('click', () => show(k)));
    show(0);
  }

  // ── No-WebGL fallback ──
  showFallback() {
    document.body.classList.add('ready');
    ['#loader', '#scene', '#hero', '#panel', '#final', '#minimap', '#keys', '#scroll-hint', '#bubble'].forEach((s) => { const el = $(s); if (el) el.style.display = 'none'; });
    const fb = $('#fallback');
    fb.hidden = false;
    fb.querySelector('p').textContent = this.L.noWebgl;
    this.renderContacts('#fallback-contact-row');
    $('#fallback-list').innerHTML = this.PROJECTS.map((p) => {
      const c = p[this.getLang()];
      return `<article class="fb-item"><h2>${esc(c.title)}</h2><p>${esc(c.subtitle)}</p><img src="${p.images[0]}" alt="">
        <p>${esc(c.short)}</p><p>${p.repo ? `<a href="${p.repo}">GitHub ↗</a>` : esc(this.L.noCode)}${p.live ? `<a href="${p.live}">${esc(this.L.live)} ↗</a>` : ''}</p></article>`;
    }).join('');
  }
}
