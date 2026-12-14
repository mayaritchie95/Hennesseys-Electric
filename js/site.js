/* Hennessey's Electric Ltd. — site behaviour (no tracking, no cookies) */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header: transparent over the hero, solid white once scrolled
  const header = $('#site-header');
  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('scrolled', y > 120);
    $('.to-top')?.classList.toggle('show', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  const toggle = $('.menu-toggle'), mnav = $('#mobile-nav');
  if (toggle && mnav) {
    const set = open => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
      mnav.classList.toggle('open', open);
      header.classList.toggle('menu-open', open);
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      set(open);
      if (open) $('a', mnav)?.focus();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && mnav.classList.contains('open')) { set(false); toggle.focus(); }
    });
    window.matchMedia('(min-width:1041px)').addEventListener('change', e => { if (e.matches) set(false); });
  }

  // Back to top
  $('.to-top')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    $('.skip')?.focus({ preventScroll: true });
  });

  // Scroll reveals (only when motion is allowed)
  const reveals = $$('[data-reveal]');
  if (document.documentElement.classList.contains('js-anim') && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('is-visible'));

  // Year
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  // Gallery filters
  const filt = $('.filters');
  if (filt) {
    const items = $$('.gallery-grid [data-cat]'), status = $('#gal-status');
    filt.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', filt).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      let n = 0;
      items.forEach(it => { const show = b.dataset.f === 'all' || it.dataset.cat.split(' ').includes(b.dataset.f); it.hidden = !show; if (show) n++; });
      if (status) status.textContent = `Showing ${n} project photo${n === 1 ? '' : 's'}`;
    });
  }

  // Lightbox (native <dialog>: focus trap and Esc built in)
  const lb = $('dialog.lb');
  if (lb) {
    const img = $('img', lb), cap = $('p', lb);
    let opener = null;
    $$('.gallery-item[data-full]').forEach(b => b.addEventListener('click', () => {
      opener = b;
      const alt = $('img', b).alt;
      img.src = b.dataset.full; img.alt = alt; cap.textContent = alt;
      lb.showModal ? lb.showModal() : window.open(b.dataset.full);
    }));
    $('.x', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', () => opener?.focus());
  }

  // Lead forms: accessible validation, then native POST (multipart, so photos attach)
  const MAX_FILES = 3, MAX_BYTES = 5 * 1024 * 1024;
  const rules = {
    name: v => v.trim().length > 1 || 'Please enter your name.',
    phone: v => v.replace(/\D/g, '').length >= 10 || 'Please enter a 10-digit phone number, e.g. 709-555-0123.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter an email address like name@example.com.',
    address: v => v.trim().length > 3 || 'Please enter the project address or town.',
    service: v => v !== '' || 'Please choose the service you need.',
    message: v => v.trim().length > 9 || 'Please tell us a little about the project (at least 10 characters).',
  };
  $$('form[data-lead]').forEach(form => {
    const msg = $('.form-msg', form);
    const setErr = (el, text) => {
      const id = el.id + '-err'; let e = document.getElementById(id);
      const hint = el.dataset.hint;
      if (text) {
        if (!e) { e = document.createElement('span'); e.className = 'err'; e.id = id; el.closest('.field,.hf-field').append(e); }
        e.textContent = text; el.setAttribute('aria-invalid', 'true');
        el.setAttribute('aria-describedby', [hint, id].filter(Boolean).join(' '));
      } else {
        e?.remove(); el.removeAttribute('aria-invalid');
        hint ? el.setAttribute('aria-describedby', hint) : el.removeAttribute('aria-describedby');
      }
    };
    const check = el => {
      let r = true;
      if (rules[el.name]) r = rules[el.name](el.value);
      if (el.type === 'file') {
        const fs = [...el.files];
        if (fs.length > MAX_FILES) r = `Please choose up to ${MAX_FILES} photos.`;
        else if (fs.reduce((a, f) => a + f.size, 0) > MAX_BYTES) r = 'Photos must total 5 MB or less. Try fewer or smaller photos.';
        else if (fs.some(f => !f.type.startsWith('image/'))) r = 'Please attach image files only.';
      }
      if (el.type === 'checkbox' && el.required && !el.checked) r = 'Please confirm you agree so we can contact you.';
      setErr(el, r === true ? '' : r);
      return r === true;
    };
    const fields = () => $$('input,select,textarea', form).filter(el => el.type !== 'hidden' && el.name !== '_honey');
    fields().forEach(el => el.addEventListener('blur', () => { if (el.hasAttribute('aria-invalid')) check(el); }));
    form.addEventListener('submit', e => {
      const bad = fields().filter(el => !check(el));
      const show = (cls, text) => { msg.className = 'form-msg ' + cls; msg.hidden = false; msg.textContent = text; };
      if (bad.length) {
        e.preventDefault();
        show('bad', `Please fix ${bad.length} field${bad.length > 1 ? 's' : ''} marked below.`);
        bad[0].focus();
        return;
      }
      // Inside a preview frame the form cannot reach the email service.
      if (window.self !== window.top) {
        e.preventDefault();
        show('info', 'This is a preview of the website, so the form cannot send yet. Please call 709-700-0992 or email Rynehennessey@gmail.com.');
        msg.focus();
        return;
      }
      msg.hidden = true;
      $('button[type=submit]', form).textContent = 'Sending…';
    });
  });
}
