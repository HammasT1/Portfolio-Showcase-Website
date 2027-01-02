/* ==========================================================================
   Projects showcase — renders cards from App.projectsData, adds
   cursor-following image parallax on card hover, and opens a full case
   study as a custom FLIP-style morph: a clone of the card's image
   animates from its on-grid position/size to the detail view's hero
   position, while the detail overlay fades in underneath it. Implemented
   by hand (getBoundingClientRect diffing + GSAP tweens) rather than the
   GSAP Flip plugin, to avoid depending on a CDN that may not mirror
   every bonus plugin.
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  let activeProject = null;
  let morphClone = null;
  // The currently-running open/close GSAP timeline, if any. Needed because
  // `activeProject` is set the instant openProject() starts (before its
  // animation even begins), so closeProject()'s `if (!activeProject)`
  // guard alone doesn't stop it from running WHILE the opening morph is
  // still mid-flight. Without this, a fast click on the close button
  // would leave both timelines fighting over `morphClone` — open's
  // deferred onComplete ends up removing close's clone instead of its
  // own, then close's onComplete tries to remove a clone that's already
  // null, throws, and finish() (which unlocks scroll and closes the
  // overlay) never runs. Confirmed directly: clicking close ~150ms after
  // opening left the overlay permanently stuck open, scroll permanently
  // locked, and an orphaned <img> floating in the DOM.
  let activeTimeline = null;

  /** Treats missing links and the '#' placeholder convention used
   *  elsewhere in this data file the same way: not a real link yet. */
  function isRealLink(url) {
    return Boolean(url) && url !== '#';
  }

  function cleanupMorphClone() {
    if (morphClone) {
      morphClone.remove();
      morphClone = null;
    }
  }

  // <source> pair for a project's demo clip: WebM first (smaller), MP4
  // fallback for Safari/iOS.
  function videoSources(base) {
    return `<source src="${base}.webm" type="video/webm" /><source src="${base}.mp4" type="video/mp4" />`;
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Small Dart highlighter for the case-study code: comments, strings,
  // annotations, keywords, numbers, types and function calls. Tokens are
  // matched in one pass, so a keyword inside a string or comment is never
  // re-coloured. Snippets are highlighted line by line (none of them use
  // multi-line strings or block comments), which keeps line numbers simple.
  const DART_KEYWORDS =
    'abstract|as|assert|async|await|break|case|catch|class|const|continue|covariant|default|factory|get|operator|set|typedef|do|dynamic|else|enum|extends|false|final|for|if|implements|import|in|is|late|mixin|new|null|on|override|required|return|static|super|switch|this|throw|true|try|var|void|while|with|yield|double|int|bool|num|String';
  const DART_PATTERN = new RegExp(
    [
      '(\\/\\/[^\\n]*)', // 1 comment
      "('(?:[^'\\\\]|\\\\.)*'|\"(?:[^\"\\\\]|\\\\.)*\")", // 2 string
      '(@[A-Za-z_]\\w*)', // 3 annotation
      `\\b(${DART_KEYWORDS})\\b`, // 4 keyword
      '\\b(0x[0-9A-Fa-f]+|\\d+(?:\\.\\d+)?(?:e-?\\d+)?)\\b', // 5 number
      '\\b([A-Z][A-Za-z0-9_]*)\\b', // 6 type
      '\\b([a-z_][A-Za-z0-9_]*)(?=\\()', // 7 function call
    ].join('|'),
    'g'
  );
  const TOKEN_CLASSES = ['c', 's', 'a', 'k', 'n', 't', 'f'];

  function highlightDart(code) {
    let out = '';
    let last = 0;
    code.replace(DART_PATTERN, (match, ...groups) => {
      const offset = groups[TOKEN_CLASSES.length];
      const cls = TOKEN_CLASSES[groups.slice(0, TOKEN_CLASSES.length).findIndex((g) => g !== undefined)];
      out += escapeHtml(code.slice(last, offset));
      out += `<span class="tok-${cls}">${escapeHtml(match)}</span>`;
      last = offset + match.length;
      return match;
    });
    return out + escapeHtml(code.slice(last));
  }

  function codeLinesMarkup(code, startLine) {
    return code
      .split('\n')
      .map(
        (line, i) =>
          `<span class="code-line"><span class="code-line__n" aria-hidden="true">${startLine + i}</span><span class="code-line__c">${highlightDart(line) || ' '}</span></span>`
      )
      .join('');
  }

  function buildSnippetsMarkup(project) {
    const snippets = project.snippets;
    const multi = snippets.length > 1;
    const tabs = multi
      ? `<div class="snippets__tabs" role="tablist" aria-label="Code excerpts">
          ${snippets
            .map(
              (s, i) =>
                `<button type="button" class="snippets__tab${i === 0 ? ' is-active' : ''}" role="tab" id="snip-tab-${i}" aria-controls="snip-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-snippet-tab="${i}">${s.title}</button>`
            )
            .join('')}
        </div>`
      : '';

    const panels = snippets
      .map((s, i) => {
        const url = `${project.source.repo}/blob/${project.source.ref}/${s.file}#L${s.start}-L${s.end}`;
        return `
        <div class="snippets__panel${i === 0 ? ' is-active' : ''}" ${multi ? `role="tabpanel" id="snip-panel-${i}" aria-labelledby="snip-tab-${i}"` : ''} data-snippet-panel="${i}" ${i === 0 ? '' : 'hidden'}>
          <p class="snippets__caption">${s.caption}</p>
          <figure class="code-block code-block--file">
            <figcaption>
              <span class="code-block__dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="code-block__file" title="${s.file}">${s.file}</span>
              <span class="code-block__lines">L${s.start}–${s.end}</span>
              <span class="code-block__actions">
                <button type="button" class="code-block__btn" data-copy-snippet="${i}" aria-label="Copy code">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  <span>Copy</span>
                </button>
                <a class="code-block__btn" href="${url}" target="_blank" rel="noopener" aria-label="View these lines on GitHub">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M17 7H9M17 7V15"/></svg>
                  <span>GitHub</span>
                </a>
              </span>
            </figcaption>
            <pre class="code-block__pre"><code>${codeLinesMarkup(s.code, s.start)}</code></pre>
          </figure>
        </div>`;
      })
      .join('');

    return `
      <div class="project-detail__section">
        <span class="project-detail__section-label">Code Highlights</span>
        <div class="project-detail__section-body snippets" data-snippets>
          ${tabs}
          ${panels}
        </div>
      </div>`;
  }

  // Tabs + copy buttons for the "Code Highlights" section. Called each time
  // a case study opens, since its markup is rebuilt then.
  function bindSnippetControls(root, project) {
    const wrap = root.querySelector('[data-snippets]');
    if (!wrap || !project.snippets) return;

    const tabs = [...wrap.querySelectorAll('[data-snippet-tab]')];
    const panels = [...wrap.querySelectorAll('[data-snippet-panel]')];
    const select = (index, focus) => {
      tabs.forEach((t, i) => {
        const on = i === index;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach((p, i) => {
        p.classList.toggle('is-active', i === index);
        p.hidden = i !== index;
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        select(next, true);
      });
    });

    wrap.querySelectorAll('[data-copy-snippet]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const text = project.snippets[Number(btn.dataset.copySnippet)].code;
        const label = btn.querySelector('span');
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
          } else {
            // Fallback for http:// or file:// where the Clipboard API is off.
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          label.textContent = 'Copied!';
          btn.classList.add('is-copied');
        } catch (err) {
          label.textContent = 'Failed';
        }
        setTimeout(() => {
          label.textContent = 'Copy';
          btn.classList.remove('is-copied');
        }, 1600);
      });
    });
  }

  function buildDiagramMarkup(diagram) {
    return `
      <ol class="arch-diagram" aria-label="Architecture layers, from UI down to data">
        ${diagram
          .map(
            (row, i) => `
          <li class="arch-diagram__layer" style="--i:${i}">
            <span class="arch-diagram__name">${row.layer}</span>
            <div class="arch-diagram__items">${row.items.map((it) => `<span>${it}</span>`).join('')}</div>
          </li>`
          )
          .join('<li class="arch-diagram__arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M6 13l6 6 6-6"/></svg></li>')}
      </ol>`;
  }

  function buildCardMarkup(project) {
    const hasRealImage = Boolean(project.image);
    const img =
      project.image ||
      App.utils.placeholderImage(1000, 750, {
        seed: project.imageSeed,
        label: project.title,
      });

    return `
      <article class="project-card" data-card-reveal data-project-id="${project.id}" tabindex="0" role="button"
        aria-label="Open case study: ${project.title}">
        <div class="project-card__media">
          <span class="project-card__index">${project.index} / 0${App.projectsData.length}</span>
          ${
            project.video
              ? `<span class="project-card__video-badge" aria-hidden="true">
                   <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                   Preview
                 </span>`
              : ''
          }
          <div class="project-card__media-inner" data-parallax-media>
            <img class="project-card__placeholder-img${hasRealImage ? ' has-real-image' : ''}" src="${img}" alt="${project.title} preview" loading="lazy" />
            ${
              project.video
                ? `<video class="project-card__video" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1">${videoSources(project.video)}</video>`
                : ''
            }
          </div>
          <div class="project-card__glow" aria-hidden="true"></div>
        </div>
        <div class="project-card__body">
          <div class="project-card__tags">
            ${project.tags.map((t) => `<span>${t}</span>`).join('')}
          </div>
          <h3 class="project-card__title">
            ${project.title}
            <span class="project-card__arrow" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M7 17L17 7M17 7H9M17 7V15"/></svg>
            </span>
          </h3>
          <p class="project-card__desc">${project.tagline}</p>
          <div class="project-card__footer">
            <span>${project.year}</span>
            <span>${project.duration}</span>
            <span>${project.role}</span>
          </div>
          <div class="project-card__links">
            ${
              isRealLink(project.links.code)
                ? `<a href="${project.links.code}" class="project-card__repo-link" data-repo-link target="_blank" rel="noopener">
                     View Repo
                     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17L17 7M17 7H9M17 7V15"/></svg>
                   </a>`
                : project.links.private
                  ? `<span class="project-card__repo-link project-card__repo-link--private">
                       <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
                       Private repo
                     </span>`
                  : `<span class="project-card__repo-link project-card__repo-link--soon">Repo coming soon</span>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderCards() {
    const list = document.getElementById('project-list');
    const countEl = document.getElementById('projects-count');
    if (!list || !App.projectsData) return;

    list.innerHTML = App.projectsData.map(buildCardMarkup).join('');
    if (countEl) countEl.textContent = String(App.projectsData.length).padStart(2, '0');
  }

  /**
   * Demo-clip previews. Desktop: the clip fades in over the screenshot and
   * plays while the card is hovered, then rewinds on leave. Touch: no
   * hover, so the clip plays while the card is mostly on screen instead.
   * Clips use preload="none", so nothing downloads until first needed.
   * Skipped under reduced motion (the case study still has the clip, with
   * controls, so it's opt-in there).
   */
  function addCardVideos() {
    if (App.utils.prefersReducedMotion()) return;

    const play = (card, video) => {
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
      card.classList.add('is-video-active');
    };
    const pause = (card, video, rewind) => {
      video.pause();
      card.classList.remove('is-video-active');
      if (rewind) {
        // Rewind after the fade-out so the jump isn't visible.
        setTimeout(() => {
          if (!card.classList.contains('is-video-active')) video.currentTime = 0;
        }, 400);
      }
    };

    // Only reveal once frames are actually painting — avoids a blank flash
    // while the clip loads on first hover.
    document.querySelectorAll('.project-card__video').forEach((video) => {
      const card = video.closest('.project-card');
      video.addEventListener('playing', () => card.classList.add('is-video-ready'));
    });

    if (App.utils.isTouchDevice()) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const card = entry.target;
            const video = card.querySelector('.project-card__video');
            if (entry.isIntersecting) play(card, video);
            else pause(card, video, false);
          });
        },
        { threshold: 0.6 }
      );
      document.querySelectorAll('.project-card').forEach((card) => {
        if (card.querySelector('.project-card__video')) observer.observe(card);
      });
      return;
    }

    document.querySelectorAll('.project-card').forEach((card) => {
      const video = card.querySelector('.project-card__video');
      if (!video) return;
      card.addEventListener('mouseenter', () => play(card, video));
      card.addEventListener('mouseleave', () => pause(card, video, true));
      card.addEventListener('focus', () => play(card, video));
      card.addEventListener('blur', () => pause(card, video, true));
    });
  }

  function addCardInteractions() {
    const cards = document.querySelectorAll('.project-card');

    cards.forEach((card) => {
      const mediaInner = card.querySelector('[data-parallax-media]');
      let xTo, yTo;

      if (!App.utils.isTouchDevice() && typeof gsap !== 'undefined') {
        xTo = gsap.quickTo(mediaInner, 'x', { duration: 0.7, ease: 'power3.out' });
        yTo = gsap.quickTo(mediaInner, 'y', { duration: 0.7, ease: 'power3.out' });

        card.addEventListener('mousemove', (e) => {
          const rect = card.querySelector('.project-card__media').getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width - 0.5;
          const relY = (e.clientY - rect.top) / rect.height - 0.5;
          xTo(relX * 24);
          yTo(relY * 24);
        });

        card.addEventListener('mouseleave', () => {
          xTo(0);
          yTo(0);
        });
      }

      // A continuous 3D tilt on the whole card toward the cursor — distinct
      // from the one-shot tilt-in entrance in addScrollEffects() (that one
      // plays once on scroll; this one tracks the pointer live for as long
      // as it's over the card).
      //
      // Deliberately gsap.to() per mousemove rather than gsap.quickTo():
      // verified directly (headless-browser probing, not a guess) that
      // quickTo silently no-ops for rotateX/rotateY/rotateZ on this
      // element once transformPerspective is involved — gsap.getProperty
      // reports the value updating, but it never composes into a visible
      // transform. quickTo works fine for x/y elsewhere in this file (see
      // the media parallax above); it's specifically the rotation+
      // perspective combination that breaks. Plain gsap.to() with
      // overwrite:'auto' has none of that limitation and is still cheap
      // enough for a per-mousemove call on 1-3 cards.
      if (!App.utils.isTouchDevice() && typeof gsap !== 'undefined' && !App.utils.prefersReducedMotion()) {
        // Kept deliberately subtle: a tilt effect on the same element that
        // owns the hover listeners is a known-unstable pattern at higher
        // angles — rotating the card shifts its own rendered bounding box,
        // which can push a corner out from under the cursor and fire a
        // native mouseleave, snapping the tilt back to 0, which un-shifts
        // the box and can immediately re-trigger mouseenter — a jittery
        // feedback loop, confirmed directly by tracking real mouseenter/
        // mousemove/mouseleave event coordinates during cursor movement
        // toward a corner. Keeping the max angle small and clamping the
        // input range short of the true edge keeps the rendered box's
        // displacement well inside the cursor's actual position at all
        // times, which is the standard fix for this technique.
        const tiltMax = 5;
        const inputClamp = 0.42;
        let cachedRect = null;
        gsap.set(card, { transformPerspective: 900 });

        card.addEventListener('mouseenter', () => {
          // Re-assert a centered pivot every time — the entrance tween
          // leaves transformOrigin at '50% 100%' (tilts up from the
          // bottom), which reads wrong for a "tilts toward the cursor"
          // hover interaction that should pivot from the card's center.
          gsap.set(card, { transformOrigin: '50% 50%' });
          // Cache the rect once per hover, before any tilt is applied —
          // reusing a live (transform-affected) rect for the relX/relY
          // math would make the tilt's own motion feed back into itself.
          cachedRect = card.getBoundingClientRect();
        });

        card.addEventListener('mousemove', (e) => {
          if (!cachedRect) cachedRect = card.getBoundingClientRect();
          const relX = App.utils.clamp((e.clientX - cachedRect.left) / cachedRect.width - 0.5, -inputClamp, inputClamp);
          const relY = App.utils.clamp((e.clientY - cachedRect.top) / cachedRect.height - 0.5, -inputClamp, inputClamp);
          gsap.to(card, {
            rotateY: relX * tiltMax,
            rotateX: relY * -tiltMax,
            scale: 1.008,
            duration: 0.6,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        });

        card.addEventListener('mouseleave', () => {
          cachedRect = null;
          gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            scale: 1,
            duration: 0.6,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        });
      }

      card.addEventListener('mouseenter', () => {
        document.dispatchEvent(new CustomEvent('cursor:view-enter'));
      });
      card.addEventListener('mouseleave', () => {
        document.dispatchEvent(new CustomEvent('cursor:view-leave'));
      });

      card.addEventListener('click', () => openProject(card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProject(card);
        }
      });

      // The repo link sits inside the whole-card click target — without
      // this, clicking it would both open it in a new tab AND trigger
      // openProject() via bubbling, popping the detail overlay open behind
      // the tab switch.
      const repoLink = card.querySelector('[data-repo-link]');
      if (repoLink) {
        repoLink.addEventListener('click', (e) => e.stopPropagation());
      }
    });
  }

  /**
   * Two independent scroll-driven effects per card, layered on top of the
   * mouse-parallax already applied to `[data-parallax-media]`:
   *   1. A one-shot 3D tilt-in as the card enters the viewport (opacity +
   *      y + a slight rotateX, giving cards real depth instead of a flat
   *      fade — distinct from the plain fade-up used for body copy).
   *   2. A continuous scroll-scrubbed drift on the media image (`yPercent`),
   *      which composes cleanly with the hover parallax's pixel-based
   *      `x`/`y` since GSAP tracks those as separate transform components.
   */
  function addScrollEffects() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const reducedMotion = App.utils.prefersReducedMotion();
    const cards = document.querySelectorAll('[data-card-reveal]');

    cards.forEach((card) => {
      if (reducedMotion) {
        gsap.set(card, { opacity: 1 });
        return;
      }

      gsap.set(card, { opacity: 0, y: 70, rotateX: 8, transformPerspective: 900, transformOrigin: '50% 100%' });

      gsap.to(card, {
        opacity: 1,
        y: 0,
        rotateX: 0,
        duration: 1,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          toggleActions: 'play none none reverse',
        },
      });

      const mediaInner = card.querySelector('[data-parallax-media]');
      gsap.to(mediaInner, {
        yPercent: -6,
        ease: 'none',
        scrollTrigger: {
          trigger: card,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    });
  }

  function buildDetailMarkup(project) {
    const hasRealImage = Boolean(project.image);
    const heroImg =
      project.image ||
      App.utils.placeholderImage(1600, 900, {
        seed: project.imageSeed,
        label: `${project.title} — Overview`,
      });

    // Real gallery images (project.gallery) win when present; otherwise
    // fall back to generated mockups only for projects with no real
    // screenshot at all yet (galleryCount) — a project that already has
    // one real image but no gallery yet renders no "Screens" section
    // rather than mixing a real shot with fake placeholder tiles.
    const gallery = project.gallery && project.gallery.length
      ? project.gallery
      : hasRealImage
        ? []
        : Array.from({ length: project.galleryCount || 0 }, (_, i) =>
            App.utils.placeholderImage(800, 500, {
              seed: project.imageSeed + i + 1,
              label: `${project.title} — Screen ${i + 1}`,
            })
          );

    return `
      <div class="project-detail__hero${hasRealImage ? ' has-real-image' : ''}">
        <img class="project-detail__hero-img${hasRealImage ? ' has-real-image' : ''}" id="project-detail-hero-img" src="${heroImg}" alt="${project.title} cover" />
      </div>

      <div class="container project-detail__intro">
        <div class="project-detail__eyebrow-row">
          <p class="eyebrow" style="margin-bottom:0;">Case Study · ${project.index}</p>
          <div class="project-detail__stack">
            ${project.tags.map((t) => `<span>${t}</span>`).join('')}
          </div>
        </div>
        <h2 class="project-detail__title">${project.title}</h2>
        <p class="project-detail__summary">${project.summary}</p>

        <dl class="project-detail__meta">
          <div><dt>Role</dt><dd>${project.role}</dd></div>
          <div><dt>Duration</dt><dd>${project.duration}</dd></div>
          <div><dt>Year</dt><dd>${project.year}</dd></div>
          <div><dt>Category</dt><dd>Mobile App</dd></div>
        </dl>
        ${
          project.metrics
            ? `<div class="project-detail__metrics" aria-label="At a glance">
          ${project.metrics.map((m) => `<div class="metric-tile"><span class="metric-tile__value">${m.value}</span><span class="metric-tile__label">${m.label}</span></div>`).join('')}
        </div>`
            : ''
        }
      </div>

      <div class="container">
        ${
          project.video
            ? `<div class="project-detail__section">
          <span class="project-detail__section-label">In Action</span>
          <div class="project-detail__section-body">
            <div class="project-detail__video-frame">
              <video class="project-detail__video" muted loop playsinline controls preload="metadata"
                ${App.utils.prefersReducedMotion() ? '' : 'autoplay'}
                aria-label="${project.title} demo recording">${videoSources(project.video)}</video>
            </div>
          </div>
        </div>`
            : ''
        }
        <div class="project-detail__section">
          <span class="project-detail__section-label">The Challenge</span>
          <div class="project-detail__section-body"><p>${project.problem}</p></div>
        </div>
        <div class="project-detail__section">
          <span class="project-detail__section-label">${project.challenge ? 'What I Built' : 'Approach'}</span>
          <div class="project-detail__section-body"><p>${project.approach}</p></div>
        </div>
        <div class="project-detail__section">
          <span class="project-detail__section-label">Architecture</span>
          <div class="project-detail__section-body">
            <p>${project.architecture}</p>
            ${project.diagram ? buildDiagramMarkup(project.diagram) : ''}
          </div>
        </div>
        ${
          project.challenge
            ? `<div class="project-detail__section">
          <span class="project-detail__section-label">Key Engineering Challenge</span>
          <div class="project-detail__section-body">
            <h3 class="challenge__title">${project.challenge.title}</h3>
            <div class="challenge__grid">
              <div class="challenge__part">
                <span class="challenge__tag challenge__tag--problem">Problem</span>
                <p>${project.challenge.problem}</p>
              </div>
              <div class="challenge__part">
                <span class="challenge__tag challenge__tag--solution">Solution</span>
                <p>${project.challenge.solution}</p>
              </div>
            </div>
            ${
              project.challenge.code
                ? `<figure class="code-block">
              <figcaption><span class="code-block__dots" aria-hidden="true"><i></i><i></i><i></i></span>Dart</figcaption>
              <pre><code>${highlightDart(project.challenge.code)}</code></pre>
            </figure>`
                : ''
            }
          </div>
        </div>`
            : ''
        }
        ${project.snippets && project.source ? buildSnippetsMarkup(project) : ''}
        <div class="project-detail__section">
          <span class="project-detail__section-label">Tech Stack</span>
          <div class="project-detail__section-body">
            <div class="project-detail__stack">${project.stack.map((s) => `<span>${s}</span>`).join('')}</div>
          </div>
        </div>
        <div class="project-detail__section">
          <span class="project-detail__section-label">${project.challenge ? 'Outcomes' : 'Highlights'}</span>
          <div class="project-detail__section-body">
            <div class="project-detail__meta" style="border:none; padding:0; margin:0;">
              ${project.results.map((r) => `<div><dt>${r.label}</dt><dd>${r.value}</dd></div>`).join('')}
            </div>
          </div>
        </div>
        ${
          gallery.length
            ? `<div class="project-detail__section">
          <span class="project-detail__section-label">Screens</span>
          <div class="project-detail__section-body">
            <div class="project-detail__gallery">
              ${gallery.map((src, i) => `<img src="${src}" alt="${project.title} screen ${i + 1}" loading="lazy" />`).join('')}
            </div>
          </div>
        </div>`
            : ''
        }

        <div class="project-detail__actions">
          ${
            isRealLink(project.links.code)
              ? `<a href="${project.links.code}" class="btn btn-primary" data-magnetic target="_blank" rel="noopener">View Source Code</a>`
              : ''
          }
          ${
            isRealLink(project.links.apk)
              ? `<a href="${project.links.apk}" class="btn btn-ghost btn-resume" data-magnetic target="_blank" rel="noopener">
                   <svg class="btn__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>
                   <span>Download APK</span>
                 </a>`
              : ''
          }
          ${
            isRealLink(project.links.live)
              ? `<a href="${project.links.live}" class="btn btn-ghost" data-magnetic target="_blank" rel="noopener">Watch Demo</a>`
              : ''
          }
          ${
            project.links.private
              ? `<p class="project-detail__link-note">
                   The source is in a private repo.
                   <a href="https://calendly.com/muhammadhammas670/project-meeting" data-book-call>Book a call</a>
                   and I'll walk you through the code.
                 </p>`
              : !isRealLink(project.links.code) && !isRealLink(project.links.live) && !isRealLink(project.links.apk)
                ? '<p class="project-detail__link-note">Links coming soon.</p>'
                : ''
          }
        </div>
      </div>
    `;
  }

  function openProject(card) {
    if (activeProject) return;
    const projectId = card.dataset.projectId;
    const project = App.projectsData.find((p) => p.id === projectId);
    if (!project) return;

    activeProject = { project, originCard: card };

    const overlay = document.getElementById('project-detail');
    const contentEl = document.getElementById('project-detail-content');
    const originImg = card.querySelector('.project-card__placeholder-img');
    const startRect = originImg.getBoundingClientRect();

    contentEl.innerHTML = buildDetailMarkup(project);
    bindSnippetControls(contentEl, project);
    if (App.initMagnetic) App.initMagnetic(contentEl);
    // Gallery images benefit from the fade-in; the hero image itself is
    // fine either way since the FLIP morph timeline below manages its
    // opacity directly via inline styles, which always wins over this
    // class-based rule regardless of load timing.
    if (App.initImageFade) App.initImageFade(contentEl);

    // The overlay is its own fixed, independently-scrolling box (see
    // .project-detail { overflow-y: auto } in project-detail.css) — reset
    // *its* scroll position, and deliberately leave the underlying page's
    // scroll untouched so closing returns the visitor to the exact card
    // they clicked rather than jumping them back to the top of the site.
    overlay.scrollTop = 0;

    if (App.stopScroll) App.stopScroll();
    document.body.classList.add('no-scroll');
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');

    const reducedMotion = App.utils.prefersReducedMotion();

    if (reducedMotion || typeof gsap === 'undefined') {
      overlay.style.transform = 'translateY(0)';
      return;
    }

    // Any clone left over from a previous cycle should already be gone by
    // now, but clear it defensively before claiming the shared variable.
    cleanupMorphClone();

    // Build a clone of the origin image, pinned over its exact current
    // screen position, so we can morph *that* rather than the real DOM
    // node (which is about to be scrolled away under a fixed overlay).
    morphClone = originImg.cloneNode(true);
    Object.assign(morphClone.style, {
      position: 'fixed',
      top: `${startRect.top}px`,
      left: `${startRect.left}px`,
      width: `${startRect.width}px`,
      height: `${startRect.height}px`,
      margin: '0',
      zIndex: '900',
      borderRadius: getComputedStyle(card.querySelector('.project-card__media')).borderRadius,
      objectFit: project.image ? 'contain' : 'cover',
    });
    document.body.appendChild(morphClone);

    gsap.set(overlay, { yPercent: 0 });
    gsap.set('#project-detail-hero-img', { opacity: 0 });

    const heroTarget = document.querySelector('.project-detail__hero');
    const endRect = heroTarget.getBoundingClientRect();

    activeTimeline = gsap.timeline({
      onComplete: () => {
        cleanupMorphClone();
        gsap.set('#project-detail-hero-img', { opacity: 1 });
        activeTimeline = null;
      },
    });

    activeTimeline
      .to(overlay, { autoAlpha: 1, duration: 0.01 })
      .fromTo(
        overlay,
        { y: '4%' },
        { y: '0%', duration: 0.6, ease: 'power3.out' },
        0
      )
      .to(
        morphClone,
        {
          top: endRect.top,
          left: endRect.left,
          width: endRect.width,
          height: endRect.height,
          borderRadius: '0px',
          duration: 0.65,
          ease: 'power3.inOut',
        },
        0
      );
  }

  function closeProject() {
    if (!activeProject) return;
    const { originCard, project } = activeProject;
    const overlay = document.getElementById('project-detail');
    overlay.querySelectorAll('video').forEach((v) => v.pause());
    const heroImg = document.getElementById('project-detail-hero-img');
    const reducedMotion = App.utils.prefersReducedMotion();

    // The close button (and Escape) is reachable at any point, including
    // while the OPEN animation is still mid-flight — a fast, perfectly
    // reasonable click right after opening. If that in-progress timeline
    // (and its clone) isn't torn down cleanly first, it and the close
    // animation about to start end up fighting over the shared
    // `morphClone` variable: see the comment above `activeTimeline`'s
    // declaration for exactly how that leaves the overlay stuck open
    // forever. Killing it and snapping the overlay to its resting
    // "fully open" position first guarantees close always starts clean.
    if (activeTimeline) {
      activeTimeline.kill();
      activeTimeline = null;
      if (typeof gsap !== 'undefined') gsap.set(overlay, { autoAlpha: 1, y: '0%' });
    }
    cleanupMorphClone();

    const finish = () => {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
      if (App.startScroll) App.startScroll();

      // Undo whatever inline transform/opacity/visibility the open/close
      // tweens left behind. This matters because GSAP writes those as
      // *inline* styles, which beat the stylesheet's `.project-detail {
      // visibility: hidden }` rule no matter what — so without clearing
      // them, removing the `is-open` class above doesn't actually hide
      // the overlay. It stays fully rendered and keeps intercepting every
      // click on the page underneath, which is exactly what "closing"
      // the case study looked/felt like it did nothing.
      if (typeof gsap !== 'undefined') {
        gsap.set(overlay, { clearProps: 'all' });
      } else {
        overlay.style.transform = '';
        overlay.style.opacity = '';
        overlay.style.visibility = '';
      }

      activeProject = null;
    };

    if (reducedMotion || typeof gsap === 'undefined' || !heroImg) {
      finish();
      return;
    }

    const startRect = heroImg.getBoundingClientRect();
    const originImg = originCard.querySelector('.project-card__placeholder-img');
    const endRect = originImg.getBoundingClientRect();

    morphClone = heroImg.cloneNode(true);
    Object.assign(morphClone.style, {
      position: 'fixed',
      top: `${startRect.top}px`,
      left: `${startRect.left}px`,
      width: `${startRect.width}px`,
      height: `${startRect.height}px`,
      margin: '0',
      zIndex: '900',
      objectFit: project.image ? 'contain' : 'cover',
    });
    document.body.appendChild(morphClone);
    gsap.set(heroImg, { opacity: 0 });

    activeTimeline = gsap.timeline({
      onComplete: () => {
        cleanupMorphClone();
        finish();
        activeTimeline = null;
      },
    });

    activeTimeline
      .to(overlay, { y: '4%', duration: 0.55, ease: 'power3.inOut' }, 0)
      .to(
        morphClone,
        {
          top: endRect.top,
          left: endRect.left,
          width: endRect.width,
          height: endRect.height,
          borderRadius: getComputedStyle(originCard.querySelector('.project-card__media')).borderRadius,
          duration: 0.55,
          ease: 'power3.inOut',
        },
        0
      );
  }

  function bindOverlayClose() {
    const closeBtn = document.getElementById('project-detail-close');
    if (closeBtn) closeBtn.addEventListener('click', closeProject);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeProject) closeProject();
    });
  }

  // Lets other modules (the ⌘K command palette) open a case study. The card
  // is brought on screen first so the open morph starts from where it is.
  App.openProjectById = (id) => {
    const card = document.querySelector(`.project-card[data-project-id="${id}"]`);
    if (!card || activeProject) return;
    if (App.lenis) App.lenis.scrollTo(card, { immediate: true, offset: -120 });
    else card.scrollIntoView({ block: 'center' });
    requestAnimationFrame(() => openProject(card));
  };

  App.initProjects = () => {
    renderCards();
    addCardInteractions();
    addCardVideos();
    addScrollEffects();
    bindOverlayClose();
  };
})();
