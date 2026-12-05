<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <a href="README.pl.md">Polski</a> · <a href="README.es.md">Español</a> · <b>Italiano</b> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a></p>

<p align="center">Monitor e telecomando per la stazione di energia <b>Gendome</b> su Windows (provato con Home 3000).<br>Carica nell'area di notifica, controllo completo in una finestra, widget per Rainmeter e Stream Dock.</p>

---

<p align="center"><img src="docs/screenshots/it/overview.png" width="820" alt="Panoramica"></p>

| Controlli | Batteria |
|---|---|
| <img src="docs/screenshots/it/controls.png" alt="Controlli"> | <img src="docs/screenshots/it/battery.png" alt="Batteria"> |
| **Impostazioni** | |
| <img src="docs/screenshots/it/settings.png" alt="Impostazioni"> | |

## Funzioni

- **Icona nell'area di notifica** con il livello di carica, colorata in base allo stato, con potenza in ingresso e in uscita al passaggio del mouse.
- **Panoramica:** carica, tempo alla carica completa o alla scarica, ingresso (rete, solare) e uscita (AC, DC), tensione di rete, potenza di ogni porta (USB-A, USB-C, Qi, presa auto).
- **Controlli:** uscite AC e DC, ricarica da rete, potenza di ricarica (delicata / bilanciata / massima o esatta), protezione batteria, ricarica programmata, colore e luminosità delle luci, schermo della stazione: acceso/spento, luminosità e spegnimento automatico.
- **Batteria:** tensione di tutte le 16 celle, scarto, temperature, corrente e diagnostica dei guasti.
- **Cronologia:** grafici di carica e potenza, energia da rete, da solare e ai carichi; conservata in locale per 7 giorni.
- **Notifiche:** rete assente o tornata, carica bassa, stazione offline. Se la stazione è offline, l'app lo dice chiaramente e attende.
- **Aggiornamenti dall'app** senza reinstallare; 9 lingue.

## Installazione

Scarica `Gendome.Flick_*_x64-setup.exe` dall'[ultima versione](https://github.com/sergvo1kov/gendome-flick/releases/latest) ed eseguilo. Le versioni successive si installano da **Impostazioni → Aggiornamenti**.

## Accesso

1. Fai clic su **Accedi tramite browser** ed entra nel tuo account Gendome.
2. Si apre my.home-assistant.io. Se chiede l'indirizzo di Home Assistant, inserisci `http://127.0.0.1:8123`.
3. Fai clic su **Link account**: l'app riceve l'accesso da sola.

Gendome non ha un programma pubblico per sviluppatori, quindi l'app usa lo stesso accesso cloud dell'integrazione ufficiale Gendome per Home Assistant. La porta 8123 serve solo durante l'accesso.

## Widget per Rainmeter

Due widget che leggono i dati da Gendome Flick in esecuzione: **Anelli** (350×166: carica, ingresso, uscita, tempo rimasto) e **Batteria** (166×166: un grande anello di carica). Scarica `GendomeFlick_Rainmeter.rmskin` dalla versione e aprilo con un doppio clic. Colori, carattere e indirizzo API sono in `@Resources\Variables.inc`. Sorgenti: [`rainmeter/GendomeFlick`](rainmeter/GendomeFlick).

## Plugin per Stream Dock

**VO1KOV Gendome**: carica, potenza, uscite AC/DC, ricarica da rete, luci, schermo e potenza di ricarica su tasti e manopole di Stream Dock. Dati e comandi passano da Gendome Flick. Scarica `VO1KOV_Gendome_StreamDock.zip` dalla versione e decomprimilo nella cartella dei plugin di Stream Dock. Per i tasti di accensione attiva **Impostazioni → Per widget e plugin → Controllo dai plugin**. Sorgenti: [`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin).

## API locale

Solo da questo computer (`127.0.0.1`). La lettura è aperta; i comandi (`POST /api/command`, `POST /api/props`) richiedono l'intestazione `X-Gendome-Flick-Token` con la chiave di `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt`.

| Indirizzo | Restituisce |
|---|---|
| `GET /api/summary` | JSON semplice per i widget: `soc`, `mode`, `remainingMin`, `inputW`, `outputW`, `acOutput`, `dcOutput`, `online`… |
| `GET /api/state` | Tutto ciò che l'app sa, compresi i dati grezzi della stazione |

Tensione di rete, celle, temperature, porte, schermo e luci provengono da dati non documentati della stazione e nell'app sono segnati come «beta».

## Compilazione

Realizzata con [Tauri 2](https://tauri.app). GitHub Actions compila l'installer a ogni push su `main` e pubblica una versione quando cambia la versione in `src-tauri/tauri.conf.json`.

## Avvertenza

App non ufficiale, non affiliata a Gendome. L'API cloud viene dall'integrazione aperta [gendome/home-assistant](https://github.com/gendome/home-assistant) (MIT). Schermo e luci usano lo stesso canale dell'app mobile Gendome e potrebbero smettere di funzionare se Gendome lo cambia.

Autore: [Serhii Volkov](https://github.com/sergvo1kov). Licenza MIT.
