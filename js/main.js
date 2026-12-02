/* Oak & Nail Handyman Services · interactions
   No dependencies. Everything degrades gracefully: without JS, the nav links,
   anchors, FAQ (<details>) and gallery images still work. */
(() => {
  'use strict';

  /* =========================================================
     FORM INTEGRATION POINT
     ---------------------------------------------------------
     This is a DEMO: by default nothing is sent anywhere.
     To make the form live, create a form endpoint (for example
     Formspree: https://formspree.io → New form → copy the URL
     like "https://formspree.io/f/xxxxxxx") and paste it below.
     With an endpoint set, the form POSTs multipart data, photos
     included, and also update the demo notices in index.html.
     ========================================================= */
  const FORM_ENDPOINT = '';

  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: mobile menu + scrolled state ---------- */
  const header = $('.site-header');
  const toggle = $('.menu-toggle');
  const nav = $('#main-nav');
  const mqDesktop = matchMedia('(min-width: 960px)');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('menu-open', open);
    document.body.classList.toggle('no-scroll', open && !mqDesktop.matches);
  }
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('menu-open')) { setMenu(false); toggle.focus(); }
  });
  mqDesktop.addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Services: swap the large photo on hover / focus ---------- */
  const stageImg = $('[data-stage]');
  const stageCap = $('[data-stage-caption]');
  const items = $$('.service-item');
  function activate(item) {
    if (!stageImg || item.classList.contains('is-active')) return;
    items.forEach((i) => i.classList.toggle('is-active', i === item));
    const src = `images/${item.dataset.img}-900.webp`;
    stageCap.textContent = $('h3', item).textContent;
    if (reduceMotion) { stageImg.src = src; return; }
    stageImg.classList.add('is-swapping');
    const pre = new Image();
    pre.onload = pre.onerror = () => { stageImg.src = src; stageImg.classList.remove('is-swapping'); };
    pre.src = src;
  }
  if (items.length) {
    items[0].classList.add('is-active');
    items.forEach((item) => {
      item.addEventListener('mouseenter', () => { if (mqDesktop.matches) activate(item); });
      item.addEventListener('focusin', () => { if (mqDesktop.matches) activate(item); });
    });
  }

  /* ---------- Estimate form ---------- */
  const form = $('#estimate-form');
  if (!form) return;
  const steps = $$('.step[data-step]', form);
  const progress = $$('.progress li', form);
  const announcer = $('[data-announcer]');
  const success = $('[data-success]');
  const card = $('[data-form-card]');
  const cover = $('[data-cover]');
  const layer = $('[data-form-layer]');
  const select = $('#service');
  let current = 1;

  const announce = (msg) => { announcer.textContent = ''; setTimeout(() => { announcer.textContent = msg; }, 60); };

  /* ---------- Service selection: chips open the form in place ----------
     The hero and estimate pickers stay in sync. Picking a service never scrolls
     the page: the estimate card's cover fades out and the form fades in under it,
     with the service already filled in. Picking the same chip again (or "Clear")
     deselects it and brings the cover back. */
  const pickChips = $$('[data-pick]');
  const clearButtons = $$('[data-pick-clear]');
  const pickStatus = $('[data-pick-status]');
  const pickName = $('[data-pick-name]');
  let selected = '';
  const serviceLabel = (v) => { const o = $(`option[value="${v}"]`, select); return o ? o.textContent : ''; };

  function setService(value, { speak = true } = {}) {
    if (value && !$(`option[value="${value}"]`, select)) return;
    const wasOpen = !!selected;
    if (value && !success.hidden) resetForm({ keepCover: true });
    selected = value;
    pickChips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.pick === value)));
    clearButtons.forEach((b) => { if (b.closest('.picker-estimate')) b.hidden = !value; });
    if (pickStatus) { pickStatus.classList.toggle('is-on', !!value); if (value) pickName.textContent = serviceLabel(value); }
    if (value) {
      select.value = value;
      setError('service', '');
    }
    const open = !!value;
    card.classList.toggle('is-open', open);
    layer.inert = !open;
    cover.setAttribute('aria-hidden', String(open));
    if (!open && layer.contains(document.activeElement)) document.activeElement.blur();
    if (!speak) return;
    if (open && !wasOpen) announce(`${serviceLabel(value)} selected. The estimate form is open.`);
    else if (open) announce(`Service changed to ${serviceLabel(value)}.`);
    else if (wasOpen) announce('Selection cleared. The estimate form is hidden again.');
  }

  pickChips.forEach((chip) => chip.addEventListener('click', () => {
    setService(selected === chip.dataset.pick ? '' : chip.dataset.pick);
  }));
  clearButtons.forEach((b) => b.addEventListener('click', () => {
    setService('');
    const first = $('.picker-estimate [data-pick]');
    if (b.closest('.picker-estimate') && first) first.focus();
  }));
  /* "Get an estimate" links in the services list: the visitor asked to go there */
  $$('.service-link[data-service]').forEach((link) => link.addEventListener('click', () => setService(link.dataset.service)));
  /* Changing the dropdown inside the form keeps the chips in sync */
  select.addEventListener('change', () => { if (select.value) setService(select.value, { speak: false }); });

  /* Validation rules: return an error message, or '' when valid */
  const digits = (v) => v.replace(/\D/g, '');
  const usPhone = (v) => { const d = digits(v); return d.length === 11 && d[0] === '1' ? d.slice(1) : d; };
  const rules = {
    service: (v) => (v ? '' : 'Please choose the service you need.'),
    zip: (v) => {
      v = v.trim();
      if (!v) return 'Please enter the ZIP code of the property.';
      return /^\d{5}(-\d{4})?$/.test(v) ? '' : 'Enter a valid 5-digit ZIP code, like 27601.';
    },
    description: (v) => {
      const n = v.trim().length;
      if (!n) return 'Please describe the problem so we can estimate it.';
      return n < 20 ? `Please add a little more detail (at least 20 characters; ${n} so far).` : '';
    },
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your full name.'),
    email: (v) => {
      v = v.trim();
      if (!v) return 'Please enter your email address.';
      return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(v) ? '' : 'Enter a valid email address, like name@example.com.';
    },
    phone: (v) => {
      if (!digits(v)) return 'Please enter a phone number.';
      return usPhone(v).length === 10 ? '' : 'Enter a 10-digit US phone number, like (919) 555-0123.';
    },
  };
  const errorId = { service: 'service-error', zip: 'zip-error', description: 'desc-error', name: 'name-error', email: 'email-error', phone: 'phone-error' };
  const stepFields = { 1: ['service', 'zip'], 2: ['description'], 3: ['name', 'email', 'phone', 'contact'] };

  function setError(name, msg) {
    if (name === 'contact') {
      const group = $('.radio-group', form);
      group.classList.toggle('is-invalid', !!msg);
      $$('input[name="contact"]', form).forEach((r) => r.setAttribute('aria-invalid', String(!!msg)));
      $('#contact-error').textContent = msg;
      return;
    }
    const el = form.elements[name];
    el.setAttribute('aria-invalid', String(!!msg));
    $(`#${errorId[name]}`).textContent = msg;
  }

  function check(name) {
    let msg;
    if (name === 'contact') msg = form.querySelector('input[name="contact"]:checked') ? '' : 'Please choose how you’d like us to reach you.';
    else msg = rules[name](form.elements[name].value);
    setError(name, msg);
    return !msg;
  }

  function validateStep(n) {
    const bad = stepFields[n].filter((f) => !check(f));
    if (bad.length) {
      const first = bad[0] === 'contact' ? $('input[name="contact"]', form) : form.elements[bad[0]];
      first.focus();
      announce(bad.length === 1 ? 'Please fix the highlighted field.' : `Please fix the ${bad.length} highlighted fields.`);
    }
    return !bad.length;
  }

  /* Live validation: validate on blur once a field has content, re-validate while fixing */
  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    el.addEventListener('blur', () => { if (el.value.trim() || el.getAttribute('aria-invalid') === 'true') check(name); });
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { if (el.getAttribute('aria-invalid') === 'true') check(name); });
  });
  $$('input[name="contact"]', form).forEach((r) => r.addEventListener('change', () => check('contact')));

  /* ZIP: soft note when it looks outside the Raleigh area (not an error) */
  const zip = form.elements.zip;
  const zipHint = $('#zip-hint');
  const zipDefault = zipHint.textContent;
  zip.addEventListener('input', () => { zip.value = zip.value.replace(/[^\d-]/g, ''); });
  zip.addEventListener('blur', () => {
    const v = zip.value.trim();
    const outside = /^\d{5}/.test(v) && !/^27[5-7]/.test(v);
    zipHint.textContent = outside ? 'That ZIP looks outside our usual Raleigh-area range. Send it anyway and we’ll confirm.' : zipDefault;
    zipHint.classList.toggle('is-note', outside);
  });

  /* Phone: tidy formatting once the number is complete */
  const phone = form.elements.phone;
  phone.addEventListener('blur', () => {
    const d = usPhone(phone.value);
    if (d.length === 10) phone.value = `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  });

  /* Description character counter */
  const desc = form.elements.description;
  const counter = $('[data-count]', form);
  const updateCount = () => { counter.textContent = desc.value.length; };
  desc.addEventListener('input', updateCount);

  /* Step navigation */
  function goTo(n, focus = true) {
    current = n;
    steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
    progress.forEach((li, i) => {
      li.classList.toggle('is-current', i + 1 === n);
      li.classList.toggle('is-done', i + 1 < n);
      if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (!focus) return;
    const legend = $(`.step[data-step="${n}"] .step-title`, form);
    legend.setAttribute('tabindex', '-1');
    legend.focus({ preventScroll: true });
    const top = card.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    announce(`Step ${n} of 3: ${legend.textContent}`);
  }
  $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => { if (validateStep(current)) goTo(current + 1); }));
  $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => goTo(current - 1)));

  /* ---------- Photos: preview locally, remove, limits ---------- */
  const MAX_FILES = 6;
  const MAX_MB = 10;
  const fileInput = $('#photos');
  const dropzone = $('[data-dropzone]');
  const thumbs = $('[data-thumbs]');
  const photoError = $('#photos-error');
  let photos = [];
  let uid = 0;

  const fmtSize = (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
  const isImage = (f) => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp|gif)$/i.test(f.name);

  function addFiles(list) {
    const problems = [];
    let added = 0;
    for (const f of list) {
      if (photos.length >= MAX_FILES) { problems.push(`You can add up to ${MAX_FILES} photos, so the rest were skipped.`); break; }
      if (!isImage(f)) { problems.push(`“${f.name}” isn’t an image file.`); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { problems.push(`“${f.name}” is larger than ${MAX_MB} MB.`); continue; }
      if (photos.some((p) => p.file.name === f.name && p.file.size === f.size)) continue;
      photos.push({ id: ++uid, file: f, url: URL.createObjectURL(f) });
      added++;
    }
    photoError.textContent = problems.join(' ');
    fileInput.value = '';
    renderThumbs();
    if (added) announce(`${added} photo${added > 1 ? 's' : ''} added. ${photos.length} of ${MAX_FILES} selected.`);
  }

  function removePhoto(id) {
    const i = photos.findIndex((p) => p.id === id);
    if (i < 0) return;
    URL.revokeObjectURL(photos[i].url);
    const name = photos[i].file.name;
    photos.splice(i, 1);
    photoError.textContent = '';
    renderThumbs();
    const buttons = $$('.thumb-remove', thumbs);
    (buttons[Math.min(i, buttons.length - 1)] || fileInput).focus();
    announce(`Removed ${name}. ${photos.length} of ${MAX_FILES} photos selected.`);
  }

  function renderThumbs() {
    thumbs.innerHTML = '';
    photos.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'thumb';
      const img = document.createElement('img');
      img.src = p.url;
      img.alt = '';
      img.onerror = () => {
        const fb = document.createElement('div');
        fb.className = 'thumb-fallback';
        fb.textContent = 'Preview not available';
        img.replaceWith(fb);
      };
      const meta = document.createElement('div');
      meta.className = 'thumb-meta';
      const nm = document.createElement('span');
      nm.className = 'thumb-name';
      nm.textContent = p.file.name;
      nm.title = p.file.name;
      meta.append(nm, fmtSize(p.file.size));
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'thumb-remove';
      rm.setAttribute('aria-label', `Remove photo ${p.file.name}`);
      rm.innerHTML = '<span aria-hidden="true">×</span>';
      rm.addEventListener('click', () => removePhoto(p.id));
      li.append(img, meta, rm);
      thumbs.append(li);
    });
    let count = $('.photo-count', dropzone.parentNode);
    if (!count) { count = document.createElement('p'); count.className = 'photo-count'; thumbs.after(count); }
    count.textContent = photos.length ? `${photos.length} of ${MAX_FILES} photos selected` : '';
    const full = photos.length >= MAX_FILES;
    fileInput.disabled = full;
    dropzone.classList.toggle('is-full', full);
    $('.drop-inner strong', dropzone).textContent = full ? 'Photo limit reached' : photos.length ? 'Add more photos' : 'Add photos';
  }

  fileInput.addEventListener('change', () => addFiles(fileInput.files));
  ['dragenter', 'dragover'].forEach((ev) => dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    if (!fileInput.disabled) dropzone.classList.add('is-drag');
  }));
  ['dragleave', 'dragend', 'drop'].forEach((ev) => dropzone.addEventListener(ev, () => dropzone.classList.remove('is-drag')));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    if (!fileInput.disabled && e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });

  /* ---------- Submit ---------- */
  const submitBtn = $('.btn-submit', form);
  const submitLabel = $('.btn-label', submitBtn);
  const submitText = submitLabel.textContent;

  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('is-loading', on);
    submitBtn.setAttribute('aria-busy', String(on));
    submitLabel.textContent = on ? (FORM_ENDPOINT ? 'Sending your request…' : 'Preparing your request…') : submitText;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (current < 3) { if (validateStep(current)) goTo(current + 1); return; }
    for (const n of [1, 2]) {
      if (!stepFields[n].every((f) => check(f))) { goTo(n); validateStep(n); return; }
    }
    if (!validateStep(3)) return;

    $('.form-alert', form)?.remove();
    setLoading(true);
    try {
      if (FORM_ENDPOINT) {
        const data = new FormData(form);
        data.delete('photos');
        photos.forEach((p) => data.append('photos', p.file, p.file.name));
        const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } else {
        await new Promise((r) => setTimeout(r, 1200)); // demo: simulate the wait, send nothing
      }
      showSuccess();
    } catch (err) {
      setLoading(false);
      const alert = document.createElement('p');
      alert.className = 'form-alert';
      alert.setAttribute('role', 'alert');
      alert.textContent = 'Something went wrong and your request wasn’t sent. Please try again, or call us instead.';
      submitBtn.closest('.step-actions').after(alert);
    }
  });

  function showSuccess() {
    const fd = new FormData(form);
    const first = String(fd.get('name')).trim().split(/\s+/)[0] || 'there';
    $('[data-success-name]').textContent = first;
    const d = String(fd.get('description')).trim();
    const rows = [
      ['Service', select.options[select.selectedIndex].text],
      ['ZIP code', String(fd.get('zip')).trim()],
      ['Contact by', `${fd.get('contact')} · ${fd.get('contact') === 'Email' ? String(fd.get('email')).trim() : String(fd.get('phone')).trim()}`],
      ['Photos', photos.length ? `${photos.length} attached (kept on your device)` : 'None'],
      ['Description', d.length > 160 ? `${d.slice(0, 160)}…` : d],
    ];
    const summary = $('[data-summary]');
    summary.innerHTML = '';
    rows.forEach(([k, v]) => {
      const div = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      div.append(dt, dd); summary.append(div);
    });
    setLoading(false);
    form.hidden = true;
    $('.demo-banner', card).hidden = true;
    success.hidden = false;
    success.focus({ preventScroll: true });
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function resetForm({ focus = false, keepCover = false } = {}) {
    form.reset();
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    photos = [];
    renderThumbs();
    photoError.textContent = '';
    Object.keys(rules).forEach((n) => setError(n, ''));
    setError('contact', '');
    zipHint.textContent = zipDefault;
    zipHint.classList.remove('is-note');
    updateCount();
    success.hidden = true;
    form.hidden = false;
    $('.demo-banner', card).hidden = false;
    goTo(1, false);
    if (keepCover) return;
    setService('', { speak: false });
    if (focus) { const first = $('.picker-estimate [data-pick]'); if (first) first.focus(); }
    announce('Ready for a new request. Choose a service to open the form.');
  }
  $('[data-reset]').addEventListener('click', () => resetForm({ focus: true }));

  goTo(1, false);
  updateCount();
  setService('', { speak: false });

  /* ---------- Mobile quick-action bar ---------- */
  const bar = $('[data-mobile-bar]');
  const hero = $('.hero');
  const estimate = $('#estimate');
  if (bar && 'IntersectionObserver' in window) {
    const state = { hero: true, estimate: false };
    const update = () => bar.classList.toggle('is-visible', !state.hero && !state.estimate);
    new IntersectionObserver(([e]) => { state.hero = e.isIntersecting; update(); }, { threshold: 0.15 }).observe(hero);
    new IntersectionObserver(([e]) => { state.estimate = e.isIntersecting; update(); }, { threshold: 0.05 }).observe(estimate);
  }

  /* ---------- Gallery lightbox ---------- */
  const lb = $('[data-lightbox]');
  const openers = $$('.g-open');
  const lbImg = $('[data-lb-img]');
  const lbCap = $('[data-lb-caption]');
  const lbTag = $('[data-lb-tag]');
  let lbIndex = 0;
  let lastFocus = null;

  function showSlide(i) {
    lbIndex = (i + openers.length) % openers.length;
    const b = openers[lbIndex];
    lbImg.src = b.dataset.full;
    lbImg.alt = $('img', b).alt;
    lbCap.textContent = b.dataset.caption;
    lbTag.textContent = b.dataset.tag;
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    showSlide(i);
    lb.hidden = false;
    document.body.classList.add('no-scroll');
    $('[data-lb-close]', lb).focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.classList.remove('no-scroll');
    if (lastFocus) lastFocus.focus();
  }
  openers.forEach((b, i) => b.addEventListener('click', () => openLb(i)));
  $('[data-lb-close]', lb).addEventListener('click', closeLb);
  $('[data-lb-prev]', lb).addEventListener('click', () => showSlide(lbIndex - 1));
  $('[data-lb-next]', lb).addEventListener('click', () => showSlide(lbIndex + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') showSlide(lbIndex - 1);
    else if (e.key === 'ArrowRight') showSlide(lbIndex + 1);
    else if (e.key === 'Tab') {
      const f = $$('button, a[href]', lb);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- "The little things": before / after illustrations ---------- */
  $$('[data-lt]').forEach((item) => {
    const btn = $('.lt-toggle', item);
    const title = $('svg title', item);
    btn.addEventListener('click', () => {
      const fixed = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(fixed));
      item.classList.toggle('is-fixed', fixed);
      if (title) title.textContent = fixed ? title.dataset.after : title.dataset.before;
    });
  });

  /* ---------- Service area: clickable communities + synced map ---------- */
  const towns = $$('.town[data-town]');
  const info = $('[data-area-info]');
  const mapLine = $('[data-map-line]');
  const pins = $$('[data-pin]');
  let lineAnim = 0;
  function moveLine(x, y) {
    cancelAnimationFrame(lineAnim);
    const x0 = Number(mapLine.getAttribute('x2')), y0 = Number(mapLine.getAttribute('y2'));
    if (reduceMotion) { mapLine.setAttribute('x2', x); mapLine.setAttribute('y2', y); return; }
    const t0 = performance.now(), dur = 450;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      mapLine.setAttribute('x2', (x0 + (x - x0) * e).toFixed(1));
      mapLine.setAttribute('y2', (y0 + (y - y0) * e).toFixed(1));
      if (p < 1) lineAnim = requestAnimationFrame(step);
    };
    lineAnim = requestAnimationFrame(step);
  }
  function selectTown(key) {
    const btn = towns.find((b) => b.dataset.town === key);
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    towns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    pins.forEach((p) => p.classList.toggle('is-active', p.dataset.pin === key));
    const pin = $(`[data-pin="${key}"]`);
    if (pin && pin.parentNode) pin.parentNode.appendChild(pin); // draw the active pin on top
    moveLine(Number(btn.dataset.x), Number(btn.dataset.y));
    const fill = () => {
      $('[data-area-tag]', info).textContent = btn.dataset.tag;
      $('[data-area-name]', info).textContent = btn.textContent;
      $('[data-area-meta]', info).textContent = btn.dataset.meta;
      $('[data-area-text]', info).textContent = btn.dataset.text;
      info.classList.remove('is-swapping');
    };
    if (reduceMotion) { fill(); return; }
    info.classList.add('is-swapping');
    setTimeout(fill, 200);
  }
  towns.forEach((b) => b.addEventListener('click', () => selectTown(b.dataset.town)));
  pins.forEach((p) => p.addEventListener('click', () => selectTown(p.dataset.pin)));
})();
