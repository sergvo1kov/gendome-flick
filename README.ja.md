<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <a href="README.pl.md">Polski</a> · <a href="README.es.md">Español</a> · <a href="README.it.md">Italiano</a> · <a href="README.zh.md">中文</a> · <b>日本語</b> · <a href="README.ko.md">한국어</a></p>

<p align="center">Windows 用の <b>Gendome</b> ポータブル電源モニター＆リモコン（Home 3000 で動作確認）。<br>残量をトレイに表示、操作はひとつのウィンドウで。Rainmeter と Stream Dock のウィジェット付き。</p>

---

<p align="center"><img src="docs/screenshots/ja/overview.png" width="820" alt="概要"></p>

| 操作 | バッテリー |
|---|---|
| <img src="docs/screenshots/ja/controls.png" alt="操作"> | <img src="docs/screenshots/ja/battery.png" alt="バッテリー"> |
| **設定** | |
| <img src="docs/screenshots/ja/settings.png" alt="設定"> | |

## 機能

- **トレイアイコン**に残量を表示。状態で色が変わり、ホバーで入力・出力電力を表示。
- **概要：**残量、満充電または空になるまでの時間、入力（商用電源・太陽光）と出力（AC・DC）、商用電源の電圧、各ポートの電力（USB-A、USB-C、Qi、シガーソケット）。
- **操作：**AC・DC 出力、商用電源での充電、充電電力（やさしい / バランス / 最大、または細かく設定）、バッテリー保護範囲、スケジュール充電、ライトの色と明るさ、ステーション画面のオン/オフ・明るさ・自動オフ。
- **バッテリー：**16 セルすべての電圧、電圧差、温度、電流、異常診断。
- **履歴：**残量と電力のグラフ、商用電源・太陽光からの入力量と負荷への供給量。PC に 7 日間保存。
- **通知：**商用電源の停止・復旧、残量低下、ステーションのオフライン。オフライン時はアプリがはっきり知らせ、復帰を待ちます。
- **アプリ内アップデート**で再インストール不要。9 言語に対応。

## インストール

[最新リリース](https://github.com/sergvo1kov/gendome-flick/releases/latest)から `Gendome.Flick_*_x64-setup.exe` をダウンロードして実行します。次のバージョンからは **設定 → アップデート** でインストールできます。

## ログイン

1. **ブラウザでログイン** をクリックし、Gendome アカウントにログインします。
2. my.home-assistant.io が開きます。Home Assistant のアドレスを聞かれたら `http://127.0.0.1:8123` と入力します。
3. **Link account** をクリックすると、アプリが自動でログインを受け取ります。

Gendome には公開の開発者プログラムがないため、Gendome 公式の Home Assistant 連携と同じクラウドログインを使っています。ポート 8123 はログイン中だけ使います。

## Rainmeter ウィジェット

起動中の Gendome Flick からデータを取得する 2 つのウィジェット：**リング**（350×166：残量、入力、出力、残り時間）と **バッテリー**（166×166：大きな残量リング）。リリースから `GendomeFlick_Rainmeter.rmskin` をダウンロードしてダブルクリックします。色、フォント、API アドレスは `@Resources\Variables.inc` で変更できます。ソース：[`rainmeter/GendomeFlick`](rainmeter/GendomeFlick)。

## Stream Dock プラグイン

**VO1KOV Gendome**：Stream Dock のキーとノブで残量・電力の表示、AC/DC 出力、商用電源充電、ライト、画面、充電電力を操作。データとコマンドは Gendome Flick を経由します。リリースから `VO1KOV_Gendome_StreamDock.zip` をダウンロードし、Stream Dock のプラグインフォルダに展開します。切り替えキーを使うには **設定 → ウィジェットとプラグイン用 → プラグインからの操作** をオンにします。ソース：[`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin)。

## ローカル API

このPCからのみ（`127.0.0.1`）。読み取りは自由、コマンド（`POST /api/command`、`POST /api/props`）には `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt` のキーを `X-Gendome-Flick-Token` ヘッダーで送る必要があります。

| アドレス | 返す内容 |
|---|---|
| `GET /api/summary` | ウィジェット向けのフラットな JSON：`soc`、`mode`、`remainingMin`、`inputW`、`outputW`、`acOutput`、`dcOutput`、`online`… |
| `GET /api/state` | アプリが持つすべての情報（ステーションの生データを含む） |

商用電源の電圧、セル、温度、ポート、画面、ライトはステーションの非公開データに基づくため、アプリでは「ベータ」と表示されます。

## ビルド

[Tauri 2](https://tauri.app) 製。`main` への push ごとに GitHub Actions がインストーラーをビルドし、`src-tauri/tauri.conf.json` のバージョンが変わるとリリースを公開します。

## 免責事項

非公式アプリで、Gendome とは関係ありません。クラウド API はオープンな [gendome/home-assistant](https://github.com/gendome/home-assistant) 連携（MIT）に基づきます。画面とライトの操作は Gendome モバイルアプリと同じ経路を使うため、Gendome が変更すると使えなくなる可能性があります。

作者：[Serhii Volkov](https://github.com/sergvo1kov)。MIT ライセンス。
