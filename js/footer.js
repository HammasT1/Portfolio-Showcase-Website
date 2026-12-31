/* ==========================================================================
   Footer — infinite marquee strip (GSAP, seamless loop via a duplicated
   track translated by -50%), the scramble-text hover on footer links, and
   the auto-updating copyright year.
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  function initMarquee() {
    const track = document.getElementById('footer-marquee-track');
    if (!track) return;

    if (App.utils.prefersReducedMotion() || typeof gsap === 'undefined') {
      // Static content reads oddly with the duplicated half still visible
      // (it exists purely so the animated loop has no seam) — trim it.
      const children = Array.from(track.children);
      children.slice(children.length / 2).forEach((el) => el.remove());
      return;
    }

    gsap.to(track, {
      xPercent: -50,
      duration: 22,
      ease: 'none',
      repeat: -1,
    });
  }

  // Keeps the copyright year current. The HTML holds the year of the last
  // edit as a no-JS fallback; this replaces it with the visitor's current year.
  function setYear() {
    const el = document.getElementById('footer-year');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  App.initFooter = () => {
    setYear();
    initMarquee();
    if (App.bindScrambleHover) App.bindScrambleHover('.footer-links a');
  };
})();
