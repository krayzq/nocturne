# Nocturne

A fast, native **piano autoplayer and live MIDI bridge for Roblox pianos** (Windows), built with **Rust + Tauri**.

Made by **[@krayzq](https://github.com/krayzq)** · **[⬇ Download the latest version](https://github.com/krayzq/nocturne/releases/latest)** · [License: source-available, all rights reserved](#author-and-license)

Nocturne plays `.mid` files and Virtual Piano letter sheets (`.txt`), and can also play live from your own digital piano. You can change any setting mid-song without a restart.

> Русская версия ниже ↓

## Install

1. Open **[Releases](https://github.com/krayzq/nocturne/releases/latest)** and download `Nocturne_x.y.z_x64-setup.exe`.
2. Run it. It installs per-user, so no admin rights are needed. Windows SmartScreen may warn about an unknown publisher: click *More info → Run anyway*.
3. Drop your `.mid` files into **Documents\Nocturne\midi** (or press *Folder* in the app). The list updates by itself.

## Features

**Library and playback**
- Library with MIDI, TXT and Favorites tabs, plus search. It **watches the folder**: new, renamed and deleted songs show up by themselves, new ones briefly highlighted.
- **Listen before you play**: a preview button on every song plays it through your speakers with a recorded **grand piano** (nothing is sent to the game). Scrub it on a mini waveform; volume right in the row.
- iPhone-style swipes in the library: swipe right to delete, left to add to favorites. Right-click for play, queue, rename, show in folder.
- Deleted songs go to the **Recycle Bin**, with *Undo*.
- Queue with drag-to-reorder, shuffle, repeat one / all, and auto-next.

**Output**
- **Keys** mode for any letter-based Roblox piano. It supports 61 keys, or 88 with Ctrl for the outer octaves.
- **MidiConnect** mode for Piano Rooms and Visual Pianos, with real velocity, 88 keys and a real pedal.

**Reliable key timing**
- **Re-press gap**: a held key is lifted and pressed again so the game sees the new note.
- **Minimum key hold**: measured from the *actual* press, because Roblox reads keys once per frame.

**Musical feel**
- **Smart pedal (AI-style)**: it changes on harmony and bass changes, lifts before rests, and re-presses legato. You can also take the pedal from the file, use it adaptively, keep it always down, or turn it off.
- **Humanize**: a 0–100% knob, plus fine control of timing, chord roll, tempo breathing and dynamics.
- **Velocity curve editor**: drag points on a smooth monotone curve. The latest note shows live on the graph.

**Other**
- **Network safe mode** thins inner voices when the Roblox server drops dense note streams.
- **Tracks**: enable or disable each track, mute drums automatically, or keep piano only.
- **Live piano**: USB MIDI through winmm with no extra drivers. For Bluetooth, use MIDIberry + loopMIDI.
- **Visualizer**: falling notes or a ribbon with light beams, sparks and glow; a live waveform seek bar.
- **Design**: HSV color wheel, 7 background themes, corner radius, text size, smooth animations, RU / EN.
- **Roblox-safe**:
  - keys only go to the Roblox window;
  - playback pauses and every key is released when you tab out;
  - clicking the app doesn't steal focus from the game, yet text fields still type into Nocturne;
  - the window follows Roblox: it minimizes and restores with the game and stays on top only over it.
- **Global hotkeys**: rebindable, with F1–F5 by default. They use `RegisterHotKey`, so there is no keyboard hook.
- **Crash log** in `%APPDATA%\Nocturne\crash.log`.

## Build from source

The code is here so you can read it and check what the app does. You may build it for your own
personal, noncommercial use; you may not publish changed versions or redistribute it (see [license](#author-and-license)).

Requirements:
- Rust (MSVC toolchain)
- Visual Studio Build Tools with the C++ workload
- Node.js 18+
- WebView2 (already part of Windows 11)

```powershell
npm install
npx tauri build
```

The installer ends up in `target/release/bundle/nsis/`.

If your checkout path is very deep, point Cargo to a short build folder. Windows' 260-character path limit can break the linker otherwise:

```powershell
$env:CARGO_TARGET_DIR = "$env:LOCALAPPDATA\nocturne-build"
```

Run the tests:

```powershell
cd src-tauri
cargo test --release
```

`dev/mock.html` runs the real UI in a normal browser with a fake core, for working on the interface without building.

## Project layout

| Path | Contents |
|---|---|
| `src-tauri/src/player.rs` | Real-time engine. Lock order is always `inner → router`. The Roblox-focus gate is an atomic flag, so the player never blocks on the OS or the UI. |
| `src-tauri/src/output.rs` | Keys and MidiConnect output (scan codes via `SendInput`). |
| `src-tauri/src/pedal.rs`, `humanize.rs`, `netsafe.rs`, `velocity.rs` | Musical logic. |
| `src-tauri/src/midi.rs`, `txt.rs` | File loaders. |
| `src-tauri/src/win.rs` | Explicit Win32 bindings: input, focus, window following, folder watching, hotkeys, MIDI in, Recycle Bin. |
| `ui/` | Plain HTML/CSS/JS interface, with no build step. |

## Tips for Roblox

- **Turn Shift Lock Switch off** in Roblox settings. Sharps are played with Shift.
- Keep the frame rate high (60+ FPS).
- If other players hear holes, enable **Network safe mode** and prefer piano-solo arrangements.

## Author and license

Nocturne is made by **[@krayzq](https://github.com/krayzq)**. © 2026 krayzq, all rights reserved except as below.

It is **source-available, not open source**, under the [PolyForm Strict License 1.0.0](LICENSE.md):

- ✅ You may read the code and use the app for free, for any noncommercial purpose.
- ❌ You may not copy the code into other projects, publish changed versions, re-upload or
  redistribute the app, sell it, or present it as your own.
- The only official downloads are on this repository's [Releases](https://github.com/krayzq/nocturne/releases) page.

Third-party components keep their own licenses; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

- Song preview piano: **Salamander Grand Piano** (Yamaha C5) by **Alexander Holm**, licensed
  [CC BY 3.0](http://creativecommons.org/licenses/by/3.0/). The 30 MP3s in `ui/samples/salamander`
  are the compressed subset distributed with [Tone.js](https://github.com/Tonejs/audio), used unchanged.

## Disclaimer

Not affiliated with Roblox Corporation. Automated input may be against some games' rules, so respect them.

---

## По-русски

**Nocturne** — быстрый нативный автоплеер и мост для живого MIDI-пианино в Roblox, на Rust и Tauri. Автор — **[@krayzq](https://github.com/krayzq)**.

**[⬇ Скачать последнюю версию](https://github.com/krayzq/nocturne/releases/latest)** — файл `Nocturne_…_x64-setup.exe`. Права администратора не нужны. Если Windows SmartScreen предупредит о неизвестном издателе, нажми «Подробнее → Выполнить в любом случае».

- Кидай `.mid` в **Документы\Nocturne\midi** — список обновится сам, новые песни подсветятся.
- У каждой песни есть кнопка прослушивания: играет записанный рояль у тебя в колонках, в игру ничего не уходит.
- Библиотека MIDI, TXT и Избранное:
  - свайп вправо удаляет песню в Корзину, и это можно отменить;
  - свайп влево добавляет её в избранное.
- Два режима:
  - **Клавиши** — для любых пианино на буквах;
  - **MidiConnect** — для Piano Rooms.
- Умная педаль, человечность, редактор кривой силы нажатия и сетевой режим.
- Окно привязано к Roblox: сворачивается вместе с игрой и висит поверх только над ней.
- Любую настройку можно менять во время игры, песня не прерывается.
- **Лицензия:** © 2026 krayzq. Программа бесплатная, код открыт для просмотра, но копировать его,
  выкладывать изменённые версии, перезаливать и выдавать за своё запрещено
  ([PolyForm Strict 1.0.0](LICENSE.md)). Официальные загрузки — только на странице
  [Releases](https://github.com/krayzq/nocturne/releases).
- Горячие клавиши переназначаются:

  | Клавиша | Действие |
  |---|---|
  | F1 | плей / пауза |
  | F2 | −10 с |
  | F3 | +10 с |
  | F4 | в начало |
  | F5 | следующая |
