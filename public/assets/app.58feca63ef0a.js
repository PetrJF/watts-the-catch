(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  const closeMenu = () => {
    if (!menu || !nav) return;
    nav.dataset.open = 'false';
    menu.setAttribute('aria-expanded', 'false');
    menu.textContent = 'Menu';
  };
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
    nav.dataset.open = String(open);
  });
  nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
      closeMenu(); menu.focus();
    }
  });
  const search = document.querySelector('#article-search');
  const cards = [...document.querySelectorAll('[data-story]')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-state');
  let category = 'All';
  const applyFilters = () => {
    const query = (search?.value || '').trim().toLocaleLowerCase('en-GB');
    // Short acronyms should not match fragments of words such as "review".
    const shortToken = query.match(/^[^\p{L}\p{N}]*([a-z]{2})[^\p{L}\p{N}]*$/u)?.[1];
    const shortTokenPattern = shortToken
      ? new RegExp('(^|[^\\p{L}\\p{N}])' + shortToken + '(?=$|[^\\p{L}\\p{N}])', 'u')
      : null;
    let visible = 0;
    cards.forEach(card => {
      const searchableText = card.dataset.search.toLocaleLowerCase('en-GB');
      const matchesQuery = !query || (shortTokenPattern ? shortTokenPattern.test(searchableText) : searchableText.includes(query));
      const match = (category === 'All' || card.dataset.category === category) &&
        matchesQuery;
      card.hidden = !match;
      visible += Number(match);
    });
    if (count) count.textContent = `${visible} ${visible === 1 ? 'story' : 'stories'}${category === 'All' ? '' : ` in ${category}`}${query ? ' matching your search' : ''}`;
    if (empty) empty.hidden = visible > 0;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    if (search) {
      const url = new URL(location.href);
      query ? url.searchParams.set('q', search.value.trim()) : url.searchParams.delete('q');
      category !== 'All' ? url.searchParams.set('topic', category) : url.searchParams.delete('topic');
      history.replaceState(null, '', url);
    }
  };
  if (search) {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    const initial = params.get('topic');
    if (filters.some(button => button.dataset.filter === initial)) category = initial;
    document.querySelector('#search-controls').hidden = false;
    search.addEventListener('input', applyFilters);
    filters.forEach(button => button.addEventListener('click', () => {
      category = button.dataset.filter; applyFilters();
    }));
    document.querySelector('#clear-search')?.addEventListener('click', () => {
      search.value = ''; category = 'All'; applyFilters(); search.focus();
    });
    applyFilters();
  }
  const londonToday = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  document.querySelectorAll('[data-review-by]').forEach(notice => {
    if (londonToday >= notice.dataset.reviewBy) notice.hidden = false;
  });
  document.querySelectorAll('[data-event-date]').forEach(item => {
    const date = item.dataset.eventDate;
    const label = item.querySelector('[data-date-state]');
    if (label) label.textContent = date < londonToday ? 'Date passed — check the latest position' : date === londonToday ? 'Scheduled for today' : 'Upcoming';
  });
  const share = document.querySelector('#share-article');
  const feedback = document.querySelector('#share-status');
  if (share && (navigator.share || navigator.clipboard?.writeText)) {
    share.hidden = false;
    share.addEventListener('click', async () => {
      const canonical = document.querySelector('link[rel="canonical"]')?.href || location.href;
      try {
        if (navigator.share) await navigator.share({title: document.title, url: canonical});
        else { await navigator.clipboard.writeText(canonical); feedback.textContent = 'Article link copied.'; }
      } catch (error) {
        if (error.name !== 'AbortError') feedback.textContent = 'Unable to share automatically. Copy the address from your browser.';
      }
    });
  }
})();
