/* ==========================================================================
   Availability card (Contact section): a live PKT clock, an online/offline
   status, my working window converted into the visitor's own time zone
   and a few key hiring regions, and a "Book a call" button that opens
   Calendly in a popup.

   Working window: 12:00–21:00 PKT. Pakistan has no daylight saving, so
   that is always 07:00–16:00 UTC; conversions use Intl, which handles the
   other zones' DST automatically.
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  const CALENDLY_URL = 'https://calendly.com/muhammadhammas670/project-meeting';
  const HOME_TZ = 'Asia/Karachi';
  const WORK_START_UTC = 7; // 12:00 PKT
  const WORK_END_UTC = 16; // 21:00 PKT

  // Regions most of the target companies hire from. `flex` marks zones
  // where the overlap is small and the "flexible for US hours" note applies.
  const ZONES = [
    { label: 'London', tz: 'Europe/London' },
    { label: 'Berlin', tz: 'Europe/Berlin' },
    { label: 'Dubai', tz: 'Asia/Dubai' },
    { label: 'New York', tz: 'America/New_York', flex: true },
  ];

  function timeIn(tz, date) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  }

  // Today's working window as two Date objects (07:00 and 16:00 UTC).
  function workWindow() {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), WORK_START_UTC));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), WORK_END_UTC));
    return { start, end };
  }

  function windowIn(tz) {
    const { start, end } = workWindow();
    return `${timeIn(tz, start)}–${timeIn(tz, end)}`;
  }

  function isWorkingNow() {
    const now = new Date();
    const pkDay = new Intl.DateTimeFormat('en-US', { timeZone: HOME_TZ, weekday: 'short' }).format(now);
    const weekend = pkDay === 'Sat' || pkDay === 'Sun';
    const h = now.getUTCHours() + now.getUTCMinutes() / 60;
    return !weekend && h >= WORK_START_UTC && h < WORK_END_UTC;
  }

  function prettyZone(tz) {
    const city = tz.split('/').pop().replace(/_/g, ' ');
    try {
      const name = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' })
        .formatToParts(new Date())
        .find((p) => p.type === 'timeZoneName');
      return name ? `${city} · ${name.value}` : city;
    } catch (e) {
      return city;
    }
  }

  function tick() {
    const clock = document.getElementById('availability-clock');
    const presence = document.getElementById('availability-presence');
    if (clock) clock.textContent = timeIn(HOME_TZ, new Date());
    if (presence) {
      const online = isWorkingNow();
      presence.textContent = online ? 'Online now' : 'Offline · replies within 24h';
      presence.classList.toggle('is-online', online);
    }
  }

  function renderZones() {
    const list = document.getElementById('availability-zones');
    if (list) {
      list.innerHTML = ZONES.map(
        (z) =>
          `<li><span class="availability__zone-city">${z.label}</span><span class="availability__zone-time">${windowIn(z.tz)}${z.flex ? '<sup title="Flexible: can shift to cover US hours">*</sup>' : ''}</span></li>`
      ).join('');
    }

    // The visitor's own zone, unless it's Pakistan or already listed.
    let visitorTz = '';
    try {
      visitorTz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
      /* very old browser: skip */
    }
    const yours = document.getElementById('availability-yours');
    if (yours && visitorTz && visitorTz !== HOME_TZ && !ZONES.some((z) => z.tz === visitorTz)) {
      document.getElementById('availability-yours-window').textContent = windowIn(visitorTz);
      document.getElementById('availability-yours-zone').textContent = prettyZone(visitorTz);
      yours.hidden = false;
    }
  }

  // ---- Calendly popup: the widget script only loads on the first click ----

  let calendlyLoading = null;

  function loadCalendly() {
    if (window.Calendly) return Promise.resolve();
    if (calendlyLoading) return calendlyLoading;
    calendlyLoading = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://assets.calendly.com/assets/external/widget.css';
      document.head.appendChild(css);

      const script = document.createElement('script');
      script.src = 'https://assets.calendly.com/assets/external/widget.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        calendlyLoading = null;
        reject(new Error('Calendly failed to load'));
      };
      document.head.appendChild(script);
    });
    return calendlyLoading;
  }

  // A case study open underneath keeps page scrolling locked on its own.
  function resumeScroll() {
    if (App.startScroll && !document.body.classList.contains('no-scroll')) App.startScroll();
  }

  function openBooking(e) {
    // Modified clicks (new tab, etc.) keep the normal link behaviour.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    const url = `${CALENDLY_URL}?hide_gdpr_banner=1&primary_color=7b3fe4`;
    // Lenis would otherwise keep scrolling the page behind the popup.
    if (App.stopScroll) App.stopScroll();
    loadCalendly()
      .then(() => {
        window.Calendly.initPopupWidget({ url });
        // Calendly removes its overlay on close; resume page scrolling then.
        const watcher = new MutationObserver(() => {
          if (!document.querySelector('.calendly-overlay')) {
            watcher.disconnect();
            resumeScroll();
          }
        });
        watcher.observe(document.body, { childList: true, subtree: true });
      })
      .catch(() => {
        // Script blocked (ad blocker, offline): fall back to a new tab.
        resumeScroll();
        window.open(CALENDLY_URL, '_blank', 'noopener');
      });
  }

  function init() {
    const card = document.getElementById('availability');
    if (card) {
      tick();
      renderZones();
      // Align ticks to the minute boundary so the clock never lags.
      setTimeout(() => {
        tick();
        setInterval(tick, 60 * 1000);
      }, (60 - new Date().getSeconds()) * 1000);
    }

    // Delegated, so links rendered later (e.g. inside a case study) work too.
    document.addEventListener('click', (event) => {
      const link = event.target.closest('#book-call, [data-book-call]');
      if (link) openBooking(event);
    });
  }

  App.initAvailability = init;
})();
