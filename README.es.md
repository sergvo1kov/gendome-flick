<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <a href="README.pl.md">Polski</a> · <b>Español</b> · <a href="README.it.md">Italiano</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a></p>

<p align="center">Monitor y mando para tu estación de energía <b>Gendome</b> en Windows (probado con Home 3000).<br>Carga en la bandeja, control total en una ventana, widgets para Rainmeter y Stream Dock.</p>

---

<p align="center"><img src="docs/screenshots/es/overview.png" width="820" alt="Resumen"></p>

| Control | Batería |
|---|---|
| <img src="docs/screenshots/es/controls.png" alt="Control"> | <img src="docs/screenshots/es/battery.png" alt="Batería"> |
| **Ajustes** | |
| <img src="docs/screenshots/es/settings.png" alt="Ajustes"> | |

## Funciones

- **Icono en la bandeja** con el nivel de carga, color según el estado y potencia de entrada y salida al pasar el ratón.
- **Resumen:** carga, tiempo hasta carga completa o hasta vaciarse, entrada (red, solar) y salida (AC, DC), tensión de red y potencia de cada puerto (USB-A, USB-C, Qi, toma de coche).
- **Control:** salidas AC y DC, carga desde la red, potencia de carga (suave / equilibrada / máxima o exacta), protección de batería, carga programada, color y brillo de las luces, pantalla de la estación: encendido, brillo y apagado automático.
- **Batería:** tensión de las 16 celdas, dispersión, temperaturas, corriente y diagnóstico de averías.
- **Historial:** gráficos de carga y potencia y energía de la red, solar y al consumo; se guarda localmente 7 días.
- **Notificaciones:** corte o vuelta de la red, carga baja, estación desconectada. Si la estación está desconectada, la app lo dice claramente y espera.
- **Actualizaciones desde la app** sin reinstalar; 9 idiomas.

## Instalación

Descarga `Gendome.Flick_*_x64-setup.exe` de la [última versión](https://github.com/sergvo1kov/gendome-flick/releases/latest) y ejecútalo. Las siguientes versiones se instalan desde **Ajustes → Actualizaciones**.

## Inicio de sesión

1. Pulsa **Iniciar sesión con el navegador** y entra en tu cuenta Gendome.
2. Se abre my.home-assistant.io. Si pide la dirección de Home Assistant, escribe `http://127.0.0.1:8123`.
3. Pulsa **Link account**: la app recibe el acceso sola.

Gendome no tiene un programa público para desarrolladores, así que la app usa el mismo acceso en la nube que la integración oficial de Gendome para Home Assistant. El puerto 8123 solo se usa durante el inicio de sesión.

## Widgets para Rainmeter

Dos widgets que leen los datos de Gendome Flick en ejecución: **Anillos** (350×166: carga, entrada, salida, tiempo restante) y **Batería** (166×166: un gran anillo de carga). Descarga `GendomeFlick_Rainmeter.rmskin` de la versión y ábrelo con doble clic. Colores, fuente y dirección de la API están en `@Resources\Variables.inc`. Código: [`rainmeter/GendomeFlick`](rainmeter/GendomeFlick).

## Plugin para Stream Dock

**VO1KOV Gendome**: carga, potencia, salidas AC/DC, carga desde la red, luces, pantalla y potencia de carga en las teclas y ruedas de Stream Dock. Datos y comandos pasan por Gendome Flick. Descarga `VO1KOV_Gendome_StreamDock.zip` de la versión y descomprímelo en la carpeta de plugins de Stream Dock. Para las teclas de encendido activa **Ajustes → Para widgets y plugins → Control desde plugins**. Código: [`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin).

## API local

Solo desde este equipo (`127.0.0.1`). La lectura es abierta; los comandos (`POST /api/command`, `POST /api/props`) requieren la cabecera `X-Gendome-Flick-Token` con la clave de `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt`.

| Dirección | Devuelve |
|---|---|
| `GET /api/summary` | JSON plano para widgets: `soc`, `mode`, `remainingMin`, `inputW`, `outputW`, `acOutput`, `dcOutput`, `online`… |
| `GET /api/state` | Todo lo que sabe la app, incluidos los datos sin procesar de la estación |

Tensión de red, celdas, temperaturas, puertos, pantalla y luces vienen de datos no documentados de la estación y están marcados como «beta» en la app.

## Compilación

Hecha con [Tauri 2](https://tauri.app). GitHub Actions compila el instalador en cada push a `main` y publica una versión cuando cambia la versión en `src-tauri/tauri.conf.json`.

## Aviso

App no oficial, sin relación con Gendome. La API en la nube procede de la integración abierta [gendome/home-assistant](https://github.com/gendome/home-assistant) (MIT). Pantalla y luces usan el mismo canal que la app móvil de Gendome y pueden dejar de funcionar si Gendome lo cambia.

Autor: [Serhii Volkov](https://github.com/sergvo1kov). Licencia MIT.
