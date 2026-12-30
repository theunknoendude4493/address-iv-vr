# ADDRESS IV: INTO THE WOODS (VR)

A first-person, PS1-style psychological survival horror game set in a forest at night, playable in a VR headset from the browser. You move with your arms: push off the ground to run, squeeze a tree trunk to climb it, and hold a phone that really works.

Built with WebXR and Three.js. There is nothing to install and no build step. All models, textures and sounds are generated in code. It also plays without a headset, with keyboard and mouse or touch.

**Contains horror themes, darkness and flickering light.** Flicker can be reduced in Settings.

## Play

Open the site in your headset's browser (Meta Quest Browser, or Chrome or Edge on a PC with a headset connected), press **Enter VR**, and clear some space. You will be swinging your arms.

| Action | Control |
|---|---|
| Move | Push down and back off the ground with your hands, then lift. Both hands together jump. |
| Climb | Squeeze the grip on a tree trunk and pull. This uses stamina. |
| Use, pick up | Point a hand and pull its trigger. Hold for slow jobs, like striking a match. |
| Phone | X, then point at the screen with your other hand |
| Flashlight | Y. It shines from the phone. |
| Camera | A. Aim the phone, pull either trigger to shoot, right stick up or down to zoom. |
| Drop what you carry, or open items | B |
| Turn, scroll | Right stick |
| Crouch | Duck, or click the right stick |
| Pause | Click the left stick |

**VR settings** has arm reach, eye height, snap or smooth turning, thumbstick walking, phone hand, sharpness, and edge darkening while moving. If you play sitting down, choose *Set my height again* once you are comfortable.

## Run it yourself

WebXR needs HTTPS or `localhost`:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`. To host it, serve this folder as a static site, for example with GitHub Pages.

## Code

| File | What it does |
|---|---|
| `js/vr.js` | Everything for the headset: arm movement and collision, hands, phone, panels, controls |
| `js/engine.js` | Renderer, PS1 shaders, textures |
| `js/world.js`, `js/fac.js` | The forest, and what is under it |
| `js/actors.js`, `js/face.js` | Wildlife and The Patron |
| `js/game.js` | Survival rules, story, endings |
| `js/phone.js` | The phone and its apps |
| `js/audio.js` | Sound synthesiser |
| `js/main.js` | Menus, flat-screen input, main loop |

The arm movement was written for this game. It is inspired by games like Gorilla Tag and is not affiliated with them. `js/three.min.js` is [Three.js](https://threejs.org), MIT licence. Fonts load from Google Fonts.
