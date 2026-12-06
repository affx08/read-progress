// Content scripts can't play audio without a click on the page; an offscreen document can.
chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg !== 'chime' || await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Completion chime' });
  setTimeout(() => chrome.offscreen.closeDocument().catch(() => {}), 3500);
});
