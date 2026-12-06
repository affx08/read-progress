// Content scripts can't play audio without a click on the page.
// Chrome: play it from an offscreen document. Firefox: the background page can play it itself.
chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg !== 'chime') return;
  if (!chrome.offscreen) return playChime();
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Completion chime' });
  setTimeout(() => chrome.offscreen.closeDocument().catch(() => {}), 3500);
});
