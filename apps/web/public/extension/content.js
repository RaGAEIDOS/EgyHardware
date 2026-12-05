const COLLECT_TYPES = ['COLLECT_LISTINGS'];

function getListings() {
  const anchors = Array.from(document.querySelectorAll('a[href*="/marketplace/item/"]'));
  const seen = new Set();
  const listings = [];
  for (const anchor of anchors) {
    const href = anchor.href;
    if (seen.has(href)) continue;
    seen.add(href);
    const container = anchor.closest('[data-ft]');
    const rawTitle = (container?.textContent ?? anchor.textContent ?? '').trim();
    listings.push({ url: href, title: rawTitle.slice(0, 200) });
  }
  return listings;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'COLLECT_LISTINGS') {
    sendResponse({ listings: getListings() });
  }
  return false;
});
