<p align="center"><img src="docs/banner.svg" alt="Read Progress" width="100%"></p>

A small browser extension for Chrome, Firefox and other Chromium browsers that shows how far through a ChatGPT, Claude or Gemini chat you are. A thin bar along the top of the chat goes from red to green as you scroll, and when you finish the whole thing you get confetti and a chime.

<p align="center"><img src="docs/demo.gif" alt="Scrolling a chat to the end, the celebration playing, then scrolling back up as the bar drops" width="820"></p>

## How it works

The bar follows your scroll position live: 0% at the top of the chat, 100% at the bottom, and scrolling back up lowers it again. A small percentage pill stays on the right edge of the chat the whole time. Both stay inside the chat area, away from the sidebar and the message box.

<p align="center"><img src="docs/reading.png" alt="A chat at 55% with the yellow bar on top and the pill on the right" width="820"></p>

<p align="center"><img src="docs/stages.png" alt="The bar at 10%, 30%, 50%, 75% and 100%" width="760"></p>

## Track one message

On ChatGPT and Gemini, open a message's menu (the ⋯ or more-actions button) and pick Track this message. Claude has no message menu, so there's a small ring button in each message's action bar instead, next to Copy and Read aloud. The bar and pill then follow just that message: 0% when its top comes into view, 100% once you've read to its end. A line beside the message shows which one you're tracking, and the × on the pill goes back to the whole chat.

<p align="center"><img src="docs/menu.png" alt="A message menu with a Track this message item" width="760"></p>

<p align="center"><img src="docs/tracking.png" alt="The pill reading 70% this message, with an orange line beside the tracked message" width="760"></p>

## The finish

The celebration only plays after you've actually scrolled past every part of a chat, so jumping straight to the bottom doesn't count. It plays once per chat, and a tracked message gets its own.

<p align="center"><img src="docs/celebration.png" alt="Full-screen celebration with a check mark, 100% and confetti" width="820"></p>

## Install

Download `read-progress.zip` from the [latest release](../../releases/latest) and unzip it, or clone this repo.

Chrome, Edge, Brave, Helium and other Chromium browsers:

1. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`, `helium://extensions`).
2. Turn on Developer mode, click Load unpacked, and pick the unzipped folder.

Firefox (121 or newer):

1. Open `about:debugging#/runtime/this-firefox`.
2. Click Load Temporary Add-on and pick `manifest.json` in the unzipped folder.
3. If the bar doesn't show up, open `about:addons`, go to Read Progress, then Permissions, and allow it on the three sites.

Firefox removes temporary add-ons when it restarts, so you'll need to load it again after each restart until it's on addons.mozilla.org.

Works on chatgpt.com, claude.ai and gemini.google.com. It can't run inside other extensions' side panels or the browser's built-in Gemini button, because browsers don't let one extension draw on those.
