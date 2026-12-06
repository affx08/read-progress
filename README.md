<p align="center"><img src="docs/banner.svg" alt="Read Progress" width="100%"></p>

A small Chrome extension that shows how much of a ChatGPT, Claude or Gemini chat you've read. A thin bar at the top of the page goes from red to green as you scroll, and when you reach 100% you get confetti and a chime.

<p align="center"><img src="docs/demo.gif" alt="Scrolling through a chat until the bar turns green and the celebration plays" width="820"></p>

## How it works

It counts the parts of the chat that have actually been on your screen, so opening a long chat at the bottom starts you at a low number. Progress is saved per chat, and the celebration only plays the first time you finish one.

<p align="center"><img src="docs/stages.png" alt="The bar at 10%, 30%, 50%, 75% and 100%" width="760"></p>

<p align="center"><img src="docs/celebration.png" alt="Full-screen celebration with a check mark, 100% and confetti" width="820"></p>

## Install

1. Download or clone this repo.
2. Open `chrome://extensions` (or `helium://extensions`, `brave://extensions` and so on).
3. Turn on Developer mode, click Load unpacked, and pick this folder.

Works on chatgpt.com, claude.ai and gemini.google.com in any Chromium browser. It can't run inside other extensions' side panels or the browser's built-in Gemini button, because browsers don't let one extension draw on those.
