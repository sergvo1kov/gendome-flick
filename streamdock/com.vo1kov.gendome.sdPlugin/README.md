# VO1KOV Gendome

Gendome power station on Stream Dock keys and knobs.

![Preview](screenshot.png)

*Unofficial, not affiliated with Gendome.*

## Actions

| Action | Key | Knob |
|---|---|---|
| Battery | charge ring, %, time left | — |
| Input power | watts from grid + solar | — |
| Output power | watts to your devices | — |
| AC output | on/off (turning off needs a second press within 2.5 s) | — |
| DC output | on/off | — |
| Grid charging | on/off | — |
| Lights | next color (top and bottom strip together) | browse colors |
| Screen | screen off/on (brightness 0 ↔ last level) | brightness ±10 |
| Charging power | 900 → 1500 → 3000 W | ±100 W, applied after you stop turning |

## Requirements

- Windows 10 or newer, Stream Dock 3.10.188.226 or newer (built-in Node 20)
- [Gendome Flick](https://github.com/sergvo1kov/gendome-flick) 0.1.8 or newer running on the same PC and signed in
- Gendome Flick → Settings → *For widgets and plugins*: local API on; *Control from plugins* on for the switch keys

## How it works

- Reads `http://127.0.0.1:<port>/api/summary` from Gendome Flick every 15 seconds; the port comes from Gendome Flick's settings.
- Commands go to Gendome Flick's local API with the key from `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt`; Gendome Flick sends them to the station through the Gendome cloud.
- No sign-in of its own, no third-party servers, no npm dependencies.

## Languages

Text on the keys follows the Stream Dock language: English, Русский, Українська, Polski, Español, Italiano, Deutsch, Français, 中文, 日本語, 한국어.

Author: VO1KOV — [github.com/sergvo1kov](https://github.com/sergvo1kov)
