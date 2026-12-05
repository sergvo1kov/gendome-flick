<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <a href="README.pl.md">Polski</a> · <a href="README.es.md">Español</a> · <a href="README.it.md">Italiano</a> · <b>中文</b> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a></p>

<p align="center">适用于 Windows 的 <b>Gendome</b> 移动电站监控与遥控工具（已在 Home 3000 上测试）。<br>托盘显示电量，一个窗口完成全部控制，并提供 Rainmeter 和 Stream Dock 小组件。</p>

---

<p align="center"><img src="docs/screenshots/zh/overview.png" width="820" alt="概览"></p>

| 控制 | 电池 |
|---|---|
| <img src="docs/screenshots/zh/controls.png" alt="控制"> | <img src="docs/screenshots/zh/battery.png" alt="电池"> |
| **设置** | |
| <img src="docs/screenshots/zh/settings.png" alt="设置"> | |

## 功能

- **托盘图标**显示电量，颜色随状态变化，悬停可看输入和输出功率。
- **概览：**电量、充满或用完所需时间、输入（市电、太阳能）和输出（AC、DC）、市电电压、各端口功率（USB-A、USB-C、无线充电、车充）。
- **控制：**AC 和 DC 输出、市电充电、充电功率（温和 / 均衡 / 最大或精确设置）、电池保护范围、定时充电、灯光颜色和亮度、电站屏幕开关、亮度和熄屏时间。
- **电池：**全部 16 个电芯电压、压差、温度、电流和故障诊断。
- **历史：**电量和功率图表，市电、太阳能输入和负载用电量，本地保存 7 天。
- **通知：**市电断开或恢复、电量低、电站离线。电站离线时应用会明确提示并等待其上线。
- **应用内更新**，无需重新安装；支持 9 种语言。

## 安装

从[最新版本](https://github.com/sergvo1kov/gendome-flick/releases/latest)下载 `Gendome.Flick_*_x64-setup.exe` 并运行。之后的版本可在 **设置 → 更新** 中安装。

## 登录

1. 点击 **通过浏览器登录**，登录你的 Gendome 账号。
2. 会打开 my.home-assistant.io。如果要求填写 Home Assistant 地址，请输入 `http://127.0.0.1:8123`。
3. 点击 **Link account**，应用会自动完成登录。

Gendome 没有公开的开发者计划，因此本应用使用与 Gendome 官方 Home Assistant 集成相同的云端登录。端口 8123 仅在登录时使用。

## Rainmeter 小组件

两个从正在运行的 Gendome Flick 读取数据的小组件：**圆环**（350×166：电量、输入、输出、剩余时间）和 **电池**（166×166：大电量圆环）。从发布页下载 `GendomeFlick_Rainmeter.rmskin` 并双击打开。颜色、字体和 API 地址在 `@Resources\Variables.inc` 中。源码：[`rainmeter/GendomeFlick`](rainmeter/GendomeFlick)。

## Stream Dock 插件

**VO1KOV Gendome**：在 Stream Dock 的按键和旋钮上显示电量、功率，控制 AC/DC 输出、市电充电、灯光、屏幕和充电功率。数据和指令都经由 Gendome Flick。从发布页下载 `VO1KOV_Gendome_StreamDock.zip` 并解压到 Stream Dock 插件目录。开关类按键需开启 **设置 → 供小组件和插件使用 → 允许插件控制**。源码：[`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin)。

## 本地 API

仅限本机（`127.0.0.1`）。读取公开；指令（`POST /api/command`、`POST /api/props`）需要带上 `X-Gendome-Flick-Token` 请求头，值为 `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt` 中的密钥。

| 地址 | 返回内容 |
|---|---|
| `GET /api/summary` | 供小组件使用的扁平 JSON：`soc`、`mode`、`remainingMin`、`inputW`、`outputW`、`acOutput`、`dcOutput`、`online`… |
| `GET /api/state` | 应用掌握的全部数据，包括电站原始数据点 |

市电电压、电芯、温度、端口、屏幕和灯光来自电站未公开的数据，在应用中标记为“测试版”。

## 构建

基于 [Tauri 2](https://tauri.app)。每次推送到 `main` 时由 GitHub Actions 构建安装程序；`src-tauri/tauri.conf.json` 中的版本号变化时发布新版本。

## 免责声明

非官方应用，与 Gendome 无关。云 API 来自开源集成 [gendome/home-assistant](https://github.com/gendome/home-assistant)（MIT）。屏幕和灯光控制使用与 Gendome 手机应用相同的通道，若 Gendome 更改可能失效。

作者：[Serhii Volkov](https://github.com/sergvo1kov)。MIT 许可证。
