/* ==========================================================================
   Sitewide ambient glow — moves the fixed .page-glow layer (ambient.css)
   toward the cursor with a GPU-only transform, so a soft light drifts
   after the pointer everywhere on the page without repainting it. Deliberately slower/laggier than the custom cursor's own trailing
   glow (see cursor.css) — this is meant to read as atmosphere sitting
   behind the page, not another pointer-tracking accessory. Skipped on
   touch devices, small viewports, and under reduced motion, in which case
   the glow just sits at its CSS fallback position (fixed, centered).
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  function init() {
    if (App.utils.isTouchDevice() || App.utils.prefersReducedMotion() || App.utils.isMobileViewport()) {
      return;
    }

    const glow = document.getElementById('page-glow');
    if (!glow) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight * 0.35;
    let x = mouseX;
    let y = mouseY;
    let last = performance.now();
    let running = false;

    function tick(now) {
      // Frame-rate independent easing: same feel at 60Hz and 144Hz.
      const dt = Math.min((now - last) / 16.667, 4);
      last = now;
      const k = 1 - Math.pow(1 - 0.06, dt);
      x += (mouseX - x) * k;
      y += (mouseY - y) * k;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      // Sleep once the glow has caught up — no idle per-frame work.
      if (Math.abs(mouseX - x) < 0.5 && Math.abs(mouseY - y) < 0.5) {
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
        if (!running) {
          running = true;
          last = performance.now();
          requestAnimationFrame(tick);
        }
      },
      { passive: true }
    );
  }

  App.initAmbientGlow = init;
})();
