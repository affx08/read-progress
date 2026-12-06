<p align="center"><img src="docs/banner.svg" alt="Read Progress" width="100%"></p>

A small Chrome extension that shows how far through a ChatGPT, Claude or Gemini chat you are. A thin bar along the top of the chat goes from red to green as you scroll, and when you finish the whole thing you get confetti and a chime.

<p align="center"><img src="docs/demo.gif" alt="Scrolling a chat to the end, the celebration playing, then scrolling back up as the bar drops" width="820"></p>

## How it works

The bar follows your scroll position live, so scrolling back up lowers it again. A small percentage pill appears on the right edge of the chat while you scroll and fades out when you stop. Both stay inside the chat area, away from the sidebar and the message box.

<p align="center"><img src="docs/reading.png" alt="A chat at 55% with the yellow bar on top and the pill on the right" width="820"></p>

<p align="center"><img src="docs/stages.png" alt="The bar at 10%, 30%, 50%, 75% and 100%" width="760"></p>

The celebration only plays after you've actually scrolled past every part of a chat, so jumping straight to the bottom doesn't count. It plays once per chat.

<p align="center"><img src="docs/celebration.png" alt="Full-screen celebration with a check mark, 100% and confetti" width="820"></p>

## Install

1. Download or clone this repo.
2. Open `chrome://extensions` (or `helium://extensions`, `brave://extensions` and so on).
3. Turn on Developer mode, click Load unpacked, and pick this folder.

Works on chatgpt.com, claude.ai and gemini.google.com in any Chromium browser. It can't run inside other extensions' side panels or the browser's built-in Gemini button, because browsers don't let one extension draw on those.
