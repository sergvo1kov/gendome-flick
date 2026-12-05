<p align="center"><img src="src/assets/logo.png" width="96" alt="Gendome Flick"></p>

<h1 align="center">Gendome Flick</h1>

<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <a href="README.uk.md">Українська</a> · <a href="README.pl.md">Polski</a> · <a href="README.es.md">Español</a> · <a href="README.it.md">Italiano</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <b>한국어</b></p>

<p align="center">Windows용 <b>Gendome</b> 파워 스테이션 모니터 겸 리모컨 (Home 3000에서 테스트).<br>트레이에 잔량 표시, 한 창에서 모든 제어, Rainmeter와 Stream Dock 위젯 제공.</p>

---

<p align="center"><img src="docs/screenshots/ko/overview.png" width="820" alt="개요"></p>

| 제어 | 배터리 |
|---|---|
| <img src="docs/screenshots/ko/controls.png" alt="제어"> | <img src="docs/screenshots/ko/battery.png" alt="배터리"> |
| **설정** | |
| <img src="docs/screenshots/ko/settings.png" alt="설정"> | |

## 기능

- **트레이 아이콘**에 잔량을 표시하고, 상태에 따라 색이 바뀌며, 마우스를 올리면 입력·출력 전력을 보여 줍니다.
- **개요:** 잔량, 완충 또는 방전까지 남은 시간, 입력(전력망, 태양광)과 출력(AC, DC), 전력망 전압, 포트별 전력(USB-A, USB-C, Qi, 시거잭).
- **제어:** AC·DC 출력, 전력망 충전, 충전 전력(저속 / 균형 / 최대 또는 정밀 설정), 배터리 보호 범위, 예약 충전, 조명 색상과 밝기, 스테이션 화면 켜기/끄기·밝기·자동 꺼짐.
- **배터리:** 16개 셀 전압, 편차, 온도, 전류, 고장 진단.
- **기록:** 잔량과 전력 그래프, 전력망·태양광에서 받은 에너지와 부하에 공급한 에너지. PC에 7일간 보관.
- **알림:** 전력망 끊김·복구, 배터리 부족, 스테이션 오프라인. 스테이션이 오프라인이면 앱이 분명하게 알려 주고 기다립니다.
- **앱 내 업데이트**로 재설치 불필요, 9개 언어 지원.

## 설치

[최신 릴리스](https://github.com/sergvo1kov/gendome-flick/releases/latest)에서 `Gendome.Flick_*_x64-setup.exe`를 내려받아 실행하세요. 이후 버전은 **설정 → 업데이트**에서 설치합니다.

## 로그인

1. **브라우저로 로그인**을 누르고 Gendome 계정에 로그인합니다.
2. my.home-assistant.io가 열립니다. Home Assistant 주소를 물으면 `http://127.0.0.1:8123`을 입력합니다.
3. **Link account**를 누르면 앱이 자동으로 로그인을 받습니다.

Gendome에는 공개 개발자 프로그램이 없어서, 이 앱은 Gendome 공식 Home Assistant 연동과 같은 클라우드 로그인을 사용합니다. 포트 8123은 로그인 중에만 사용됩니다.

## Rainmeter 위젯

실행 중인 Gendome Flick에서 데이터를 받는 위젯 2개: **링**(350×166: 잔량, 입력, 출력, 남은 시간)과 **배터리**(166×166: 큰 잔량 링). 릴리스에서 `GendomeFlick_Rainmeter.rmskin`을 내려받아 더블클릭하세요. 색상, 글꼴, API 주소는 `@Resources\Variables.inc`에서 바꿀 수 있습니다. 소스: [`rainmeter/GendomeFlick`](rainmeter/GendomeFlick).

## Stream Dock 플러그인

**VO1KOV Gendome**: Stream Dock 키와 노브로 잔량·전력을 보고 AC/DC 출력, 전력망 충전, 조명, 화면, 충전 전력을 제어합니다. 데이터와 명령은 Gendome Flick을 거칩니다. 릴리스에서 `VO1KOV_Gendome_StreamDock.zip`을 내려받아 Stream Dock 플러그인 폴더에 압축을 푸세요. 켜기/끄기 키를 쓰려면 **설정 → 위젯 및 플러그인용 → 플러그인에서 제어**를 켜세요. 소스: [`streamdock/com.vo1kov.gendome.sdPlugin`](streamdock/com.vo1kov.gendome.sdPlugin).

## 로컬 API

이 컴퓨터에서만(`127.0.0.1`). 읽기는 열려 있고, 명령(`POST /api/command`, `POST /api/props`)에는 `%APPDATA%\com.sergvo1kov.gendome-flick\api-token.txt`의 키를 담은 `X-Gendome-Flick-Token` 헤더가 필요합니다.

| 주소 | 반환 내용 |
|---|---|
| `GET /api/summary` | 위젯용 평면 JSON: `soc`, `mode`, `remainingMin`, `inputW`, `outputW`, `acOutput`, `dcOutput`, `online`… |
| `GET /api/state` | 앱이 아는 모든 정보(스테이션 원시 데이터 포함) |

전력망 전압, 셀, 온도, 포트, 화면, 조명은 스테이션의 비공개 데이터에서 가져오며 앱에서 “베타”로 표시됩니다.

## 빌드

[Tauri 2](https://tauri.app)로 제작. `main`에 push할 때마다 GitHub Actions가 설치 파일을 빌드하고, `src-tauri/tauri.conf.json`의 버전이 바뀌면 릴리스를 게시합니다.

## 고지 사항

비공식 앱이며 Gendome과 관련이 없습니다. 클라우드 API는 공개된 [gendome/home-assistant](https://github.com/gendome/home-assistant) 연동(MIT)에서 가져왔습니다. 화면과 조명 제어는 Gendome 모바일 앱과 같은 경로를 사용하므로 Gendome이 변경하면 작동하지 않을 수 있습니다.

만든 사람: [Serhii Volkov](https://github.com/sergvo1kov). MIT 라이선스.
