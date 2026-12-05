const API_KEY_STORAGE_KEY = 'egyhardware_api_key';

async function getApiKey() {
  const stored = await chrome.storage.local.get(API_KEY_STORAGE_KEY);
  return stored?.[API_KEY_STORAGE_KEY] ?? 'change-me';
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'COLLECT_LISTINGS') {
    return false;
  }
  (async () => {
    try {
      const response = await fetch('https://YOUR_EGYHARDWARE_APP/api/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': await getApiKey(),
        },
        body: JSON.stringify({ listings: message.listings ?? [] }),
      });
      sendResponse({ ok: response.ok });
    } catch (error) {
      sendResponse({ ok: false, error: String(error) });
    }
  })();
  return true;
});
