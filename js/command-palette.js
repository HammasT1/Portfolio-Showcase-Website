/* ==========================================================================
   ⌘K / Ctrl+K command palette: fuzzy-search every section, case study and
   quick action (copy email, résumé, book a call, profiles) from anywhere
   on the page. Keyboard first: ↑/↓ to move, Enter to run, Esc to close.

   Built as an accessible combobox: the input owns a listbox, the active
   option is tracked with aria-activedescendant, focus is trapped while
   open and returned to wherever it came from on close.
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  const EMAIL = 'muhammadhammasrasheed@gmail.com';
  const RESUME = 'assets/resume/Muhammad_Hammas_Rasheed_Flutter_Developer_CV.pdf';
  const LINKS = {
    github: 'https://github.com/HammasT1',
    linkedin: 'https://www.linkedin.com/in/muhammadhammasrasheed/',
    x: 'https://x.com/Hamiii098',
  };

  const ICONS = {
    section: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    project: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
    external: '<path d="M7 17L17 7M17 7H9M17 7V15"/>',
    top: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  };

  let overlay, input, list, items = [], filtered = [], active = 0, lastFocus = null, isOpen = false;

  // ---------- commands ----------

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (App.lenis) App.lenis.scrollTo(el, { offset: -20, duration: 1.2 });
    else el.scrollIntoView({ behavior: 'smooth' });
  }

  function openUrl(url) {
    window.open(url, '_blank', 'noopener');
  }

  async function copyEmail() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(EMAIL);
      } else {
        const ta = document.createElement('textarea');
        ta.value = EMAIL;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast(`Copied ${EMAIL}`);
    } catch (e) {
      toast("Couldn't copy. The email is in the Contact section.");
    }
  }

  function downloadResume() {
    const a = document.createElement('a');
    a.href = RESUME;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Downloading résumé…');
  }

  function bookCall() {
    // Reuse the availability card's button so the Calendly popup logic
    // (lazy load, ad-blocker fallback) lives in one place.
    const btn = document.getElementById('book-call');
    if (btn) btn.click();
    else openUrl('https://calendly.com/muhammadhammas670/project-meeting');
  }

  function buildCommands() {
    const sections = [
      ['hero', 'Home', 'top'],
      ['about', 'About', 'section'],
      ['skills', 'Skills', 'section'],
      ['work', 'Work', 'section'],
      ['github', 'Open Source / GitHub activity', 'section'],
      ['experience', 'Experience', 'section'],
      ['education', 'Education', 'section'],
      ['contact', 'Contact', 'section'],
    ]
      .filter(([id]) => document.getElementById(id))
      .map(([id, label, icon]) => ({
        group: 'Navigate',
        label,
        hint: 'Section',
        icon,
        keywords: id,
        run: () => scrollToSection(id),
      }));

    const projects = (App.projectsData || []).map((p) => ({
      group: 'Case studies',
      label: p.title,
      hint: p.tags.slice(0, 2).join(' · '),
      icon: 'project',
      keywords: `${p.tags.join(' ')} ${p.stack.join(' ')} project case study`,
      run: () => App.openProjectById && App.openProjectById(p.id),
    }));

    const actions = [
      { label: 'Copy email address', hint: EMAIL, icon: 'copy', keywords: 'mail contact', run: copyEmail },
      { label: 'Download résumé (PDF)', hint: 'CV', icon: 'download', keywords: 'resume cv pdf', run: downloadResume },
      { label: 'Book a call', hint: 'Calendly', icon: 'calendar', keywords: 'meeting schedule interview calendly', run: bookCall },
      { label: 'Send an email', hint: 'Opens your mail app', icon: 'mail', keywords: 'mail contact message', run: () => (window.location.href = `mailto:${EMAIL}`) },
      { label: 'Open GitHub profile', hint: '@HammasT1', icon: 'external', keywords: 'code repos', run: () => openUrl(LINKS.github) },
      { label: 'Open LinkedIn profile', hint: 'LinkedIn', icon: 'external', keywords: 'social network', run: () => openUrl(LINKS.linkedin) },
      { label: 'Open X / Twitter profile', hint: '@Hamiii098', icon: 'external', keywords: 'twitter social', run: () => openUrl(LINKS.x) },
    ].map((a) => ({ group: 'Actions', ...a }));

    return [...actions, ...sections, ...projects];
  }

  // ---------- fuzzy matching ----------

  // Subsequence match with bonuses for word starts and consecutive runs;
  // returns -1 for no match. Label matches outrank keyword-only matches.
  function score(query, text) {
    const q = query.toLowerCase();
    const t = text.toLowerCase();
    let s = 0;
    let ti = 0;
    let run = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const ch = q[qi];
      if (ch === ' ') continue;
      const found = t.indexOf(ch, ti);
      if (found === -1) return -1;
      const wordStart = found === 0 || /[\s\-/·(]/.test(t[found - 1]);
      run = found === ti ? run + 1 : 0;
      s += 1 + (wordStart ? 3 : 0) + run * 2;
      ti = found + 1;
    }
    return s - t.length * 0.01;
  }

  function filter(query) {
    const q = query.trim();
    if (!q) return items.slice();
    return items
      .map((it) => {
        const labelScore = score(q, it.label);
        const kwScore = score(q, `${it.label} ${it.hint} ${it.keywords} ${it.group}`);
        const best = Math.max(labelScore >= 0 ? labelScore + 5 : -1, kwScore);
        return { it, best };
      })
      .filter((r) => r.best >= 0)
      .sort((a, b) => b.best - a.best)
      .map((r) => r.it);
  }

  // ---------- rendering ----------

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function render() {
    if (!filtered.length) {
      list.innerHTML = `<li class="cmdk__empty" role="presentation">No results for “${escapeHtml(input.value.trim())}”</li>`;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    // With a query, results are ranked; without one, they stay grouped.
    const grouped = !input.value.trim();
    let html = '';
    let lastGroup = '';
    filtered.forEach((it, i) => {
      if (grouped && it.group !== lastGroup) {
        html += `<li class="cmdk__group" role="presentation">${it.group}</li>`;
        lastGroup = it.group;
      }
      html += `
        <li class="cmdk__item${i === active ? ' is-active' : ''}" role="option" id="cmdk-opt-${i}" aria-selected="${i === active}" data-index="${i}">
          <svg class="cmdk__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[it.icon] || ICONS.section}</svg>
          <span class="cmdk__label">${escapeHtml(it.label)}</span>
          <span class="cmdk__hint">${escapeHtml(it.hint || '')}</span>
        </li>`;
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', `cmdk-opt-${active}`);
  }

  function setActive(i, scroll) {
    if (!filtered.length) return;
    active = (i + filtered.length) % filtered.length;
    list.querySelectorAll('.cmdk__item').forEach((el) => {
      const on = Number(el.dataset.index) === active;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
      if (on && scroll) el.scrollIntoView({ block: 'nearest' });
    });
    input.setAttribute('aria-activedescendant', `cmdk-opt-${active}`);
  }

  function runActive() {
    const cmd = filtered[active];
    if (!cmd) return;
    close(true);
    // Navigating or opening another case study from inside an open case
    // study: close that one first, then run once its exit animation ends.
    const needsPage = cmd.group === 'Navigate' || cmd.group === 'Case studies';
    if (needsPage && detailOpen()) {
      const closeBtn = document.getElementById('project-detail-close');
      if (closeBtn) closeBtn.click();
      setTimeout(() => cmd.run(), 900);
      return;
    }
    // Let the palette's close settle before scrolling/opening things.
    setTimeout(() => cmd.run(), 60);
  }

  // ---------- toast ----------

  let toastTimer = null;
  function toast(message) {
    let el = document.getElementById('cmdk-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cmdk-toast';
      el.className = 'cmdk-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2200);
  }

  // ---------- open / close ----------

  function detailOpen() {
    const d = document.getElementById('project-detail');
    return d && d.classList.contains('is-open');
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    items = buildCommands();
    lastFocus = document.activeElement;
    input.value = '';
    filtered = items.slice();
    active = 0;
    render();
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    if (App.stopScroll) App.stopScroll();
    input.focus();
  }

  function close(skipFocusRestore) {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    // Keep page scrolling locked if a case study is still open underneath.
    if (App.startScroll && !detailOpen()) App.startScroll();
    setTimeout(() => {
      if (!isOpen) overlay.hidden = true;
    }, 200);
    if (!skipFocusRestore && lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function buildDom() {
    overlay = document.createElement('div');
    overlay.className = 'cmdk';
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="cmdk__backdrop" data-cmdk-close></div>
      <div class="cmdk__dialog" role="dialog" aria-modal="true" aria-label="Command menu">
        <div class="cmdk__search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input class="cmdk__input" type="text" placeholder="Search sections, projects, actions…" autocomplete="off" spellcheck="false"
            role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" aria-label="Search commands" />
          <kbd class="cmdk__esc">Esc</kbd>
        </div>
        <ul class="cmdk__list" id="cmdk-list" role="listbox" aria-label="Results"></ul>
        <div class="cmdk__footer" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> select</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    input = overlay.querySelector('.cmdk__input');
    list = overlay.querySelector('.cmdk__list');

    input.addEventListener('input', () => {
      filtered = filter(input.value);
      active = 0;
      render();
      list.scrollTop = 0;
    });

    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive(active + 1, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive(active - 1, true);
      } else if (e.key === 'Home' && e.ctrlKey) {
        setActive(0, true);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runActive();
      } else if (e.key === 'Escape') {
        // Don't let Escape also close a case study open underneath.
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === 'Tab') {
        // Focus trap: the input is the only focusable control.
        e.preventDefault();
        input.focus();
      }
    });

    list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('.cmdk__item');
      if (li && Number(li.dataset.index) !== active) setActive(Number(li.dataset.index), false);
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.cmdk__item');
      if (!li) return;
      setActive(Number(li.dataset.index), false);
      runActive();
    });
    overlay.querySelector('[data-cmdk-close]').addEventListener('click', () => close());
    // Keep wheel scrolling inside the results list instead of Lenis.
    list.setAttribute('data-lenis-prevent', '');
  }

  function init() {
    buildDom();

    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    document.querySelectorAll('[data-cmdk-key]').forEach((k) => {
      k.textContent = isMac ? '⌘K' : 'Ctrl K';
    });

    document.addEventListener(
      'keydown',
      (e) => {
        if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
          e.preventDefault();
          if (isOpen) close();
          else open();
        }
      },
      // Capture phase, so the shortcut works even while a form field has focus.
      true
    );

    document.querySelectorAll('[data-cmdk-open]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        // The mobile menu closes itself on link clicks; open after it does.
        setTimeout(open, el.closest('.nav-list') ? 350 : 0);
      });
    });
  }

  App.initCommandPalette = init;
})();
