<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <b>Polski</b> · <a href="README.es.md">Español</a> · <a href="README.it.md">Italiano</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a></p>

<p align="center">Monitor i pilot do stacji zasilania <b>Gendome</b> dla Windows (testowane na Home 3000).<br>Poziom naładowania w zasobniku, pełne sterowanie w jednym oknie, widżety Rainmeter i Stream Dock.</p>

---

<p align="center"><img src="docs/screenshots/pl/overview.png" width="820" alt="Przegląd"></p>

| Sterowanie | Bateria |
|---|---|
| <img src="docs/screenshots/pl/controls.png" alt="Sterowanie"> | <img src="docs/screenshots/pl/battery.png" alt="Bateria"> |
| **Ustawienia** | |
| <img src="docs/screenshots/pl/settings.png" alt="Ustawienia"> | |

## Funkcje

- **Ikona w zasobniku** z poziomem naładowania, kolor według stanu, podpowiedź z mocą wejścia i wyjścia.
- **Przegląd:** poziom, czas do pełnego naładowania lub rozładowania, wejście (sieć, słońce) i wyjście (AC, DC), napięcie sieci, moc każdego portu (USB-A, USB-C, Qi, gniazdo samochodowe).
- **Sterowanie:** wyjścia AC i DC, ładowanie z sieci, moc ładowania (łagodna / zrównoważona / maksymalna lub dokładnie), ochrona baterii, ładowanie według harmonogramu, kolor i jasność podświetlenia, ekran stacji: wł./wył., jasność i czas wygaszania.
- **Bateria:** napięcia wszystkich 16 ogniw, rozrzut, temperatury, prąd i diagnostyka usterek.
- **Historia:** wykresy poziomu i mocy, energia z sieci, ze słońca i dla odbiorników; przechowywana lokalnie 7 dni.
- **Powiadomienia:** zanik lub powrót sieci, niski poziom, stacja offline. Gdy stacja jest offline, aplikacja wyraźnie o tym mówi i czeka.
- **Aktualizacje w aplikacji** bez ponownej instalacji; 9 języków.

## Instalacja

Pobierz `Gendome.Flick_*_x64-setup.exe` z [najnowszego wydania](https://github.com/sergvo1kov/gendome-flick/releases/latest) i uruchom. Kolejne wersje instalujesz z **Ustawienia → Aktualizacje**.

## Logowanie

1. Kliknij **Zaloguj przez przeglądarkę** i zaloguj się do konta Gendome.
2. Otworzy się my.home-assistant.io. Jeśli zapyta o adres Home Assistant, wpisz `http://127.0.0.1:8123`.
3. Kliknij **Link account**: aplikacja sama odbierze logowanie.

Gendome nie ma otwartego programu dla deweloperów, więc aplikacja używa tego samego logowania w chmurze co oficjalna integracja Gendome dla Home Assistant. Port 8123 jest potrzebny tylko podczas logowania.

## Widżety Rainmeter

Dwa widżety pobierające dane z działającego Gendome Flick: **Pierścienie** (350×166: poziom, wejście, wyjście, pozostały czas) i **Bateria** (166×166: duży pierścień poziomu). Pobierz `GendomeFlick_Rainmeter.rmskin` z wydania i otwórz dwukrotnym kliknięciem. Kolory, czcionka i adres API są w `@Resources\Variables.inc`. Źródła: [`rainmeter/GendomeFlick`](rainmeter/GendomeFlick).

## Wtyczka Stream Dock

**VO1KOV Gendome**: poziom, moc, wyjścia AC/DC, ładowanie z sieci, podświetlenie, ekran i moc ładowania na klawiszach i pokrętłach Stream Dock. Dane i polecenia idą przez Gendome Flick. Pobierz `VO1KOV_Gendome_StreamDock.zip` z wydania i rozpakuj do folderu wtyczek Stream Dock. Dla przełączników włącz **Ustawienia → Dla widżetów i wtyczek → Sterowanie z wtyczek**. Źródła: [`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin).

## Lokalne API

Tylko z tego komputera (`127.0.0.1`). Odczyt jest otwarty; polecenia (`POST /api/command`, `POST /api/props`) wymagają nagłówka `X-Gendome-Flick-Token` z kluczem z `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt`.

| Adres | Zwraca |
|---|---|
| `GET /api/summary` | Płaski JSON dla widżetów: `soc`, `mode`, `remainingMin`, `inputW`, `outputW`, `acOutput`, `dcOutput`, `online`… |
| `GET /api/state` | Wszystko, co wie aplikacja, łącznie z surowymi danymi stacji |

Napięcie sieci, ogniwa, temperatury, porty, ekran i podświetlenie pochodzą z nieudokumentowanych danych stacji i są oznaczone w aplikacji jako „beta”.

## Budowanie

Aplikacja na [Tauri 2](https://tauri.app). GitHub Actions buduje instalator przy każdym pushu do `main` i publikuje wydanie, gdy zmieni się wersja w `src-tauri/tauri.conf.json`.

## Zastrzeżenie

Nieoficjalna aplikacja, niezwiązana z Gendome. API chmury pochodzi z otwartej integracji [gendome/home-assistant](https://github.com/gendome/home-assistant) (MIT). Ekran i podświetlenie korzystają z tego samego kanału co aplikacja mobilna Gendome i mogą przestać działać, jeśli Gendome go zmieni.

Autor: [Serhii Volkov](https://github.com/sergvo1kov). Licencja MIT.
