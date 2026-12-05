<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><b>English</b> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <a href="README.pl.md">Polski</a> · <a href="README.es.md">Español</a> · <a href="README.it.md">Italiano</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a></p>

<p align="center">Monitor and remote for your <b>Gendome</b> power station on Windows (tested with Home 3000).<br>Charge in the tray, full control in one window, widgets for Rainmeter and Stream Dock.</p>

---

<p align="center"><img src="docs/screenshots/en/overview.png" width="820" alt="Overview"></p>

| Controls | Battery |
|---|---|
| <img src="docs/screenshots/en/controls.png" alt="Controls"> | <img src="docs/screenshots/en/battery.png" alt="Battery"> |
| **Settings** | |
| <img src="docs/screenshots/en/settings.png" alt="Settings"> | |

## Features

- **Tray icon** with the charge level, colored by state, and a tooltip with input and output power.
- **Overview:** charge, time to full or to empty, input (grid, solar) and output (AC, DC), grid voltage, power on every port (USB-A, USB-C, Qi, car socket).
- **Controls:** AC and DC outputs, grid charging, charging power (Gentle / Balanced / Maximum or exact), battery protection range, scheduled charging, lights color and brightness, station screen on/off, brightness and sleep timer.
- **Battery:** voltage of all 16 cells, spread, temperatures, current and fault diagnostics.
- **History:** charge and power charts and energy from grid, from solar and to loads, kept locally for 7 days.
- **Notifications:** grid lost or back, low charge, station offline. If the station is offline, the app says so clearly and waits for it.
- **In-app updates** without reinstalling; 9 languages.

## Install

Download `Gendome.Flick_*_x64-setup.exe` from the [latest release](https://github.com/sergvo1kov/gendome-flick/releases/latest) and run it. Later versions install from **Settings → Updates**.

## Sign in

1. Click **Sign in with browser** and sign in to your Gendome account.
2. The my.home-assistant.io page opens. If it asks for your Home Assistant address, enter `http://127.0.0.1:8123`.
3. Click **Link account**: the app picks up the sign-in by itself.

Gendome has no public developer program, so the app uses the same cloud sign-in as the official Gendome integration for Home Assistant. Port 8123 is only used during sign-in.

## Rainmeter widgets

Two widgets that read data from the running Gendome Flick: **Rings** (350×166: charge, input, output, time left) and **Battery** (166×166: a large charge ring). Download `GendomeFlick_Rainmeter.rmskin` from the release and double-click it. Colors, font and API address are in `@Resources\Variables.inc`. Source: [`rainmeter/GendomeFlick`](rainmeter/GendomeFlick).

## Stream Dock plugin

**VO1KOV Gendome**: charge, power, AC/DC outputs, grid charging, lights, screen and charging power on Stream Dock keys and knobs. Data and commands go through Gendome Flick. Download `VO1KOV_Gendome_StreamDock.zip` from the release and unpack it into the Stream Dock plugins folder. For the switch keys turn on **Settings → For widgets and plugins → Control from plugins**. Source: [`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin).

## Local API

Only from this computer (`127.0.0.1`). Reading is open; commands (`POST /api/command`, `POST /api/props`) need the `X-Gendome-Flick-Token` header with the key from `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt`.

| Address | Returns |
|---|---|
| `GET /api/summary` | Flat JSON for widgets: `soc`, `mode`, `remainingMin`, `inputW`, `outputW`, `acOutput`, `dcOutput`, `online`… |
| `GET /api/state` | Everything the app knows, including the station's raw data points |

Grid voltage, cells, temperatures, ports, screen and lights come from undocumented station data and are marked “beta” in the app.

## Build

Built with [Tauri 2](https://tauri.app). GitHub Actions builds the installer on every push to `main` and publishes a release when the version in `src-tauri/tauri.conf.json` changes.

## Disclaimer

Unofficial app, not affiliated with Gendome. The cloud API comes from the open [gendome/home-assistant](https://github.com/gendome/home-assistant) integration (MIT). Screen and light controls use the same channel as the Gendome mobile app and may stop working if Gendome changes it.

Author: [Serhii Volkov](https://github.com/sergvo1kov). MIT license.
