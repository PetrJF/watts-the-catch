export function renderShareBar({title, url, esc}) {
  const providers = [
    ['whatsapp', 'WhatsApp', 'https://wa.me/', {text: `${title}\n${url}`}],
    ['facebook', 'Facebook', 'https://www.facebook.com/sharer/sharer.php', {u: url}],
    ['x', 'X', 'https://twitter.com/intent/tweet', {url, text: title}],
    ['linkedin', 'LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/', {url}]
  ];
  const links = providers.map(([id, label, base, params]) => {
    const target = new URL(base);
    target.search = new URLSearchParams(params).toString();
    return `<a class="share-control" data-share-provider="${id}" href="${esc(target.href)}" target="_blank" rel="noopener noreferrer" aria-label="Share on ${label} (opens in a new tab)">${label}</a>`;
  }).join('');
  return `<section class="share-bar" aria-label="Share this page" data-share-title="${esc(title)}" data-share-url="${esc(url)}"><div class="share-intro"><h3>Worth passing on?</h3><p>Share this page</p></div><div class="share-controls">${links}<button class="share-control" type="button" data-share-copy hidden>Copy link</button><button class="share-control" type="button" data-share-native hidden>More sharing options</button></div><p class="share-note">Shares the page link only, without your answers or figures.</p><p class="share-status" data-share-status role="status" aria-live="polite" aria-atomic="true"></p><div class="share-fallback" data-share-fallback hidden><label for="share-link">Page link — select and copy</label><input id="share-link" data-share-manual type="text" value="${esc(url)}" readonly spellcheck="false"></div></section>`;
}
