# Practice Calls

Practice sales calls out loud with the AI subscription you already have.

![The buyer on screen, with the list of buyers on one side and the call setup on the other](screenshot.jpg)

Pick one of 63 buyers, or describe your own. The page writes a prompt. You paste it into ChatGPT, Claude or Gemini, turn on voice, and that AI plays the buyer. Share that tab with this page and the buyer appears on screen, speaking with that voice. When you're done, type "score my call" and your AI grades you with quotes from what you said.

There is no account, no API key and no server. The page never contacts an AI itself; you paste the prompt into your own. The shared sound is used to move the buyer's lips and is never saved or sent.

## Use it

1. Press the green **Code** button on GitHub, choose **Download ZIP** and unzip it.
2. Install [Node](https://nodejs.org) if you don't have it.
3. Windows: open `Start Practice Calls.cmd`. Mac or Linux: run `node serve.js --open` in this folder.

The buyer's face needs Chrome or Edge on a computer. On a phone or another browser you get the call by voice, without the face. Opening `index.html` directly works that way too.

It is all plain files, so it also runs on any web host, such as GitHub Pages.

## What each AI needs

| AI | How to get the face |
|---|---|
| ChatGPT | Use voice on chatgpt.com and share that tab with its sound |
| Claude | Use voice on claude.ai, on a model that has it, and share that tab with its sound |
| Gemini | The website has no voice. Use Ask Gemini, then Go Live, in Chrome, and share your entire screen with its sound |
| Anything else | Share the tab it's in, or your entire screen if it's an app |

Voice time counts against your own plan's limits.

## Change it

- `buyers.js` holds the buyers, their secrets and what each call is scored on.
- `prompt.js` turns a buyer into the prompt.
- `face.js` listens to the shared tab and moves the face.
- `node --test` checks that every buyer makes a complete prompt that fits in one paste.

## Made with

- [TalkingHead](https://github.com/met4citizen/TalkingHead) 1.8.2 and [HeadAudio](https://github.com/met4citizen/HeadAudio) 1.1.0 by Mika Suominen, and [three.js](https://threejs.org) 0.186.1, all MIT. Their licences are in `face/`.
- The buyer's face was made with MPFB from CC0 parts.
- The font is Schibsted Grotesk, under the Open Font License in `fonts/OFL.txt`.
