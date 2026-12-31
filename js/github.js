/* ==========================================================================
   Live GitHub activity — contribution calendar, profile stats, featured
   repos and a "recently active" feed, all fetched in the visitor's browser.

   Sources (both public, no token, CORS-enabled):
   - github-contributions-api.jogruber.de: the contribution calendar.
     GitHub's own calendar is GraphQL-only and needs an auth token, which
     a static site can't hold safely.
   - api.github.com (REST): profile + repo list. Unauthenticated, so it is
     limited to 60 requests/hour per visitor IP; responses are cached in
     localStorage for an hour, so a visitor makes at most 2 calls/hour.

   Nothing is fetched until the section is close to the viewport. If a
   request fails, a stale cache is used when available; otherwise that
   part degrades to a link to the GitHub profile instead of breaking.
   ========================================================================== */

window.App = window.App || {};

(function () {
  'use strict';

  const USER = 'HammasT1';
  const CACHE_KEY = 'gh-activity-v1';
  const CACHE_TTL = 60 * 60 * 1000; // 1 hour

  // Hand-picked to show range beyond the case studies in the Work section.
  // Order here is the display order; any repo that has been renamed,
  // deleted or made private is skipped automatically.
  const FEATURED = [
    'Semesta',
    'Askwise',
    'Kickoff-XI-flutter',
    'holo_card',
    'auraf',
    'flutter_pokemon_card_swipe',
  ];

  // Repos that would be noise in "Recently active".
  const HIDE_FROM_RECENT = ['HammasT1', 'Portfolio-Showcase-Website'];

  const LANG_COLORS = {
    Dart: '#00B4AB',
    JavaScript: '#f1e05a',
    TypeScript: '#3178c6',
    HTML: '#e34c26',
    'C#': '#178600',
    'C++': '#f34b7d',
    Python: '#3572A5',
    Kotlin: '#A97BFF',
    Swift: '#F05138',
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ---------- helpers ----------

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Some repo descriptions use "mathematical bold" Unicode letters
  // (𝐏𝐨𝐮𝐫); NFKC folds them back to plain text so they render in the
  // site's own font.
  function cleanText(str) {
    return escapeHtml((str || '').normalize('NFKC'));
  }

  function timeAgo(iso) {
    const seconds = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    const units = [
      ['year', 31536000],
      ['month', 2592000],
      ['week', 604800],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60],
    ];
    for (const [name, size] of units) {
      const n = Math.floor(seconds / size);
      if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
    }
    return 'just now';
  }

  function formatDate(dateStr) {
    const d = new Date(`${dateStr}T00:00:00`);
    return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }

  async function getJson(url) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.json();
  }

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), data }));
    } catch (e) {
      /* storage full or disabled: fine, we just refetch next time */
    }
  }

  // ---------- data ----------

  async function loadData() {
    const cached = readCache();
    if (cached && Date.now() - cached.time < CACHE_TTL) return cached.data;

    const [calendar, profile, repos] = await Promise.allSettled([
      getJson(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`),
      getJson(`https://api.github.com/users/${USER}`),
      getJson(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`),
    ]);

    const stale = (cached && cached.data) || {};
    const data = {
      calendar: calendar.status === 'fulfilled' ? calendar.value : stale.calendar || null,
      profile: profile.status === 'fulfilled' ? profile.value : stale.profile || null,
      repos: repos.status === 'fulfilled' ? repos.value : stale.repos || null,
    };

    // Only cache a fully fresh result, so a partial failure is retried.
    if ([calendar, profile, repos].every((r) => r.status === 'fulfilled')) writeCache(data);
    return data;
  }

  function calendarStats(days) {
    let longest = 0;
    let run = 0;
    let active = 0;
    days.forEach((d) => {
      if (d.count > 0) {
        active += 1;
        run += 1;
        longest = Math.max(longest, run);
      } else {
        run = 0;
      }
    });
    return { longest, active };
  }

  // ---------- rendering ----------

  function setStat(name, value) {
    const el = document.querySelector(`[data-gh-stat="${name}"]`);
    if (!el) return;
    el.textContent = value;
    el.classList.add('is-loaded');
  }

  function renderCalendar(calendar) {
    const root = document.getElementById('github-calendar');
    const note = document.getElementById('github-calendar-note');
    if (!root) return;

    if (!calendar || !Array.isArray(calendar.contributions)) {
      root.classList.remove('is-loading');
      root.classList.add('is-error');
      root.innerHTML = '';
      if (note) {
        note.innerHTML = `Couldn't load activity right now. <a href="https://github.com/${USER}" target="_blank" rel="noopener">See it on GitHub →</a>`;
      }
      return;
    }

    // The API may include a few days from the future; drop them.
    const today = new Date().toISOString().slice(0, 10);
    const days = calendar.contributions.filter((d) => d.date <= today);

    // Pad the start so column 1 begins on a Sunday, like GitHub's grid.
    const firstDow = new Date(`${days[0].date}T00:00:00`).getDay();
    const cells = Array(firstDow).fill(null).concat(days);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

    // Month labels sit above the first week that starts in a new month.
    let lastMonth = -1;
    const monthLabels = weeks
      .map((week, i) => {
        const first = week.find(Boolean);
        if (!first) return '';
        const m = new Date(`${first.date}T00:00:00`).getMonth();
        if (m === lastMonth) return '';
        lastMonth = m;
        return { col: i, label: MONTHS[m] };
      })
      .filter(Boolean)
      // A partial first month (e.g. a few days of last December) would
      // collide with the next label, so drop labels under 3 weeks apart.
      .filter((m, i, all) => !all[i + 1] || all[i + 1].col - m.col >= 3)
      .map((m) => `<span style="grid-column:${m.col + 1}">${m.label}</span>`)
      .join('');

    const columns = weeks
      .map(
        (week, i) =>
          `<div class="gh-week" style="--w:${i * 12}">${week
            .map((d) =>
              d
                ? `<i data-level="${d.level}" title="${d.count} contribution${d.count === 1 ? '' : 's'} on ${formatDate(d.date)}"></i>`
                : '<i class="is-empty"></i>'
            )
            .join('')}</div>`
      )
      .join('');

    root.style.setProperty('--weeks', weeks.length);
    root.innerHTML = `
      <div class="gh-months" aria-hidden="true">${monthLabels}</div>
      <div class="gh-days" aria-hidden="true"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div>
      <div class="gh-weeks">${columns}</div>`;
    root.classList.remove('is-loading');

    // On narrow screens the grid scrolls sideways; start at the most
    // recent weeks, which matter most.
    const scroller = document.getElementById('github-calendar-scroll');
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;

    const total = calendar.total && (calendar.total.lastYear ?? Object.values(calendar.total)[0]);
    const { longest, active } = calendarStats(days);
    setStat('contributions', Number(total || 0).toLocaleString());
    setStat('streak', longest);
    setStat('active', active);
    if (note) note.textContent = `${Number(total || 0).toLocaleString()} contributions in the last year · live from GitHub`;

    // Cells "fill in" left to right once, when the calendar first appears.
    if (!App.utils.prefersReducedMotion()) root.classList.add('is-animating');
  }

  function repoCard(repo) {
    const lang = repo.language
      ? `<span class="gh-repo__lang"><i style="background:${LANG_COLORS[repo.language] || 'var(--color-accent)'}"></i>${escapeHtml(repo.language)}</span>`
      : '';
    // Star/fork counts only show once they're non-zero.
    const stars = repo.stargazers_count
      ? `<span title="Stars">★ ${repo.stargazers_count}</span>`
      : '';
    const forks = repo.forks_count ? `<span title="Forks">⑂ ${repo.forks_count}</span>` : '';
    const topics = (repo.topics || [])
      .slice(0, 3)
      .map((t) => `<span class="gh-repo__topic">${escapeHtml(t)}</span>`)
      .join('');

    return `
      <a class="gh-repo" href="${repo.html_url}" target="_blank" rel="noopener" data-cursor-hover>
        <div class="gh-repo__top">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/></svg>
          <span class="gh-repo__name">${escapeHtml(repo.name)}</span>
          <svg class="gh-repo__arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M17 7H9M17 7V15"/></svg>
        </div>
        <p class="gh-repo__desc">${cleanText(repo.description) || 'No description yet.'}</p>
        ${topics ? `<div class="gh-repo__topics">${topics}</div>` : ''}
        <div class="gh-repo__meta">${lang}${stars}${forks}<span>Updated ${timeAgo(repo.pushed_at)}</span></div>
      </a>`;
  }

  function renderRepos(repos) {
    const featuredEl = document.getElementById('github-repos');
    const recentEl = document.getElementById('github-recent');
    const fallback = `<p class="github__fallback">Couldn't reach GitHub right now. <a href="https://github.com/${USER}?tab=repositories" target="_blank" rel="noopener">Browse the repositories →</a></p>`;

    if (!Array.isArray(repos)) {
      if (featuredEl) featuredEl.innerHTML = fallback;
      if (recentEl) recentEl.innerHTML = '';
      return;
    }

    const byName = new Map(repos.map((r) => [r.name, r]));
    if (featuredEl) {
      const featured = FEATURED.map((n) => byName.get(n)).filter(Boolean);
      featuredEl.innerHTML = featured.length ? featured.map(repoCard).join('') : fallback;
    }

    if (recentEl) {
      const recent = repos
        .filter((r) => !r.fork && !HIDE_FROM_RECENT.includes(r.name))
        .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
        .slice(0, 6);
      recentEl.innerHTML = recent
        .map(
          (r) => `
        <li>
          <a href="${r.html_url}" target="_blank" rel="noopener" data-cursor-hover>
            <span class="gh-recent__dot" aria-hidden="true"></span>
            <span class="gh-recent__name">${escapeHtml(r.name)}</span>
            <span class="gh-recent__time">${timeAgo(r.pushed_at)}</span>
          </a>
        </li>`
        )
        .join('');
    }
  }

  async function load() {
    const data = await loadData();
    renderCalendar(data.calendar);
    if (data.profile) setStat('repos', data.profile.public_repos);
    else setStat('repos', '—');
    renderRepos(data.repos);
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }

  function init() {
    const section = document.getElementById('github');
    if (!section) return;

    const start = () => load().catch(() => renderCalendar(null));

    if (!('IntersectionObserver' in window)) {
      start();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          start();
        }
      },
      { rootMargin: '800px 0px' }
    );
    observer.observe(section);
  }

  App.initGitHub = init;
})();
