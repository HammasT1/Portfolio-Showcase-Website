/* ==========================================================================
   Custom cursor — three layers with progressively more lag for real
   depth: a dot that tracks the pointer 1:1, a ring that trails behind it
   with lerp-based easing, and a soft blurred glow trailing furthest
   behind of all. Swaps state classes when hovering interactive elements.
   Skipped entirely on touch/coarse-pointer devices.
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  function init() {
    if (App.utils.isTouchDevice()) return;

    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    const glow = document.getElementById('cursor-glow');
    if (!dot || !ring) return;

    document.documentElement.classList.add('has-custom-cursor');

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let glowX = mouseX;
    let glowY = mouseY;
    // Very snappy follow (originally 0.16 / 0.07), tuned per 60Hz frame and
    // scaled by real frame time below so high-refresh screens feel the same.
    const ringEase = 0.55;
    const glowEase = 0.28;
    let last = performance.now();
    let running = false;
    let dotDirty = true;

    const place = (el, x, y) => {
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };

    function tick(now) {
      const dt = Math.min((now - last) / 16.667, 4);
      last = now;

      // Dot tracks 1:1, written once per frame rather than per mouse event.
      if (dotDirty) {
        place(dot, mouseX, mouseY);
        dotDirty = false;
      }

      const kr = 1 - Math.pow(1 - ringEase, dt);
      ringX += (mouseX - ringX) * kr;
      ringY += (mouseY - ringY) * kr;
      place(ring, ringX, ringY);

      if (glow) {
        const kg = 1 - Math.pow(1 - glowEase, dt);
        glowX += (mouseX - glowX) * kg;
        glowY += (mouseY - glowY) * kg;
        place(glow, glowX, glowY);
      }

      // Stop the loop once everything has settled; mousemove restarts it.
      const settled =
        Math.abs(mouseX - ringX) < 0.1 &&
        Math.abs(mouseY - ringY) < 0.1 &&
        (!glow || (Math.abs(mouseX - glowX) < 0.1 && Math.abs(mouseY - glowY) < 0.1));
      if (settled) {
        running = false;
        return;
      }
      requestAnimationFrame(tick);
    }

    window.addEventListener(
      'mousemove',
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dotDirty = true;
        if (!running) {
          running = true;
          last = performance.now();
          requestAnimationFrame(tick);
        }
      },
      { passive: true }
    );

    // Generic interactive elements — delegated, so elements rendered later
    // (project cards, case-study content) get the hover state too.
    const HOVER_SELECTOR = 'a, button, [data-cursor-hover]';
    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest && e.target.closest(HOVER_SELECTOR);
      if (!target || target.contains(e.relatedTarget)) return;
      ring.classList.add('is-hover');
      if (glow) glow.classList.add('is-hover');
    });
    document.addEventListener('mouseout', (e) => {
      const target = e.target.closest && e.target.closest(HOVER_SELECTOR);
      if (!target || target.contains(e.relatedTarget)) return;
      ring.classList.remove('is-hover');
      if (glow) glow.classList.remove('is-hover');
    });

    // "View" state for project cards — handled separately so it can
    // override the generic hover state with a bigger, filled ring.
    document.addEventListener('cursor:view-enter', () => ring.classList.add('is-view'));
    document.addEventListener('cursor:view-leave', () => ring.classList.remove('is-view'));

    document.addEventListener('cursor:magnetic-enter', () => ring.classList.add('is-magnetic'));
    document.addEventListener('cursor:magnetic-leave', () => ring.classList.remove('is-magnetic'));

    // Hide cursor visuals when it leaves the viewport
    document.addEventListener('mouseleave', () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      if (glow) glow.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      dot.style.opacity = '1';
      ring.style.opacity = '1';
      if (glow) glow.style.opacity = '';
    });
  }

  App.initCursor = init;
})();
