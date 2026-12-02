/* Nocturne UI. Talks to the Rust core through Tauri commands and events. */
"use strict";
const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;

// ======================================================================= i18n
const I18N = {
  ru: {
    nav_library: "Библиотека", nav_visualizer: "Визуализатор", nav_playback: "Звук", nav_live: "Пианино", nav_settings: "Настройки",
    compact: "Компактный режим", compact_exit: "Полный режим",
    nothing: "Ничего не загружено", pick_song: "Выбери песню в библиотеке или перетащи файл в окно",
    meta: "{0} нот · {1} дор. · {2} BPM · {3} · педаль: {4}",
    roblox_on: "Roblox в фокусе", roblox_off: "Ждём окно Roblox", any_window: "Любое окно",
    tempo: "Темп", key: "Тон", reset_tip: "Клик — сбросить",
    tip_prev: "Предыдущая / в начало", tip_stop: "Стоп", tip_next: "Следующая",
    lib_midi: "MIDI", lib_txt: "TXT", lib_fav: "★", search: "Поиск…",
    open_folder: "Папка", refresh: "Обновить", paste_sheet: "Ноты", swipe_hint: "Свайп → удалить · ← в избранное",
    empty_lib: "Здесь пока пусто. Перетащи .mid или .txt в окно", empty_txt: "Нот пока нет. Нажми «+ Ноты» или перетащи .txt в окно",
    empty_fav: "Смахни песню влево — она появится здесь",
    queue: "Очередь", clear: "Очистить", queue_empty: "Пусто. Клик по песне во время игры добавит её сюда",
    shuffle: "Микс", loop_off: "Повтор", loop_one: "Трек", loop_all: "Всё", autonext: "Авто",
    shuffle_tip: "Брать следующую песню из очереди случайно", loop_tip: "Повтор: выкл → один трек → вся очередь",
    autonext_tip: "Сам переходить к следующей песне в очереди",
    added_queue: "В очереди: {0}", loaded: "Загружено: {0}", load_failed: "Не удалось открыть: {0}",
    new_songs: "Новых песен: {0}", new_badge: "НОВАЯ",
    folder_tip: "Открыть папку библиотеки. Список обновляется сам: кинь туда файлы, и они появятся.",
    g_about: "О программе", made_by: "Автор", gh_repo: "Страница на GitHub", gh_releases: "Скачать новую версию", logo_tip: "Nocturne · автор @{0}",
    credits_line: "© 2026 krayzq. Бесплатно; код открыт для просмотра, копирование и переделка запрещены (PolyForm Strict 1.0.0). Рояль в превью — Salamander Grand Piano, Alexander Holm (CC BY 3.0).",
    pv_tip: "Послушать превью (только у тебя в колонках, в игру ничего не уходит)", pv_close: "Закрыть превью",
    pv_volume: "Громкость превью", pv_volume_tip: "Звук кнопки прослушивания в списке песен. Её же можно крутить прямо в строке песни (колесом мыши тоже).",
    pv_sound: "Звук превью", pv_grand: "Рояль (Yamaha C5)", pv_epiano: "Электропиано",
    pv_sound_tip: "Рояль — записи настоящего концертного рояля Yamaha C5 (Salamander Grand Piano, автор Alexander Holm, лицензия CC BY 3.0), уже встроены в программу.",
    pv_rec_failed: "Не удалось загрузить записи рояля ({0}) — играю синтезом",
    wait_roblox: "Готово — переключись в Roblox, и музыка пойдёт (или жми {0} в игре)", pick_first: "Сначала выбери песню",
    deleted: "«{0}» удалена в Корзину", undo: "Отменить", restored: "Возвращено", delete_failed: "Не удалось удалить {0}",
    fav_added: "★ «{0}» в избранном", fav_removed: "«{0}» убрана из избранного",
    hk_play: "плей / пауза", hk_stop: "в начало", hk_next: "след. трек",
    // playback page
    t_output: "Вывод", t_pedal: "Педаль", t_human: "Человечность", t_net: "Сеть", t_tracks: "Дорожки",
    g_mode: "Режим вывода", mode_keys: "Клавиши", mode_mc: "MidiConnect",
    mode_tip: "Клавиши — для любых пианино на буквах. MidiConnect — для Piano Rooms и Visual Pianos: сила нажатия, 88 клавиш и настоящая педаль.",
    g_keys: "Клавиатура", keys88: "88 клавиш (Ctrl для крайних октав)", keys88_tip: "Включай, если пианино в игре на 88 клавиш.",
    fold: "Переносить ноты вне диапазона", fold_tip: "Ноты, которых нет на клавиатуре игры, сдвигаются на октаву вместо пропуска.",
    game_only: "Только в окно Roblox", game_only_tip: "Клавиши уходят только в Roblox. Свернул игру — пауза и все клавиши отпускаются.",
    batch: "Склейка аккордов", batch_tip: "Ноты аккорда в этом окне уходят одной пачкой — аккорды звучат ровно. 2–4 мс обычно лучше всего.",
    retrig: "Пауза перенажатия", retrig_tip: "Если нота приходится на клавишу, которая ещё зажата (та же нота или диез на той же букве), прога отпускает её и жмёт снова через эту паузу. Roblox читает клавиши раз в кадр — 20–30 мс надёжно.",
    min_hold: "Минимальное нажатие", min_hold_tip: "Клавиша держится не меньше этого времени от реального нажатия, иначе игра может не заметить ноту. 25–40 мс — надёжно.",
    g_curve: "Кривая силы нажатия", curve_tip: "Только для MidiConnect и живого пианино: как сила нажатия превращается в громкость в игре.",
    c_linear: "Линейно", c_soft: "Мягче", c_hard: "Жёстче", c_fixed: "Ровно", c_custom: "Своя",
    curve_hint: "Тяни точки · двойной клик — добавить · ПКМ — убрать", reset: "Сброс",
    g_pedal: "Педаль", pedal_mode: "Режим", pedal_tip: "Если в игре есть своя кнопка Sustain — выключи её, педалью управляет прога.",
    pm_adaptive: "Адаптивная", pm_auto: "Умная (ИИ)", pm_file: "Из файла", pm_always: "Всегда", pm_off: "Выкл",
    pm_tip: "Адаптивная берёт педаль из файла, а если её нет — умная расставит её как пианист.",
    clarity: "Чистота", clarity_tip: "Левее — больше звона, правее — суше и чище.",
    g_pedal_key: "Управление", pedal_key: "Клавиша в игре", pedal_style: "Как жать", ps_hold: "Держать", ps_tap: "Тап",
    ps_tip: "Держать — клавиша зажата, пока нажата педаль. Тап — короткое нажатие на каждую смену (для игр, где Sustain — переключатель).",
    g_human: "Человечность", amount: "Сила", human_tip: "0% — ровно, как робот. 20–40% — живой пианист. 70%+ — свободно, с рубато.",
    g_fine: "Тонкая настройка", fine_tip: "100% — как задумано, 0% — выключить часть, 200% — вдвое сильнее.",
    h_timing: "Неровность ритма", h_roll: "Раскат аккордов", h_drift: "Дыхание темпа", h_velocity: "Динамика (MidiConnect)",
    g_net: "Сетевой режим", net_on: "Включить", net_tip: "Если другие игроки слышат дыры: сервер Roblox режет плотный поток нот. Режим убирает средние голоса, а мелодию и бас оставляет.",
    g_limits: "Лимиты", net_chord: "Нот в аккорде", net_nps: "Нот в секунду",
    stat_dropped: "Убрано нот", stat_retrig: "Перенажатий клавиш",
    tr_all: "Все", tr_piano: "Только пианино", tr_invert: "Инвертировать", auto_drums: "Глушить барабаны", no_song_tracks: "Загрузи песню, чтобы увидеть дорожки",
    // live
    g_device: "Устройство", live_on: "Играть с пианино", live_tip: "USB-пианино видно сразу. Bluetooth: MIDIberry → loopMIDI, затем выбери порт loopMIDI.",
    no_devices: "Устройства не найдены", live_failed: "Не удалось открыть {0} — его занимает другая программа?",
    g_params: "Параметры", channel: "Канал", all_channels: "Все", live_transpose: "Сдвиг, полутоны", live_pedal: "Педаль пианино → педаль в игре",
    live_nps: "{0} нот/с",
    // settings
    g_window: "Окно", on_top: "Поверх всех окон", keep_focus: "Не забирать фокус у Roblox",
    follow: "Привязать к окну Roblox", follow_tip: "Сворачивается и разворачивается вместе с игрой, а поверх висит только над Roblox — не над браузером и другими программами.",
    keep_focus_tip: "Пока играет музыка и Roblox на переднем плане, клики по окну не отбирают у него фокус.",
    opacity: "Прозрачность", language: "Язык",
    g_accent: "Акцентный цвет", accent_tip: "Кружок по кругу — оттенок и насыщенность, полоска — яркость.",
    g_theme: "Тема фона", th_auto: "Под цвет", th_midnight: "Полночь", th_graphite: "Графит", th_oled: "OLED", th_ocean: "Океан", th_plum: "Слива", th_forest: "Лес",
    g_shape: "Форма и движение", radius: "Скругление", font: "Размер текста", animations: "Плавные анимации",
    g_vis: "Визуализатор", vis_style: "Стиль", v_fall: "Падение", v_ribbon: "Лента", vis_colors: "Цвета нот",
    vc_tracks: "По дорожкам", vc_accent: "Акцент", vc_rainbow: "Радуга", vis_window: "Видно вперёд", vis_glow: "Свечение", key_labels: "Подписи клавиш",
    g_library: "Библиотека", change: "Изменить", txt_bpm: "BPM для .txt", txt_bpm_tip: "Темп для .txt нот без строки #META.",
    g_hotkeys: "Горячие клавиши", hk_tip: "Нажми на кнопку, потом новое сочетание: F1–F24, Insert, Home, End, PageUp/Down, Pause с Ctrl/Alt/Shift. Esc — отмена.",
    hk_play_l: "Играть / пауза", hk_back_l: "Назад 10 с", hk_forward_l: "Вперёд 10 с", hk_stop_l: "Стоп, в начало", hk_next_l: "Следующая песня",
    hk_press: "Нажми клавишу…", hk_reset: "По умолчанию", hk_saved: "Горячие клавиши сохранены", hk_failed: "Не удалось занять {0} — его держит другая программа",
    zoom: "Масштаб",
    // sheet modal
    sheet_title: "Новые ноты", sheet_help: "Скопируй буквенные ноты с virtualpiano.net или sheetmusicgo и вставь в поле ниже.",
    sheet_name: "Название", sheet_name_ph: "Например: Megalovania", sheet_notes: "Ноты",
    sheet_ph: "[oh] d a h d a h d\n[yg] d p g d p g d\n\nt y u — по очереди · tyu — быстро · [tu] — аккорд · | — пауза",
    sheet_stats: "Нот: {0} · длина {1}", sheet_empty: "Вставь ноты, чтобы сохранить", sheet_none: "Не нашёл нот — это точно буквенные ноты?",
    cancel: "Отмена", save: "Сохранить", drop: "Отпусти, чтобы добавить в библиотеку",
    pedal_word_file: "из файла", pedal_word_auto: "умная", pedal_word_off: "выкл", pedal_word_always: "всегда",
    m_play: "Играть сейчас", m_next: "Следующей", m_queue: "В очередь", m_fav: "В избранное", m_unfav: "Убрать из избранного",
    m_reveal: "Показать в папке", m_delete: "Удалить файл", m_top: "Наверх", m_remove: "Убрать из очереди",
    m_rename: "Переименовать", renamed: "Переименовано: {0}", rename_exists: "Файл с таким именем уже есть", rename_failed: "Не удалось переименовать: {0}",
  },
  en: {
    nav_library: "Library", nav_visualizer: "Visualizer", nav_playback: "Sound", nav_live: "Piano", nav_settings: "Settings",
    compact: "Compact mode", compact_exit: "Full mode",
    nothing: "Nothing loaded", pick_song: "Pick a song in the library or drop a file into the window",
    meta: "{0} notes · {1} tracks · {2} BPM · {3} · pedal: {4}",
    roblox_on: "Roblox focused", roblox_off: "Waiting for Roblox", any_window: "Any window",
    tempo: "Tempo", key: "Key", reset_tip: "Click to reset",
    tip_prev: "Previous / restart", tip_stop: "Stop", tip_next: "Next",
    lib_midi: "MIDI", lib_txt: "TXT", lib_fav: "★", search: "Search…",
    open_folder: "Folder", refresh: "Refresh", paste_sheet: "Sheet", swipe_hint: "Swipe → delete · ← favorite",
    empty_lib: "Nothing here yet. Drop .mid or .txt files into the window", empty_txt: "No sheets yet. Press “+ Sheet” or drop a .txt",
    empty_fav: "Swipe a song left and it shows up here",
    queue: "Queue", clear: "Clear", queue_empty: "Empty. Click a song while playing to queue it",
    shuffle: "Shuffle", loop_off: "Repeat", loop_one: "One", loop_all: "All", autonext: "Auto",
    shuffle_tip: "Pick the next queued song at random", loop_tip: "Repeat: off → one → all", autonext_tip: "Go to the next queued song automatically",
    added_queue: "Queued: {0}", loaded: "Loaded: {0}", load_failed: "Could not open: {0}",
    new_songs: "New songs: {0}", new_badge: "NEW",
    folder_tip: "Open the library folder. The list updates by itself: drop files there and they appear.",
    g_about: "About", made_by: "Made by", gh_repo: "GitHub page", gh_releases: "Get the latest version", logo_tip: "Nocturne · by @{0}",
    credits_line: "© 2026 krayzq. Free; the source is open to read, but copying and modified versions are not allowed (PolyForm Strict 1.0.0). Preview piano: Salamander Grand Piano by Alexander Holm (CC BY 3.0).",
    pv_tip: "Listen to a preview (your speakers only, nothing goes to the game)", pv_close: "Close preview",
    pv_volume: "Preview volume", pv_volume_tip: "Loudness of the listen button in the song list. You can also change it right in the song's row (mouse wheel works too).",
    pv_sound: "Preview sound", pv_grand: "Grand piano (Yamaha C5)", pv_epiano: "Electric piano",
    pv_sound_tip: "Grand: recordings of a real Yamaha C5 concert grand (Salamander Grand Piano by Alexander Holm, CC BY 3.0), built into the app.",
    pv_rec_failed: "Couldn't load the piano recordings ({0}), using the synth",
    wait_roblox: "Ready — switch to Roblox and it starts (or press {0} in game)", pick_first: "Pick a song first",
    deleted: "“{0}” moved to the Recycle Bin", undo: "Undo", restored: "Restored", delete_failed: "Could not delete {0}",
    fav_added: "★ “{0}” added to favorites", fav_removed: "“{0}” removed from favorites",
    hk_play: "play / pause", hk_stop: "to start", hk_next: "next track",
    t_output: "Output", t_pedal: "Pedal", t_human: "Humanize", t_net: "Network", t_tracks: "Tracks",
    g_mode: "Output mode", mode_keys: "Keys", mode_mc: "MidiConnect",
    mode_tip: "Keys works with any letter piano. MidiConnect is for Piano Rooms / Visual Pianos: velocity, 88 keys, real pedal.",
    g_keys: "Keyboard", keys88: "88 keys (Ctrl for outer octaves)", keys88_tip: "Turn on if the game piano has 88 keys.",
    fold: "Fold out-of-range notes", fold_tip: "Notes outside the game keyboard move by octaves instead of being skipped.",
    game_only: "Roblox window only", game_only_tip: "Keys only go to Roblox. Tab out and playback pauses with every key released.",
    batch: "Chord batching", batch_tip: "Chord notes within this window are sent together. 2–4 ms is usually best.",
    retrig: "Re-press gap", retrig_tip: "When a note needs a key that is still held, the app lifts it and presses again after this gap. Roblox reads keys once per frame — 20–30 ms is safe.",
    min_hold: "Minimum key hold", min_hold_tip: "Keys stay down at least this long from the real press, or the game may miss the note. 25–40 ms is safe.",
    g_curve: "Velocity curve", curve_tip: "MidiConnect and live piano only: how velocity maps to in-game loudness.",
    c_linear: "Linear", c_soft: "Softer", c_hard: "Harder", c_fixed: "Fixed", c_custom: "Custom",
    curve_hint: "Drag points · double-click to add · right-click to remove", reset: "Reset",
    g_pedal: "Pedal", pedal_mode: "Mode", pedal_tip: "If the game has its own Sustain button, turn it off and let the app drive the pedal.",
    pm_adaptive: "Adaptive", pm_auto: "Smart (AI)", pm_file: "From file", pm_always: "Always", pm_off: "Off",
    pm_tip: "Adaptive uses the file's pedal when present, otherwise the smart pedal plays it like a pianist.",
    clarity: "Clarity", clarity_tip: "Left: more ring. Right: drier and cleaner.",
    g_pedal_key: "Control", pedal_key: "In-game key", pedal_style: "Style", ps_hold: "Hold", ps_tap: "Tap",
    ps_tip: "Hold keeps the key down while the pedal is down. Tap taps it on each change (for toggle-style Sustain).",
    g_human: "Human feel", amount: "Amount", human_tip: "0% is robotic. 20–40% sounds like a pianist. 70%+ is loose with rubato.",
    g_fine: "Fine tuning", fine_tip: "100% is the default, 0% turns that part off, 200% doubles it.",
    h_timing: "Timing looseness", h_roll: "Chord roll", h_drift: "Tempo breathing", h_velocity: "Dynamics (MidiConnect)",
    g_net: "Network safe mode", net_on: "Enable", net_tip: "If others hear holes, the Roblox server drops dense notes. This thins inner voices and keeps melody and bass.",
    g_limits: "Limits", net_chord: "Notes per chord", net_nps: "Notes per second",
    stat_dropped: "Notes thinned", stat_retrig: "Key re-presses",
    tr_all: "All", tr_piano: "Piano only", tr_invert: "Invert", auto_drums: "Auto-mute drums", no_song_tracks: "Load a song to see its tracks",
    g_device: "Device", live_on: "Play from piano", live_tip: "USB pianos show up directly. Bluetooth: MIDIberry → loopMIDI, then pick the loopMIDI port.",
    no_devices: "No devices found", live_failed: "Could not open {0} — is another app using it?",
    g_params: "Options", channel: "Channel", all_channels: "All", live_transpose: "Transpose, semitones", live_pedal: "Piano pedal → game pedal",
    live_nps: "{0} notes/s",
    g_window: "Window", on_top: "Always on top", keep_focus: "Don't steal focus from Roblox",
    follow: "Follow the Roblox window", follow_tip: "Minimizes and restores together with the game, and stays on top only over Roblox, not over your browser or other apps.",
    keep_focus_tip: "While music plays and Roblox is in front, clicking the app keeps Roblox focused.",
    opacity: "Opacity", language: "Language",
    g_accent: "Accent color", accent_tip: "Drag around the wheel for hue and saturation, the bar for brightness.",
    g_theme: "Background", th_auto: "Tinted", th_midnight: "Midnight", th_graphite: "Graphite", th_oled: "OLED", th_ocean: "Ocean", th_plum: "Plum", th_forest: "Forest",
    g_shape: "Shape & motion", radius: "Corner radius", font: "Text size", animations: "Smooth animations",
    g_vis: "Visualizer", vis_style: "Style", v_fall: "Falling", v_ribbon: "Ribbon", vis_colors: "Note colors",
    vc_tracks: "By track", vc_accent: "Accent", vc_rainbow: "Rainbow", vis_window: "Seconds ahead", vis_glow: "Glow", key_labels: "Key labels",
    g_library: "Library", change: "Change", txt_bpm: "BPM for .txt", txt_bpm_tip: "Tempo for .txt sheets without a #META line.",
    g_hotkeys: "Hotkeys", hk_tip: "Click a key, then press a new combo: F1–F24, Insert, Home, End, PageUp/Down, Pause with Ctrl/Alt/Shift. Esc cancels.",
    hk_play_l: "Play / pause", hk_back_l: "Back 10 s", hk_forward_l: "Forward 10 s", hk_stop_l: "Stop, to start", hk_next_l: "Next song",
    hk_press: "Press a key…", hk_reset: "Defaults", hk_saved: "Hotkeys saved", hk_failed: "Could not grab {0} — another app holds it",
    zoom: "Zoom",
    sheet_title: "New sheet", sheet_help: "Copy letter notes from virtualpiano.net or sheetmusicgo and paste them below.",
    sheet_name: "Name", sheet_name_ph: "e.g. Megalovania", sheet_notes: "Notes",
    sheet_ph: "[oh] d a h d a h d\n[yg] d p g d p g d\n\nt y u — one by one · tyu — fast · [tu] — chord · | — rest",
    sheet_stats: "{0} notes · {1} long", sheet_empty: "Paste notes to save", sheet_none: "No notes found: are these letter notes?",
    cancel: "Cancel", save: "Save", drop: "Drop to add to your library",
    pedal_word_file: "file", pedal_word_auto: "smart", pedal_word_off: "off", pedal_word_always: "always",
    m_play: "Play now", m_next: "Play next", m_queue: "Add to queue", m_fav: "Add to favorites", m_unfav: "Remove from favorites",
    m_reveal: "Show in folder", m_delete: "Delete file", m_top: "Move to top", m_remove: "Remove from queue",
    m_rename: "Rename", renamed: "Renamed: {0}", rename_exists: "A file with that name already exists", rename_failed: "Could not rename: {0}",
  },
};
let LANG = "ru";
const t = (k, ...a) => String(I18N[LANG][k] ?? I18N.en[k] ?? k).replace(/\{(\d)\}/g, (_, i) => a[i] ?? "");

// ====================================================================== state
let S = {};                 // settings (mirrors Rust)
let song = null;            // SongInfo of the loaded song
let tick = { pos: 0, dur: 0, playing: false, gated: false, tempo: 1, roblox: false, active: [], pedal: false, nps: 0 };
let tickAt = performance.now();
let libTab = "midi", libEntries = [], selPath = null;
let queue = [], history = [];
let pending = null;         // pending delete {path, timer}
let seeking = false;

const $ = (s, r = document) => r.querySelector(s);
// Author credits: Settings → About, the logo tooltip and the GitHub links.
const AUTHOR = "krayzq", AUTHOR_URL = `https://github.com/${AUTHOR}`, REPO_URL = `${AUTHOR_URL}/nocturne`;
let APP_VERSION = "1.0.0";
const openUrl = (url) => invoke("open_url", { url }).catch(() => {});
const fmtTime = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const baseName = (p) => p.split(/[\\/]/).pop().replace(/\.[^.]+$/, "");

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const ICON = {
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>',
  repeat1: '<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3M11 10h1v4"/>',
  skip: '<path d="m5 4 10 8-10 8V4zM19 5v14"/>', undo: '<path d="M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  up: '<path d="m18 15-6-6-6 6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pplay: '<path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l10.6-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z"/>',
  ppause: '<rect x="6" y="5" width="4.2" height="14" rx="1.3"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.3"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  vol0: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
};
const icon = (name, cls = "i") => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("class", cls); s.setAttribute("viewBox", "0 0 24 24"); s.innerHTML = ICON[name]; return s; };

// =================================================================== toasts
let toastTimer = 0;
function toast(msg, ms = 4000, undo = null) {
  const m = $("#toastMsg"), u = $("#undoBtn");
  m.classList.add("hide");
  setTimeout(() => { m.textContent = msg; m.classList.remove("hide"); }, 120);
  u.style.display = undo ? "" : "none";
  u.textContent = "";
  if (undo) { u.append(icon("undo"), t("undo")); u.onclick = () => { undo(); u.style.display = "none"; }; }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { m.classList.add("hide"); u.style.display = "none"; }, ms);
}

// ================================================================== tooltip
const tip = $("#tooltip");
document.addEventListener("mouseover", (e) => {
  const tgt = e.target.closest("[data-tip],[data-tip-key]");
  if (!tgt) return;
  tip.textContent = tgt.dataset.tip || t(tgt.dataset.tipKey);
  const r = tgt.getBoundingClientRect();
  tip.classList.add("show");
  const w = tip.offsetWidth, h = tip.offsetHeight;
  let x = r.right + 10, y = r.top + r.height / 2 - h / 2;
  if (x + w > innerWidth - 8) { x = Math.max(8, r.left + r.width / 2 - w / 2); y = r.top - h - 10; if (y < 8) y = r.bottom + 10; }
  tip.style.left = `${x}px`; tip.style.top = `${Math.max(8, y)}px`;
});
document.addEventListener("mouseout", (e) => { if (e.target.closest("[data-tip],[data-tip-key]")) tip.classList.remove("show"); });

// ================================================================== theming
const PALETTES = {
  midnight: ["#0E1014", "#14171E", "#1A1E27", "#222734", "#262B37"],
  graphite: ["#111111", "#171717", "#1E1E1E", "#272727", "#303030"],
  oled: ["#000000", "#07080A", "#0E1013", "#171A1F", "#1F2329"],
  ocean: ["#08111F", "#0D182A", "#132136", "#1A2B45", "#223550"],
  plum: ["#110D17", "#181220", "#20182B", "#2A2038", "#342946"],
  forest: ["#0A110E", "#0F1814", "#15201B", "#1C2A23", "#24352C"],
};
const THEMES = ["auto", "midnight", "graphite", "oled", "ocean", "plum", "forest"];
const ACCENTS = ["#8B7CF6", "#5EA8FF", "#2DD4BF", "#F472B6", "#F59E0B", "#EF4444", "#A3E635", "#E5E7EB"];

function hexToRgb(h) { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(r, g, b) { return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join(""); }
function rgbToHsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; if (h < 0) h += 1; } return [h, mx ? d / mx : 0, mx]; }
function hsvToRgb(h, s, v) { const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), u = v * (1 - (1 - f) * s); const [r, g, b] = [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][((i % 6) + 6) % 6]; return [r * 255, g * 255, b * 255]; }
const lum = (hex) => { const [r, g, b] = hexToRgb(hex); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
function paletteOf(name, accent) {
  if (name !== "auto") return PALETTES[name] || PALETTES.midnight;
  const [h, s] = rgbToHsv(...hexToRgb(accent)); const sat = Math.min(0.45, s * 0.5);
  return [0.055, 0.08, 0.105, 0.135, 0.165].map((v) => rgbToHex(...hsvToRgb(h, sat, v)));
}
function applyTheme() {
  const r = document.documentElement.style, [bg, panel, card, hi, border] = paletteOf(S.theme_name, S.accent), [ar, ag, ab] = hexToRgb(S.accent);
  r.setProperty("--bg", bg); r.setProperty("--panel", panel); r.setProperty("--card", card); r.setProperty("--card-hi", hi); r.setProperty("--border", border);
  r.setProperty("--accent", S.accent); r.setProperty("--accent-soft", `rgba(${ar},${ag},${ab},.18)`);
  r.setProperty("--on-accent", lum(S.accent) > 0.55 ? "#0B0B10" : "#FFFFFF");
  r.setProperty("--knob-on", lum(S.accent) > 0.75 ? bg : "#FFFFFF");
  r.setProperty("--r", `${S.radius}px`); r.setProperty("--r-sm", `${Math.max(4, Math.round(S.radius * 0.7))}px`);
  r.setProperty("--fs", `${14 * S.font_scale / 100}px`);
  document.documentElement.classList.toggle("no-anim", !S.animations);
  document.querySelectorAll(".seg").forEach((s) => s._place && s._place(true));
  kbdDirty = true;
}

// ================================================================= settings
async function set(key, value) {
  S[key] = value;
  try { await invoke("set_setting", { key, value }); } catch (e) { toast(String(e)); }
}

// ============================================================ UI builders
function card(title, tipText) {
  const body = el("div", { class: "rows" });
  const root = el("div", { class: "card" }, el("div", { class: "card-title" }, title, tipText ? el("span", { class: "info", "data-tip": tipText }) : null), body);
  return { root, body };
}
function labelWithTip(text, tipText) { return el("span", { class: "label" }, text, tipText ? el("span", { class: "info", "data-tip": tipText }) : null); }

function toggle(key, text, tipText, after) {
  const input = el("input", { type: "checkbox" }); input.checked = !!S[key];
  input.addEventListener("change", () => { set(key, input.checked); after && after(input.checked); });
  const sw = el("label", { class: "switch" }, input, el("span", { class: "track" }, el("span", { class: "knob", html: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>' })));
  const row = el("div", { class: "row" }, sw, labelWithTip(text, tipText));
  row.querySelector(".label").addEventListener("click", (e) => { if (!e.target.classList.contains("info")) { input.checked = !input.checked; input.dispatchEvent(new Event("change")); } });
  row.querySelector(".label").style.cursor = "pointer";
  row.input = input;
  return row;
}

function slider(key, text, { min, max, step = 1, scale = 1, suffix = "", tipText, after, fmt } = {}) {
  const input = el("input", { type: "range", min, max, step });
  const val = el("span", { class: "val" });
  const show = () => { const v = +input.value; input.style.setProperty("--p", `${((v - min) / (max - min)) * 100}%`); val.textContent = fmt ? fmt(v) : `${v}${suffix}`; };
  input.value = Math.round((S[key] ?? 0) * scale / step) * step;
  show();
  let tm = 0;
  input.addEventListener("input", () => { show(); clearTimeout(tm); tm = setTimeout(() => { set(key, +input.value / scale); after && after(+input.value / scale); }, 30); });
  const field = el("div", { class: "field" }, text ? labelWithTip(text, tipText) : null, el("div", { class: "slider" }, input, val));
  field.input = input; field.refresh = () => { input.value = Math.round((S[key] ?? 0) * scale / step) * step; show(); };
  return field;
}

function select(key, text, options, tipText, after) {
  const s = el("select", { class: "input" }, options.map(([v, l]) => el("option", { value: v }, l)));
  s.value = String(S[key]);
  s.addEventListener("change", () => { const v = typeof S[key] === "number" ? +s.value : s.value; set(key, v); after && after(v); });
  const row = el("div", { class: "row" }, labelWithTip(text, tipText), s);
  row.select = s;
  return row;
}

function segmented(options, current, onChange) {
  const pill = el("div", { class: "pill-bg" });
  const root = el("div", { class: "seg" }, pill);
  const btns = options.map(([v, l]) => {
    const b = el("button", { type: "button" }, l);
    b.addEventListener("click", () => { if (root.value !== v) { root.set(v); onChange(v); } });
    root.append(b); b._v = v; return b;
  });
  root._place = (instant) => {
    const b = btns.find((x) => x._v === root.value);
    btns.forEach((x) => x.classList.toggle("on", x === b));
    if (!b || !b.offsetWidth) { pill.style.opacity = b ? "1" : "0"; return; }
    if (instant) pill.style.transition = "none";
    pill.style.opacity = "1"; pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft}px)`;
    if (instant) { pill.offsetWidth; pill.style.transition = ""; }
  };
  root.set = (v) => { root.value = v; root._place(false); };
  root.value = current;
  new ResizeObserver(() => root._place(true)).observe(root);
  return root;
}

// ============================================================== navigation
let page = "library";
function showPage(p) {
  page = p;
  // The keyboard only lives on the visualizer page (and in compact mode), so the
  // other pages get the whole height for their content.
  document.body.classList.forEach((c) => c.startsWith("on-") && document.body.classList.remove(c));
  document.body.classList.add(`on-${p}`);
  kbdDirty = true;
  document.querySelectorAll(".nav-btn[data-page]").forEach((b) => b.classList.toggle("active", b.dataset.page === p));
  document.querySelectorAll(".page").forEach((pg) => pg.classList.toggle("active", pg.id === `page-${p}`));
  requestAnimationFrame(() => document.querySelectorAll(`#page-${p} .seg`).forEach((s) => s._place(true)));
}
document.querySelectorAll(".nav-btn[data-page]").forEach((b) => b.addEventListener("click", () => showPage(b.dataset.page)));

// ================================================================= library
function buildLibrary() {
  const pg = $("#page-library");
  const tabs = segmented([["midi", t("lib_midi")], ["txt", t("lib_txt")], ["fav", t("lib_fav")]], libTab, (v) => { libTab = v; refreshLibrary(); updateFoot(); });
  const search = el("input", { class: "input", placeholder: t("search") });
  search.addEventListener("input", () => filterLibrary(search.value));
  const list = el("div", { class: "list", id: "libList" });
  const paste = el("button", { class: "btn ghost", onclick: openSheetModal }, icon("plus"), t("paste_sheet"));
  const foot = el("div", { class: "lib-foot" },
    el("button", { class: "btn ghost", "data-tip-key": "folder_tip", onclick: () => invoke("open_folder", { kind: libTab === "txt" ? "txt" : "midi" }) }, icon("folder"), t("open_folder")),
    paste, el("span", { style: "flex:1" }), el("span", { class: "hint" }, t("swipe_hint")));
  function updateFoot() { paste.style.display = libTab === "txt" ? "" : "none"; }
  updateFoot();
  const left = el("div", { class: "card" }, el("div", { class: "lib-tools" }, tabs, el("div", { class: "search" }, icon("search"), search)), list, foot);

  const qList = el("div", { class: "list", id: "queueList" });
  const qCount = el("span", { class: "badge", id: "queueCount" }, "0");
  const loopBtn = el("button", { class: "btn", "data-tip-key": "loop_tip" });
  const shuffleBtn = el("button", { class: "btn" + (S.shuffle ? " on" : ""), "data-tip-key": "shuffle_tip" }, icon("shuffle"), t("shuffle"));
  const autoBtn = el("button", { class: "btn" + (S.autoplay_next ? " on" : ""), "data-tip-key": "autonext_tip" }, icon("skip"), t("autonext"));
  shuffleBtn.onclick = () => { set("shuffle", !S.shuffle); shuffleBtn.classList.toggle("on", S.shuffle); };
  autoBtn.onclick = () => { set("autoplay_next", !S.autoplay_next); autoBtn.classList.toggle("on", S.autoplay_next); };
  const paintLoop = () => { loopBtn.textContent = ""; loopBtn.append(icon(S.loop_mode === "one" ? "repeat1" : "repeat"), t(`loop_${S.loop_mode}`)); loopBtn.classList.toggle("on", S.loop_mode !== "off"); };
  loopBtn.onclick = () => { const o = ["off", "one", "all"]; set("loop_mode", o[(o.indexOf(S.loop_mode) + 1) % 3]); paintLoop(); };
  paintLoop();
  const right = el("div", { class: "card" },
    el("div", { class: "card-title" }, t("queue"), qCount, el("span", { style: "flex:1" }), el("button", { class: "btn ghost", style: "height:26px;letter-spacing:0;text-transform:none;font-weight:400", onclick: () => { queue = []; renderQueue(); } }, t("clear"))),
    qList, el("div", { class: "queue-ctl" }, shuffleBtn, loopBtn, autoBtn));
  pg.append(el("div", { class: "lib" }, left, right));
  renderQueue();
}

// Songs that showed up since the last look at a tab glow for a few seconds.
const knownPaths = {};          // tab -> Set of paths seen last time
const freshAt = new Map();      // path -> when it was first noticed (ms)
const FRESH_MS = 8000;
async function refreshLibrary({ markNew = true } = {}) {
  libEntries = await invoke("library", { tab: libTab });
  if (pending) libEntries = libEntries.filter((e) => e.path !== pending.path);
  const prev = knownPaths[libTab], now = performance.now();
  let added = 0;
  if (prev && markNew) for (const e of libEntries) if (!prev.has(e.path)) { freshAt.set(e.path, now); added++; }
  knownPaths[libTab] = new Set(libEntries.map((e) => e.path));
  renderLibrary();
  if (added) {
    toast(t("new_songs", added));
    document.querySelector("#libList .item.fresh")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

function filterLibrary(q) {
  q = q.trim().toLowerCase();
  document.querySelectorAll("#libList .item").forEach((it) => { it.style.display = !q || it._entry.name.toLowerCase().includes(q) ? "" : "none"; });
}

function emptyState(text) { return el("div", { class: "empty" }, icon("music"), text); }

/* The library folder is watched by the app: songs added, renamed or deleted there
   (by you in Explorer, a download, anything) show up by themselves. A refresh waits
   while you're in the middle of something on the list: renaming, dragging, a menu. */
let libAutoTimer = 0, rowGesture = false;
function autoRefreshLibrary() {
  clearTimeout(libAutoTimer);
  if (rowGesture || ctxMenu || document.querySelector("#libList .rename")) { libAutoTimer = setTimeout(autoRefreshLibrary, 700); return; }
  refreshLibrary();
}
addEventListener("focus", () => autoRefreshLibrary()); // backup for folders Windows can't watch (some network drives)

function renderLibrary() {
  const list = $("#libList"), scroll = list.scrollTop;
  list.textContent = "";
  if (!libEntries.length) { list.append(emptyState(t(libTab === "txt" ? "empty_txt" : libTab === "fav" ? "empty_fav" : "empty_lib"))); return; }
  for (const e of libEntries) {
    const face = el("div", { class: "face" }, e.fav ? icon("star", "i star") : null, el("span", { class: "name" }, e.name), libTab === "fav" ? el("span", { class: "kind" }, e.path.toLowerCase().endsWith(".txt") ? "TXT" : "MIDI") : null);
    const it = swipeItem(face, {
      right: { color: "#EF4444", icon: "trash", action: () => deleteEntry(it) },
      left: { color: "#F5B014", icon: "star", action: () => favEntry(it) },
      click: () => libraryClick(e),
      dbl: () => loadPath(e.path, false, true),
      menu: (ev, row) => libraryMenu(ev, row),
    });
    it._entry = e;
    it.classList.toggle("sel", e.path === selPath);
    it.classList.toggle("playing", song && e.path === song.path);
    const age = performance.now() - (freshAt.get(e.path) ?? -Infinity);
    if (age < FRESH_MS) {
      // re-renders (language switch, favorites) continue the animation instead of restarting it
      it.classList.add("fresh"); it.style.setProperty("--fd", `${-Math.round(age)}ms`);
      face.querySelector(".name").after(el("span", { class: "new-badge" }, t("new_badge")));
    } else freshAt.delete(e.path);
    face.append(pvVolCtl(), pvButton(e));
    pvDecorate(it);
    list.append(it);
  }
  filterLibrary($(".search input").value);
  list.scrollTop = scroll; // a refresh must not jump the list back to the top
  if (pv.path && !libEntries.some((e) => e.path === pv.path)) pvStop(); // its row is gone (other tab, deleted)
}

// ======================================================= keyboard focus
/* While music plays with Roblox in front, Nocturne deliberately doesn't take focus
   when clicked (so the game keeps receiving notes). Text fields need the keyboard,
   so clicking one hands the focus to Nocturne; clicking back into Roblox gives it
   back. Notes are never sent while Nocturne itself is in front. */
// Never trust document.hasFocus() here: in "don't take focus" mode the page can believe
// it is focused while Windows still sends every key to Roblox. Rust checks the real
// foreground window and only acts when Nocturne isn't already in front.
async function grabKeyboard() {
  try { return await invoke("focus_for_typing"); } catch (e) { return false; /* not in Tauri (mock) */ }
}
const TYPING_TARGET = 'input:not([type=range]):not([type=checkbox]), textarea, .hotkey-btn';
// Hovering a text field lifts "don't take focus" in advance, so the click itself
// activates the window: Windows always honours a real click, while focus taken
// programmatically can be refused. Leaving the field (without clicking) restores it.
let typingArmed = false;
function armTyping(on) {
  if (on === typingArmed) return;
  typingArmed = on;
  invoke("typing_arm", { on }).catch(() => {});
}
document.addEventListener("pointerover", (e) => armTyping(!!e.target.closest?.(TYPING_TARGET)), true);
document.documentElement.addEventListener("pointerleave", () => armTyping(false));
document.addEventListener("pointerdown", (e) => {
  const tgt = e.target.closest?.(TYPING_TARGET);
  if (tgt) grabKeyboard().then(() => { if (document.activeElement !== tgt) tgt.focus(); });
}, true);

// ============================================================ context menu
let ctxMenu = null;
function closeMenu() {
  if (!ctxMenu) return;
  const m = ctxMenu; ctxMenu = null;
  m.classList.add("closing"); setTimeout(() => m.remove(), 120);
}
/** items: [{label, icon, action, danger}] or "-" for a separator */
function openMenu(x, y, items) {
  closeMenu();
  const m = el("div", { class: "ctx" });
  for (const it of items) {
    if (it === "-") { m.append(el("div", { class: "ctx-sep" })); continue; }
    m.append(el("button", { class: "ctx-item" + (it.danger ? " danger" : ""), onclick: () => { closeMenu(); it.action(); } },
      it.icon ? icon(it.icon) : el("span", { class: "ctx-gap" }), it.label));
  }
  document.body.append(m);
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = `${Math.min(x, innerWidth - w - 8)}px`;
  m.style.top = `${y + h > innerHeight - 8 ? Math.max(8, y - h) : y}px`;
  ctxMenu = m;
}
document.addEventListener("pointerdown", (e) => { if (ctxMenu && !ctxMenu.contains(e.target)) closeMenu(); }, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
window.addEventListener("blur", closeMenu);
// No browser "Copy / Select all" menu anywhere except text fields.
document.addEventListener("contextmenu", (e) => { if (!e.target.closest("input, textarea")) e.preventDefault(); });

function libraryMenu(e, it) {
  const en = it._entry;
  openMenu(e.clientX, e.clientY, [
    { label: t("m_play"), icon: "play", action: () => loadPath(en.path, true, true) },
    { label: t("m_queue"), icon: "plus", action: () => enqueue(en.path) },
    { label: t(en.fav ? "m_unfav" : "m_fav"), icon: "star", action: () => favEntry(it) },
    "-",
    { label: t("m_rename"), icon: "edit", action: () => renameEntry(it) },
    { label: t("m_reveal"), icon: "folder", action: () => invoke("reveal", { path: en.path }) },
    "-",
    { label: t("m_delete"), icon: "trash", danger: true, action: () => deleteEntry(it) },
  ]);
}

/* Inline rename, like Explorer: Enter saves, Esc cancels, clicking away saves. */
function renameEntry(it) {
  const en = it._entry, nameEl = it.querySelector(".face .name");
  const input = el("input", { class: "input rename", value: en.name, spellcheck: "false" });
  nameEl.replaceWith(input);
  input.focus(); input.select();
  grabKeyboard().then(() => { input.focus(); input.select(); });
  let done = false;
  const finish = async (save) => {
    if (done) return; done = true;
    const val = input.value.trim();
    if (!save || !val || val === en.name) { input.replaceWith(nameEl); return; }
    try {
      const newPath = await invoke("rename_file", { path: en.path, name: val });
      const old = en.path;
      if (song && song.path === old) { song.path = newPath; song.title = baseName(newPath); updateHeader(); }
      queue.forEach((q) => { if (q.path === old) { q.path = newPath; q.name = baseName(newPath); } });
      if (selPath === old) selPath = newPath;
      S.favorites = S.favorites.map((p) => (p === old ? newPath : p));
      knownPaths[libTab]?.add(newPath); // a renamed song isn't a new one
      renderQueue(); await refreshLibrary();
      toast(t("renamed", baseName(newPath)));
    } catch (err) {
      input.replaceWith(nameEl);
      toast(String(err) === "exists" ? t("rename_exists") : t("rename_failed", String(err)));
    }
  };
  input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") finish(true); if (e.key === "Escape") finish(false); });
  input.addEventListener("blur", () => finish(true));
  input.addEventListener("pointerdown", (e) => e.stopPropagation());
  input.addEventListener("click", (e) => e.stopPropagation());
}

// ============================================================ song preview
/* Listen to a library song right inside Nocturne: a small Web Audio piano plays
   its notes through your speakers. Nothing goes to the game, and the loaded song
   and the player are left alone. One preview at a time; the row grows a little
   waveform you can click or drag to jump around. */
const pv = { path: null, data: null, token: null, playing: false, pos: 0, off: 0, t0: 0, next: 0, timer: 0, voices: [], scrub: null, dens: null, ctx: null };

function pvAudio() {
  if (pv.ctx) return pv.ctx;
  const ctx = new AudioContext({ latencyHint: "interactive" });
  const bus = ctx.createGain(), master = ctx.createGain(), comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 2.5; comp.attack.value = 0.012; comp.release.value = 0.25; // gentle: keep the hammer attacks
  // a small synthetic room: decaying stereo noise as the reverb impulse
  const len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  const rev = ctx.createConvolver(), wet = ctx.createGain();
  rev.buffer = ir; wet.gain.value = 0.2;
  // last stage: a fast, hard limiter so big chords at full volume never clip
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
  bus.connect(comp); bus.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(master); master.connect(lim); lim.connect(ctx.destination);
  Object.assign(pv, { ctx, bus, master });
  pvVolume();
  return ctx;
}
function pvVolume() { if (pv.master) pv.master.gain.setTargetAtTime(((S.preview_volume ?? 70) / 100) ** 1.5, pv.ctx.currentTime, 0.03); }

/* ---- Grand piano. Two sample banks, one tone every 3 keys (A0 … C8), played back
   pitch-shifted by at most one semitone:
   - "rec":   recordings of a real Yamaha C5 concert grand (Salamander Grand Piano by
              Alexander Holm, CC BY 3.0), shipped in ui/samples/salamander;
   - "model": tones modelled once in a background worker: 1-3 slightly detuned
              strings per key (slow beating), stretched partials from string
              stiffness, hammer-position spectrum, two-stage decay where high
              partials die first and bass rings longest, plus a soft hammer knock.
   The recording is the default; the model is the fallback if it can't load. */
const GRAND_SR = 32000, GRAND_ROOTS = Array.from({ length: 30 }, (_, i) => 21 + i * 3);
const UI_BASE = new URL(".", document.currentScript?.src || location.href);
const banks = { rec: { bufs: null, loading: null }, model: { bufs: null, loading: null } };
const NOTE_FILE = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];
/** Decode the recorded grand: mono, trimmed (9 s in the bass … 3 s at the top) with a soft fade, ~35 MB. */
async function loadRecorded() {
  const ctx = pvAudio(), bank = new Map();
  await Promise.all(GRAND_ROOTS.map(async (r) => {
    const res = await fetch(new URL(`samples/salamander/${NOTE_FILE[r % 12]}${Math.floor(r / 12) - 1}.mp3`, UI_BASE));
    if (!res.ok) throw new Error(`sample ${r}: HTTP ${res.status}`);
    const src = await ctx.decodeAudioData(await res.arrayBuffer()), sr = src.sampleRate;
    const n = Math.min(src.length, Math.floor((9 - ((r - 21) / 87) * 6) * sr)), fade = Math.min(n, Math.floor(0.25 * sr));
    const mono = new Float32Array(n), chans = [...Array(src.numberOfChannels)].map((_, c) => src.getChannelData(c));
    for (let i = 0; i < n; i++) { let s = 0; for (const ch of chans) s += ch[i]; mono[i] = s / chans.length; }
    for (let i = 0; i < fade; i++) mono[n - 1 - i] *= i / fade;
    // even out loudness between notes (the set's upper register was recorded much softer): match the first 0.3 s
    let e = 0; const head = Math.min(n, Math.floor(0.3 * sr));
    for (let i = 0; i < head; i++) e += mono[i] * mono[i];
    const gain = Math.min(8, 0.28 / Math.max(1e-6, Math.sqrt(e / head)));
    for (let i = 0; i < n; i++) mono[i] *= gain;
    const b = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 1 });
    b.copyToChannel(mono, 0); bank.set(r, b);
  }));
  return bank;
}
function pianoWorker() {
  const render = (r, sr) => {
    const f0 = 440 * 2 ** ((r - 69) / 12), x = (r - 21) / 87;           // 0 = lowest A … 1 = top C
    const N = Math.floor((7 - x * 4.6) * sr), out = new Float32Array(N);  // 7 s in the bass … 2.4 s at the top
    const B = 10 ** (-4.2 + x * 2.3);   // inharmonicity: partials run sharp, more so in the treble
    const T = 1.3 + 1.8 * (1 - x) ** 3; // base decay: the prompt sound falls ~3 dB/s in the bass, ~9 at C4, ~20 at C6
    const tilt = 0.7 + x * 0.7;         // treble tones are purer
    const strings = r < 32 ? 1 : r < 72 ? 2 : 3, detune = [0, 0.9, -0.7]; // cents
    const fmax = Math.min(sr * 0.45, 9000);
    let seed = r * 7919 + 17; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let s = 0; s < strings; s++) {
      const fs = f0 * 2 ** (detune[s] / 1200);
      for (let n = 1; n <= 64; n++) {
        const fn = n * fs * Math.sqrt(1 + B * n * n); if (fn > fmax) break;
        let a = (0.12 + Math.abs(Math.sin((Math.PI * n) / 8.3))) / n ** tilt / strings; // struck near 1/8 of the string
        if (n === 1 && x < 0.35) a *= 0.6 + x;                                        // weak bass fundamentals
        const t1 = T / (1 + fn / 450), w = (2 * Math.PI * fn) / sr, c = Math.cos(w), sn = Math.sin(w), ph = rnd() * 6.283;
        // two-stage decay: a quick "prompt" sound, then a quieter, long "aftersound"
        let px = Math.cos(ph), py = Math.sin(ph), e1 = a * 0.85, e2 = a * 0.15;
        const d1 = Math.exp(-1 / (t1 * sr)), d2 = Math.exp(-1 / (t1 * 4 * sr)), stop = a * 2e-4;
        for (let i = 0; i < N; i++) {
          const nx = px * c - py * sn; py = px * sn + py * c; px = nx;
          out[i] += (e1 + e2) * py; e1 *= d1; e2 *= d2;
          if ((i & 1023) === 0) { if (e1 + e2 < stop) break; const m = 1 / Math.hypot(px, py); px *= m; py *= m; }
        }
      }
    }
    let lp = 0; const k = Math.exp((-2 * Math.PI * Math.min(5000, f0 * 6)) / sr);   // hammer knock: short darkened noise
    for (let i = 0, hn = Math.floor(0.03 * sr); i < hn; i++) { lp = lp * k + (1 - k) * (rnd() * 2 - 1); out[i] += lp * 0.3 * Math.exp(-i / (0.006 * sr)); }
    const atk = Math.floor(0.002 * sr), fade = Math.floor(0.3 * sr);
    for (let i = 0; i < atk; i++) out[i] *= i / atk;
    for (let i = 0; i < fade; i++) out[N - 1 - i] *= i / fade;
    let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
    if (peak) for (let i = 0; i < N; i++) out[i] /= peak;
    return out;
  };
  onmessage = (e) => { for (const r of e.data.roots) { const d = render(r, e.data.sr); postMessage({ r, d }, [d.buffer]); } };
}
/** Model the grand once (≈0.5 s in a background worker, ~18 MB). */
function loadModel() {
  return new Promise((resolve, reject) => {
    const w = new Worker(URL.createObjectURL(new Blob([`(${pianoWorker})()`], { type: "text/javascript" })));
    const bank = new Map();
    w.onmessage = (e) => {
      const b = new AudioBuffer({ length: e.data.d.length, sampleRate: GRAND_SR, numberOfChannels: 1 });
      b.copyToChannel(e.data.d, 0); bank.set(e.data.r, b);
      if (bank.size === GRAND_ROOTS.length) { w.terminate(); resolve(bank); }
    };
    w.onerror = (e) => { w.terminate(); reject(e); };
    w.postMessage({ roots: GRAND_ROOTS, sr: GRAND_SR });
  });
}
function bankLoad(kind) {
  const b = banks[kind];
  if (b.bufs) return Promise.resolve(true);
  return (b.loading ??= (kind === "rec" ? loadRecorded() : loadModel())
    .then((bank) => { b.bufs = bank; return true; })
    .catch((e) => {
      console.warn(`piano bank "${kind}" unavailable:`, e);
      if (kind === "rec") toast(t("pv_rec_failed", String(e?.message || e)), 6000); // say so instead of silently sounding "electric"
      return false;
    }));
}
/** Get the piano the current profile needs ready. Falls back: recording → model → electric. */
async function pianoLoad() {
  if (S.preview_sound === "epiano") return true;
  if (S.preview_sound === "grand_model") return bankLoad("model");
  return (await bankLoad("rec")) || bankLoad("model");
}
function pianoBank() {
  if (S.preview_sound === "epiano") return null;
  if (S.preview_sound === "grand_model") return banks.model.bufs;
  return banks.rec.bufs || banks.model.bufs;
}
function grandVoice(bank, when, p, vel, len) {
  const ctx = pv.ctx, r = Math.max(21, Math.min(108, 21 + Math.round((p - 21) / 3) * 3)), buf = bank.get(r);
  const rate = 2 ** ((p - r) / 12), f = 440 * 2 ** ((p - 69) / 12), v = vel / 127;
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain(), pan = ctx.createStereoPanner();
  src.buffer = buf; src.playbackRate.value = rate;
  flt.type = "lowpass"; flt.Q.value = 0.3; flt.frequency.value = Math.min(18000, Math.max(900, f * (3 + 40 * v * v))); // soft = darker
  const amp = (0.1 + 0.9 * v ** 1.8) * 0.5 * (1 - 0.25 * Math.max(0, (p - 72) / 36));
  g.gain.setValueAtTime(amp, when);
  const natural = when + buf.duration / rate, end = when + Math.max(0.08, len);
  let stopAt = natural;
  if (p < 89 && end < natural) { g.gain.setTargetAtTime(0, end, p < 48 ? 0.12 : 0.07); stopAt = Math.min(natural, end + 0.7); } // dampers (the top keys have none)
  pan.pan.value = Math.max(-0.45, Math.min(0.45, (p - 64) / 70)); // bass left, treble right, as you sit at it
  src.connect(flt).connect(g).connect(pan).connect(pv.bus);
  src.start(when); src.stop(stopAt);
  return { p, g, oscs: [src], end: stopAt };
}
function pvVoice(when, p, vel, len) {
  const bank = pianoBank();
  return bank ? grandVoice(bank, when, p, vel, len) : epianoVoice(when, p, vel, len);
}

/** Electric-piano voice: bright attack, simple partials that darken and decay, damper on release. */
function epianoVoice(when, p, vel, len) {
  const ctx = pv.ctx, f = 440 * 2 ** ((p - 69) / 12), amp = 0.04 + (vel / 127) ** 1.6 * 0.2;
  const tau = Math.max(0.3, Math.min(2.4, 2.4 - (p - 36) * 0.035));
  const end = when + Math.min(Math.max(0.09, len), tau * 3.2), stopAt = end + 0.45;
  const g = ctx.createGain(), flt = ctx.createBiquadFilter();
  flt.type = "lowpass"; flt.Q.value = 0.4;
  flt.frequency.setValueAtTime(Math.min(16000, f * (4 + (vel / 127) * 10)), when);
  flt.frequency.setTargetAtTime(Math.max(f * 2, 500), when + 0.01, 0.3 + tau * 0.25);
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(amp, when + 0.004);
  g.gain.setTargetAtTime(amp * 0.4, when + 0.004, 0.07);
  g.gain.setTargetAtTime(0.0001, when + 0.12, tau);
  g.gain.setTargetAtTime(0, end, 0.07); // damper
  const oscs = [];
  for (const [h, type, a] of [[1, "triangle", 1], [2, "sine", 0.42], [3, "sine", 0.16], [4, "sine", 0.07]]) {
    if (f * h > 16000) break;
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = type; o.frequency.value = f * h * (1 + (h - 1) * 0.0008); // a touch of string inharmonicity
    og.gain.value = a; o.connect(og).connect(flt); o.start(when); o.stop(stopAt); oscs.push(o);
  }
  flt.connect(g).connect(pv.bus);
  return { p, g, oscs, end: stopAt };
}
function pvDamp(v, at) {
  try { v.g.gain.cancelScheduledValues(at); v.g.gain.setTargetAtTime(0, at, 0.025); } catch (e) { /* already gone */ }
  for (const o of v.oscs) try { o.stop(at + 0.15); } catch (e) { /* already stopped */ }
  v.end = Math.min(v.end, at + 0.15);
}
function pvSilence() { if (!pv.ctx) return; const now = pv.ctx.currentTime; for (const v of pv.voices) pvDamp(v, now); pv.voices = []; }
const pvNow = () => (pv.playing ? Math.min(pv.data.duration, pv.off + Math.max(0, pv.ctx.currentTime - pv.t0)) : pv.pos);

/** Lookahead scheduler: every 40 ms, book the notes of the next 0.3 s on the audio clock. */
function pvPump() {
  if (!pv.playing) return;
  const now = pv.ctx.currentTime, at = pv.off + (now - pv.t0), notes = pv.data.notes;
  while (pv.next < notes.length && notes[pv.next][0] < at + 0.3) {
    const [st, en, p, vel] = notes[pv.next++];
    if (st < at - 0.04) continue;
    const when = pv.t0 + (st - pv.off);
    for (const v of pv.voices) if (v.p === p && v.end > when) pvDamp(v, when); // re-strike the same key
    pv.voices.push(pvVoice(when, p, vel, en - st));
  }
  pv.voices = pv.voices.filter((v) => v.end > now);
  if (pv.voices.length > 56) for (const v of pv.voices.splice(0, pv.voices.length - 56)) pvDamp(v, now);
  if (at > pv.data.duration + 1) { pvStop(); }
}
function pvPlay() {
  const ctx = pvAudio(); if (ctx.state === "suspended") ctx.resume();
  if (pv.pos >= pv.data.duration - 0.05) pv.pos = 0;
  pv.off = pv.pos; pv.t0 = ctx.currentTime + 0.05;
  const n = pv.data.notes; let lo = 0, hi = n.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (n[m][0] < pv.off) lo = m + 1; else hi = m; }
  pv.next = lo; pv.playing = true;
  clearInterval(pv.timer); pv.timer = setInterval(pvPump, 40); pvPump(); pvSync();
}
function pvPause() { if (!pv.playing) return; pv.pos = pvNow(); pv.playing = false; clearInterval(pv.timer); pvSilence(); pvSync(); }
function pvSeek(sec) {
  if (!pv.data) return;
  const was = pv.playing; if (was) { pv.playing = false; clearInterval(pv.timer); pvSilence(); }
  pv.pos = Math.max(0, Math.min(pv.data.duration, sec));
  if (was) pvPlay(); else pvSync();
}
function pvStop() {
  pv.playing = false; clearInterval(pv.timer); pvSilence();
  Object.assign(pv, { path: null, data: null, token: null, pos: 0, scrub: null, dens: null });
  pvSync();
}
async function pvToggle(e) {
  if (pv.path === e.path) { if (pv.data) (pv.playing ? pvPause : pvPlay)(); return; }
  pvStop();
  const token = Symbol(); Object.assign(pv, { path: e.path, token });
  if (pvAudio().state === "suspended") pv.ctx.resume(); // start audio inside the click, where it's allowed to
  pvSync();
  try {
    const [d] = await Promise.all([invoke("preview", { path: e.path }), pianoLoad()]);
    if (pv.token !== token) return;
    pv.data = d; pvPlay();
  } catch (err) {
    if (pv.token === token) { pvStop(); toast(t("load_failed", `${e.name} (${err})`)); }
  }
}
document.addEventListener("visibilitychange", () => { if (document.hidden) pvPause(); }); // minimized: timers stall, so pause cleanly

let pvVolField = null; // the volume slider in Settings, kept in sync with the one in the row
/** Volume right in the previewing row: speaker = mute toggle, slider, mouse wheel = ±5 %. */
function pvVolCtl() {
  const input = el("input", { type: "range", min: 0, max: 100, step: 1 }), mute = el("button", { class: "pv-mute", "data-tip-key": "pv_volume" });
  const wrap = el("div", { class: "pv-vol slider" }, mute, input);
  let lastOn = S.preview_volume || 70, tm = 0, shown = null;
  wrap._paint = () => {
    const v = Math.round(S.preview_volume ?? 70);
    input.value = v; input.style.setProperty("--p", `${v}%`);
    if (shown !== !!v) { shown = !!v; mute.replaceChildren(icon(v ? "vol" : "vol0")); }
  };
  const apply = (v) => {
    v = Math.max(0, Math.min(100, Math.round(v))); if (v) lastOn = v;
    S.preview_volume = v; pvVolume();
    document.querySelectorAll(".pv-vol").forEach((w) => w._paint()); pvVolField?.refresh();
    clearTimeout(tm); tm = setTimeout(() => set("preview_volume", v), 200);
  };
  input.addEventListener("input", () => apply(+input.value));
  mute.addEventListener("click", () => apply(S.preview_volume ? 0 : lastOn));
  wrap.addEventListener("wheel", (ev) => { ev.preventDefault(); apply((S.preview_volume ?? 70) + (ev.deltaY < 0 ? 5 : -5)); }, { passive: false });
  for (const type of ["pointerdown", "click", "dblclick"]) wrap.addEventListener(type, (ev) => ev.stopPropagation()); // no swipe / row click
  wrap._paint();
  return wrap;
}
function pvButton(e) {
  const b = el("button", { class: "pv-btn", "data-tip-key": "pv_tip" }, icon("pplay", "i fill"));
  b.addEventListener("pointerenter", () => pianoLoad()); // warm the piano up before the click
  b.addEventListener("pointerdown", (ev) => ev.stopPropagation()); // no swipe / row click
  b.addEventListener("dblclick", (ev) => ev.stopPropagation());
  b.addEventListener("click", (ev) => { ev.stopPropagation(); pvToggle(e); });
  return b;
}
function pvStrip() {
  const wave = el("canvas", { class: "pv-wave" }), time = el("span", { class: "pv-time" });
  const close = el("button", { class: "pv-x", "data-tip-key": "pv_close" }, icon("x"));
  const at = (ev) => { const r = wave.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * (pv.data?.duration || 0); };
  wave.addEventListener("pointerdown", (ev) => {
    ev.stopPropagation(); if (!pv.data) return;
    wave.setPointerCapture(ev.pointerId); pv.scrub = at(ev);
  });
  wave.addEventListener("pointermove", (ev) => { if (pv.scrub != null) pv.scrub = at(ev); });
  const done = (ev) => { if (pv.scrub == null) return; const s = at(ev); pv.scrub = null; pvSeek(s); };
  wave.addEventListener("pointerup", done);
  wave.addEventListener("pointercancel", () => { pv.scrub = null; });
  wave.addEventListener("lostpointercapture", () => { if (pv.scrub != null) { const s = pv.scrub; pv.scrub = null; pvSeek(s); } }); // never stay stuck mid-scrub
  for (const x of [wave, close]) { x.addEventListener("click", (ev) => ev.stopPropagation()); x.addEventListener("dblclick", (ev) => ev.stopPropagation()); }
  close.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  close.addEventListener("click", () => pvStop());
  return el("div", { class: "pv-strip" }, wave, time, close);
}
/** Bring a library row in line with the preview state (button icon, expanded strip). */
function pvDecorate(it) {
  const on = it._entry?.path === pv.path, face = it.querySelector(".face"), btn = face.querySelector(".pv-btn");
  it.classList.toggle("previewing", on);
  it.classList.toggle("pv-loading", on && !pv.data);
  const playing = on && pv.playing;
  if (btn && btn._playing !== playing) { btn._playing = playing; btn.replaceChildren(icon(playing ? "ppause" : "pplay", "i fill")); }
  const strip = face.querySelector(".pv-strip:not(.closing)");
  if (on && !strip) face.append(pvStrip());
  if (!on && strip) { strip.classList.add("closing"); setTimeout(() => strip.remove(), 300); }
}
function pvSync() { document.querySelectorAll("#libList .item").forEach(pvDecorate); }

/** The row's mini waveform: note density, played part in accent, a glowing playhead. */
function drawPreview(now) {
  const c = document.querySelector("#libList .item.previewing .pv-wave"); if (!c || !c.clientWidth) return;
  const [ctx, W, H] = fitCanvas(c); ctx.clearRect(0, 0, W, H);
  const A = hexToRgb(S.accent), hot = tint(A, 0.5), cy = H / 2, bw = 2, n = Math.max(10, Math.floor(W / 3.5)), step = W / n;
  if (!pv.data) { // loading: a soft travelling pulse
    for (let i = 0; i < n; i++) { const h = 1.5 + 2.5 * (0.5 + 0.5 * Math.sin(now / 160 - i * 0.35)); ctx.fillStyle = "rgba(255,255,255,.16)"; rr(ctx, i * step + (step - bw) / 2, cy - h, bw, h * 2, 1); ctx.fill(); }
    return;
  }
  const dur = Math.max(0.001, pv.data.duration);
  if (!pv.dens || pv.dens.length !== n) {
    const cnt = new Float32Array(n), s = new Float32Array(n); let mx = 0;
    for (const nt of pv.data.notes) cnt[Math.min(n - 1, Math.floor((nt[0] / dur) * n))] += 1;
    for (let i = 0; i < n; i++) { s[i] = cnt[i] * 0.5 + (cnt[i - 1] || 0) * 0.25 + (cnt[i + 1] || 0) * 0.25; mx = Math.max(mx, s[i]); }
    for (let i = 0; i < n; i++) s[i] = mx ? Math.sqrt(s[i] / mx) : 0;
    pv.dens = s;
  }
  const pos = pv.scrub ?? pvNow(), px = (pos / dur) * W;
  const pg = ctx.createLinearGradient(0, 0, Math.max(1, px), 0); pg.addColorStop(0, rgba(A, 0.55)); pg.addColorStop(1, rgba(hot, 1));
  for (let i = 0; i < n; i++) {
    const x = i * step + (step - bw) / 2, mid = x + bw / 2, near = Math.max(0, 1 - Math.abs(mid - px) / 22);
    let h = 1.5 + pv.dens[i] * (H / 2 - 2);
    if (pv.playing && near) h *= 1 + near * 0.18 * (0.5 + 0.5 * Math.sin(now / 70 + i));
    ctx.fillStyle = mid <= px ? pg : "rgba(255,255,255,.16)";
    rr(ctx, x, cy - h, bw, h * 2, 1); ctx.fill();
  }
  ctx.globalCompositeOperation = "lighter";
  const r = pv.playing ? 9 : 6, g = ctx.createRadialGradient(px, cy, 0, px, cy, r);
  g.addColorStop(0, rgba(hot, pv.playing ? 0.75 : 0.4)); g.addColorStop(1, rgba(A, 0));
  ctx.fillStyle = g; ctx.fillRect(px - r, cy - r, r * 2, r * 2);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(Math.max(2.5, Math.min(W - 2.5, px)), cy, 2.5, 0, 6.283); ctx.fill();
  const tl = c.parentElement.querySelector(".pv-time"), txt = `${fmtTime(pos)} / ${fmtTime(dur)}`;
  if (tl.textContent !== txt) tl.textContent = txt;
}

/* iPhone-style swipe row: follows the pointer, springs back, reveals an action. */
function swipeItem(face, { right, left, click, dbl, menu, reorder }) {
  const under = el("div", { class: "under" }, icon(right.icon), left ? icon(left.icon) : el("span"));
  const it = el("div", { class: "item" }, under, face);
  let start = null, dx = 0, swiping = false, moved = false, drag = null;
  face.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; start = { x: e.clientX, y: e.clientY }; dx = 0; swiping = false; moved = false; rowGesture = true; });
  face.addEventListener("pointermove", (e) => {
    if (!start) return;
    const ddx = e.clientX - start.x, ddy = e.clientY - start.y;
    // vertical drag = reorder (queue only)
    if (reorder && !swiping && !drag && Math.abs(ddy) > 6 && Math.abs(ddy) > Math.abs(ddx)) drag = beginReorder(it, e);
    if (drag) { moved = true; drag.move(ddy); return; }
    if (!swiping && Math.abs(ddx) > 8 && Math.abs(ddx) > Math.abs(ddy) * 1.5) { swiping = true; face.setPointerCapture(e.pointerId); face.style.transition = "none"; }
    if (!swiping) return;
    moved = true;
    const w = it.offsetWidth, lim = w * 0.55;
    const raw = !left && ddx < 0 ? ddx * 0.15 : ddx; // no left action: only a tiny resistance
    dx = Math.abs(raw) < lim ? raw : Math.sign(raw) * (lim + (Math.abs(raw) - lim) * 0.25);
    if (!left && dx < 0) { face.style.transform = `translateX(${dx}px)`; return; }
    face.style.transform = `translateX(${dx}px)`;
    const p = Math.min(1, Math.abs(dx) / (w * 0.3)), side = dx > 0 ? right : left;
    under.style.opacity = String(Math.min(1, Math.abs(dx) / 30));
    under.style.background = side.color;
    under.style.filter = `saturate(${0.5 + p * 0.5}) brightness(${0.7 + p * 0.3})`;
    under.children[0].style.visibility = dx > 0 ? "visible" : "hidden";
    under.children[1].style.visibility = dx < 0 ? "visible" : "hidden";
    under.children[dx > 0 ? 0 : 1].style.transform = `scale(${p >= 1 ? 1.25 : 0.8 + p * 0.2})`;
  });
  const end = () => {
    rowGesture = false;
    if (!start) return;
    start = null;
    if (drag) { const d = drag; drag = null; d.drop(reorder); return; }
    if (!swiping) return;
    face.style.transition = "";
    const w = it.offsetWidth;
    if (dx > w * 0.3) { face.style.transition = "transform .22s var(--ease)"; face.style.transform = `translateX(${w + 20}px)`; setTimeout(right.action, 200); }
    else if (left && dx < -w * 0.3) { face.style.transform = "translateX(0)"; left.action(); setTimeout(() => { under.style.opacity = "0"; }, 350); }
    else { face.style.transform = "translateX(0)"; setTimeout(() => { under.style.opacity = "0"; }, 350); }
    swiping = false;
  };
  face.addEventListener("pointerup", end);
  face.addEventListener("pointercancel", end);
  face.addEventListener("click", () => { if (!moved) click && click(); moved = false; });
  face.addEventListener("dblclick", () => dbl && dbl());
  face.addEventListener("contextmenu", (e) => { if (menu) { e.preventDefault(); menu(e, it); } });
  return it;
}

/* Drag-to-reorder: the row lifts and follows the pointer, neighbours slide aside. */
function beginReorder(it, e) {
  const rows = [...it.parentElement.querySelectorAll(".item")];
  const from = rows.indexOf(it), step = it.offsetHeight + 2;
  it.querySelector(".face").setPointerCapture(e.pointerId);
  it.classList.add("lifting");
  let to = from;
  return {
    move(dy) {
      const minDy = -from * step, maxDy = (rows.length - 1 - from) * step;
      const y = Math.max(minDy - 8, Math.min(maxDy + 8, dy));
      it.style.transform = `translateY(${y}px)`;
      to = Math.max(0, Math.min(rows.length - 1, from + Math.round(y / step)));
      rows.forEach((r, i) => {
        if (r === it) return;
        const shift = from < to && i > from && i <= to ? -step : from > to && i >= to && i < from ? step : 0;
        r.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    },
    drop(cb) {
      it.classList.remove("lifting");
      it.style.transition = "transform .22s var(--ease)";
      it.style.transform = `translateY(${(to - from) * step}px)`;
      setTimeout(() => {
        rows.forEach((r) => { r.style.transform = ""; r.style.transition = ""; });
        if (to !== from) cb(from, to); else it.style.transform = "";
      }, 220);
    },
  };
}

function collapse(it, then) { it.style.height = `${it.offsetHeight}px`; it.offsetHeight; it.classList.add("removing"); setTimeout(() => { it.remove(); then && then(); }, 270); }

function libraryClick(e) {
  selPath = e.path;
  document.querySelectorAll("#libList .item").forEach((x) => x.classList.toggle("sel", x._entry === e));
  if (tick.playing) enqueue(e.path); else loadPath(e.path);
}

function commitPending() {
  if (!pending) return;
  const p = pending; pending = null; clearTimeout(p.timer);
  invoke("trash", { path: p.path }).then((ok) => { if (!ok) { toast(t("delete_failed", baseName(p.path))); refreshLibrary(); } });
}

function deleteEntry(it) {
  commitPending();
  const path = it._entry.path;
  if (pv.path === path) pvStop();
  queue = queue.filter((q) => q.path !== path); renderQueue();
  collapse(it, () => { if (!$("#libList .item")) renderLibrary(); });
  pending = { path, timer: setTimeout(commitPending, 6000) };
  toast(t("deleted", it._entry.name), 6000, () => { clearTimeout(pending?.timer); pending = null; refreshLibrary(); toast(t("restored")); });
}

async function favEntry(it) {
  const added = await invoke("toggle_fav", { path: it._entry.path });
  it._entry.fav = added;
  S.favorites = added ? [...S.favorites, it._entry.path] : S.favorites.filter((p) => p !== it._entry.path);
  toast(t(added ? "fav_added" : "fav_removed", it._entry.name));
  if (libTab === "fav" && !added) collapse(it); else {
    const face = it.querySelector(".face"), st = face.querySelector(".star");
    if (added && !st) face.prepend(icon("star", "i star")); else if (!added && st) st.remove();
  }
}

// ================================================================== queue
function enqueue(path, front = false) {
  const item = { path, name: baseName(path), id: Math.random() };
  front ? queue.unshift(item) : queue.push(item);
  renderQueue();
  toast(t("added_queue", item.name));
}
function renderQueue() {
  const list = $("#queueList"); if (!list) return;
  list.textContent = "";
  $("#queueCount").textContent = queue.length;
  if (!queue.length) { list.append(emptyState(t("queue_empty"))); return; }
  for (const q of queue) {
    const face = el("div", { class: "face" }, el("span", { class: "name" }, q.name));
    const it = swipeItem(face, {
      right: { color: "#EF4444", icon: "x", action: () => { queue = queue.filter((x) => x !== q); collapse(it, renderQueue); } },
      left: null,
      reorder: (from, to) => { const [m] = queue.splice(from, 1); queue.splice(to, 0, m); renderQueue(); },
      dbl: () => { queue = queue.filter((x) => x !== q); renderQueue(); loadPath(q.path, tick.playing, true); },
      menu: (ev) => openMenu(ev.clientX, ev.clientY, [
        { label: t("m_play"), icon: "play", action: () => { queue = queue.filter((x) => x !== q); renderQueue(); loadPath(q.path, true, true); } },
        { label: t("m_top"), icon: "up", action: () => { queue = [q, ...queue.filter((x) => x !== q)]; renderQueue(); } },
        "-",
        { label: t("m_remove"), icon: "x", danger: true, action: () => { queue = queue.filter((x) => x !== q); collapse(it, renderQueue); } },
      ]),
    });
    list.append(it);
  }
}
function popQueue() {
  if (!queue.length) return null;
  const i = S.shuffle ? Math.floor(Math.random() * queue.length) : 0;
  const [q] = queue.splice(i, 1); renderQueue(); return q.path;
}

// =============================================================== playback
function pedalWord() {
  if (!song) return "";
  const m = S.pedal_mode;
  if (m === "off") return t("pedal_word_off");
  if (m === "always") return t("pedal_word_always");
  return m === "file" || (m === "adaptive" && song.has_file_pedal) ? t("pedal_word_file") : t("pedal_word_auto");
}
function updateHeader() {
  const ti = $("#title"), me = $("#meta");
  if (!song) { ti.textContent = t("nothing"); me.textContent = t("pick_song"); return; }
  ti.textContent = song.title;
  me.textContent = t("meta", song.notes.length, song.tracks.length, Math.round(song.bpm), fmtTime(song.duration), pedalWord());
  for (const x of [ti, me]) { x.style.animation = "none"; x.offsetWidth; x.style.animation = "pageIn .35s var(--ease)"; }
  $("#durLbl").textContent = fmtTime(song.duration);
}

async function loadPath(path, play = false, force = false) {
  if (!force && tick.playing) { enqueue(path); return false; }
  try {
    const info = await invoke("load", { path });
    if (song && song.path !== path) history.push(song.path);
    song = info;
    vis.setSong(info);
    updateHeader(); renderTracks();
    document.querySelectorAll("#libList .item").forEach((x) => x.classList.toggle("playing", x._entry.path === path));
    toast(t("loaded", info.title));
    if (play) await transport("play");
    return true;
  } catch (e) { toast(t("load_failed", `${baseName(path)} (${e})`)); return false; }
}

async function transport(action, value = null) {
  const st = await invoke("transport", { action, value });
  Object.assign(tick, st); tickAt = performance.now();
  updatePlayIcon();
  return st;
}

async function togglePlay() {
  if (!song) {
    const path = popQueue() || selPath || (libEntries[0] && libEntries[0].path);
    if (!path || !(await loadPath(path, false, true))) { toast(t("pick_first")); return; }
  }
  const st = await transport("toggle");
  if (st.playing && S.game_only && !tick.roblox) toast(t("wait_roblox", S.hotkeys.play), 6000);
}

async function nextSong() {
  const path = popQueue(); if (!path) return;
  if (S.loop_mode === "all" && song) queue.push({ path: song.path, name: song.title, id: Math.random() });
  await loadPath(path, tick.playing, true);
}
async function prevSong() {
  if (tick.pos > 3 || !history.length) { transport("seek", 0); return; }
  const path = history.pop(); const playing = tick.playing;
  if (song) queue.unshift({ path: song.path, name: song.title, id: Math.random() });
  renderQueue();
  const cur = song; song = null;
  if (!(await loadPath(path, playing, true))) song = cur; else history.pop();
}
async function onFinished() {
  if (S.loop_mode === "one" && song) { await transport("seek", 0); await transport("play"); return; }
  if (S.loop_mode === "all" && song) queue.push({ path: song.path, name: song.title, id: Math.random() });
  if (S.autoplay_next) { const p = popQueue(); if (p) await loadPath(p, true, true); }
  renderQueue();
}

const PLAY_SVG = '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/>';
const PAUSE_SVG = '<rect x="6" y="4" width="4" height="16" rx="1.5"/><rect x="14" y="4" width="4" height="16" rx="1.5"/>';
let lastPlaying = null;
function updatePlayIcon() {
  if (lastPlaying !== tick.playing) { $("#playIcon").innerHTML = tick.playing ? PAUSE_SVG : PLAY_SVG; lastPlaying = tick.playing; }
  $("#playBtn").classList.toggle("waiting", tick.playing && tick.gated);
  document.body.classList.toggle("is-playing", tick.playing && !tick.gated);
  document.body.classList.toggle("is-waiting", tick.playing && tick.gated);
}

/** Switch language live: rebuild every page in place, keeping song, queue, position and page. */
function setLanguage(v) {
  LANG = v === "en" ? "en" : "ru";
  document.documentElement.lang = LANG;
  const scroll = $(`#page-${page}`)?.scrollTop || 0;
  for (const id of ["library", "visualizer", "playback", "live", "settings"]) $(`#page-${id}`).textContent = "";
  buildLibrary(); buildVisualizer(); buildPlayback(); buildLive(); buildSettings(); buildSteppers();
  renderHotkeyHints(); updateHeader(); renderLibrary(); renderQueue();
  showPage(page);
  $(`#page-${page}`).scrollTop = scroll;
  onTick(tick);
}

function buildSteppers() {
  for (const id of ["#tempoStep", "#keyStep"]) $(id).textContent = "";
  const stepper = (host, label, getText, minus, plus, reset) => {
    const v = el("span", { class: "val", "data-tip-key": "reset_tip", onclick: reset });
    host.append(el("span", { class: "muted" }, label),
      el("button", { class: "icon-btn", onclick: minus }, icon("minus")), v, el("button", { class: "icon-btn", onclick: plus }, icon("plus")));
    host._paint = () => { v.textContent = getText(); };
    host._paint();
  };
  const setTempo = (x) => { x = Math.round(Math.max(0.1, Math.min(4, x)) * 100) / 100; set("tempo", x); $("#tempoStep")._paint(); };
  stepper($("#tempoStep"), t("tempo"), () => `${(+S.tempo).toFixed(2)}x`, () => setTempo(S.tempo - 0.05), () => setTempo(S.tempo + 0.05), () => setTempo(1));
  const setKey = (x) => { set("transpose", Math.max(-24, Math.min(24, x))); $("#keyStep")._paint(); };
  stepper($("#keyStep"), t("key"), () => (S.transpose > 0 ? `+${S.transpose}` : `${S.transpose}`), () => setKey(S.transpose - 1), () => setKey(S.transpose + 1), () => setKey(0));
}

function buildPlayer() {
  buildSteppers();
  $("#playBtn").onclick = togglePlay;
  $("#stopBtn").onclick = () => transport("stop");
  $("#nextBtn").onclick = nextSong;
  $("#prevBtn").onclick = prevSong;
  const seek = $("#seek");
  seek.addEventListener("pointerdown", () => { seeking = true; });
  // A press without moving fires no "change", and a release can land outside the bar: end the drag on any
  // pointer release too, otherwise the time and the bar stay frozen while the song plays on. The short
  // delay lets the browser deliver "change" first, so a real drag still seeks to where it was dropped.
  const endSeek = () => setTimeout(() => { if (seeking) { seeking = false; seekFx.dirty = true; } }, 60);
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, endSeek, true);
  addEventListener("blur", endSeek);
  seek.addEventListener("input", () => { seekFx.dirty = true; $("#posLbl").textContent = fmtTime(seek.value / 1000 * tick.dur); });
  seek.addEventListener("change", () => { seeking = false; seekFx.dirty = true; transport("seek", seek.value / 1000 * tick.dur); });
  // hover preview: the waveform lights up to the cursor and a bubble shows the time there
  const bar = $("#seekBar"), tip = $("#seekTip");
  bar.addEventListener("pointermove", (ev) => {
    const r = seek.getBoundingClientRect(), f = Math.max(0, Math.min(1, (ev.clientX - r.left - 7) / Math.max(1, r.width - 14)));
    seekFx.hover = song ? f : -1; seekFx.dirty = true;
    bar.classList.toggle("hover", !!song);
    if (song) { tip.textContent = fmtTime(f * (tick.dur || song.duration)); tip.style.left = `${7 + f * (r.width - 14)}px`; }
  });
  bar.addEventListener("pointerleave", () => { seekFx.hover = -1; seekFx.dirty = true; bar.classList.remove("hover"); });
  addEventListener("resize", () => { seekFx.dirty = true; });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !capturing) { e.preventDefault(); togglePlay(); }
    if (e.key === "Delete" && document.activeElement === document.body && selPath && page === "library") {
      const it = [...document.querySelectorAll("#libList .item")].find((x) => x._entry.path === selPath);
      if (it) deleteEntry(it);
    }
  });
}

function renderHotkeyHints() {
  const h = $("#hkHints"); h.textContent = "";
  for (const [a, k] of [["play", "hk_play"], ["stop", "hk_stop"], ["next", "hk_next"]]) h.append(el("span", { class: "hk" }, el("span", { class: "kbd" }, S.hotkeys[a] || "—"), t(k)));
}

// =========================================================== keyboard draw
const BLACK = new Set([1, 3, 6, 8, 10]);
const VP61 = "1!2@34$5%6^78*9(0qQwWeErtTyYuiIoOpPasSdDfgGhHjJklLzZxcCvVbBnm";
const LOW88 = "1234567890qwert", HIGH88 = "yuiopasdfghj";
const range = () => (S.keys88 ? [21, 108] : [36, 96]);
function keyLabel(n) {
  if (n < 36) return S.keys88 && n >= 21 ? "^" + LOW88[n - 21] : "";
  if (n > 96) return S.keys88 && n <= 108 ? "^" + HIGH88[n - 97] : "";
  return VP61[n - 36];
}
function keyLayout(lo, hi, left, width) {
  let whites = 0; for (let n = lo; n <= hi; n++) if (!BLACK.has(n % 12)) whites++;
  const ww = width / whites, bw = ww * 0.62, out = {}; let i = 0;
  for (let n = lo; n <= hi; n++) { if (BLACK.has(n % 12)) out[n] = [left + i * ww - bw / 2, bw]; else { out[n] = [left + i * ww, ww]; i++; } }
  return [out, ww];
}
function fitCanvas(c) {
  const dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [ctx, w, h];
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function pressedColors() {
  const a = S.accent, L = lum(a), [h, s] = rgbToHsv(...hexToRgb(a));
  const white = L > 0.55 ? rgbToHex(...hsvToRgb(h, s > 0.05 ? Math.min(1, s * 1.25) : 0, Math.max(0.36, 0.95 - L * 0.55))) : a;
  return [white, a];
}
let kbdDirty = true, kbdActive = new Set(), kbdPedal = false;
/** Light spilling onto a pressed key from the hit line above it. */
function keyGlow(ctx, x, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, rgba(tint(hexToRgb(S.accent), 0.65), S.vis_glow ? 0.7 : 0.35)); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(x, 0, w, h);
}
function drawKeyboard() {
  const c = $("#kbd"); const [ctx, W, H] = fitCanvas(c);
  ctx.clearRect(0, 0, W, H);
  const [lo, hi] = range(), [keys, ww] = keyLayout(lo, hi, 0, W), [wOn, bOn] = pressedColors();
  ctx.font = `700 ${Math.max(8, Math.min(11, ww * 0.45))}px Segoe UI`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let n = lo; n <= hi; n++) {
    if (BLACK.has(n % 12)) continue;
    const [x, w] = keys[n], on = kbdActive.has(n);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (on) { g.addColorStop(0, wOn); g.addColorStop(1, wOn); } else { g.addColorStop(0, "#c9cdd8"); g.addColorStop(0.12, "#dcdfe6"); g.addColorStop(1, "#f2f3f7"); }
    ctx.fillStyle = g; rr(ctx, x + 0.75, 0, w - 1.5, H, [0, 0, 5, 5]); ctx.fill();
    if (on) keyGlow(ctx, x + 0.75, w - 1.5, H * 0.45);
    if (S.show_key_labels && ww >= 11) { ctx.fillStyle = on ? (lum(wOn) > 0.55 ? "#0b0b10" : "#fff") : "#7a8090"; ctx.fillText(keyLabel(n), x + w / 2, H - 11); }
    if (n === 60 && !on) { ctx.fillStyle = "#9aa0ae"; ctx.beginPath(); ctx.arc(x + w / 2, H * 0.62, 2, 0, 7); ctx.fill(); }
  }
  for (let n = lo; n <= hi; n++) {
    if (!BLACK.has(n % 12)) continue;
    const [x, w] = keys[n], on = kbdActive.has(n), bh = H * 0.6 + (on ? 1.5 : 0);
    const g = ctx.createLinearGradient(0, 0, 0, bh);
    if (on) { g.addColorStop(0, bOn); g.addColorStop(1, bOn); } else { g.addColorStop(0, "#0d0f14"); g.addColorStop(0.85, "#1c2029"); g.addColorStop(1, "#2a2f3a"); }
    ctx.fillStyle = g; rr(ctx, x, -2, w, bh + 2, [0, 0, 4, 4]); ctx.fill();
    if (on) keyGlow(ctx, x, w, bh * 0.6);
    if (S.show_key_labels && ww >= 13) { ctx.fillStyle = on ? (lum(bOn) > 0.55 ? "#0b0b10" : "#fff") : "#8b91a3"; ctx.fillText(keyLabel(n), x + w / 2, bh - 9); }
  }
  if (kbdPedal) { const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "transparent"); g.addColorStop(0.5, S.accent); g.addColorStop(1, "transparent"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 3); }
}

// ============================================================== visualizer
const vis = {
  notes: [], starts: [], maxDur: 0, colors: [], id: 0,
  setSong(info) {
    this.id++;
    this.notes = info.notes; this.starts = info.notes.map((n) => n[0]);
    this.maxDur = info.notes.reduce((m, n) => Math.max(m, n[1] - n[0]), 0);
    this.colors = info.tracks.map((_, i) => i);
  },
  visible(t0, t1) {
    const s = this.starts; let lo = 0, hi = s.length;
    const from = t0 - this.maxDur; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < from) lo = m + 1; else hi = m; }
    const out = []; for (let i = lo; i < s.length && s[i] <= t1; i++) if (this.notes[i][1] > t0) out.push(this.notes[i]);
    return out;
  },
};
function effPitch(p) { const [lo, hi] = range(); p += S.transpose; if (p >= lo && p <= hi) return p; if (!S.fold_out_of_range) return null; while (p < lo) p += 12; while (p > hi) p -= 12; return p; }

// Note colours are cached: the visualizer asks for hundreds of them every frame.
const colorCache = { key: "", map: new Map() };
function noteRGB(track, pitch, on) {
  const ck = S.accent + S.vis_colors;
  if (colorCache.key !== ck) { colorCache.key = ck; colorCache.map.clear(); }
  const k = (track * 512 + pitch + 128) * 2 + (on ? 1 : 0);
  let rgb = colorCache.map.get(k);
  if (!rgb) {
    const [h0, s0] = rgbToHsv(...hexToRgb(S.accent));
    if (S.vis_colors === "rainbow") rgb = hsvToRgb((((pitch - 21) / 88) * 0.85) % 1, 0.62, 1);
    else if (S.vis_colors === "accent") rgb = hsvToRgb(h0, Math.max(0.35, s0), 0.85 + (track % 3) * 0.05);
    else rgb = hsvToRgb((h0 + track * 0.13) % 1, Math.min(1, Math.max(0.45, s0)), 0.95);
    if (on) rgb = rgb.map((v) => v + (255 - v) * 0.35);
    rgb = rgb.map(Math.round); colorCache.map.set(k, rgb);
  }
  return rgb;
}
function noteColor(track, pitch, on) { return `rgb(${noteRGB(track, pitch, on).join(",")})`; }
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const tint = (c, k) => c.map((v) => Math.round(v + (255 - v) * k));

// Soft round glow sprites, one per colour: drawImage is far cheaper than shadowBlur per particle.
const sprites = new Map();
function glowSprite(c) {
  const key = c.join(",");
  let s = sprites.get(key);
  if (!s) {
    if (sprites.size > 256) sprites.clear();
    s = document.createElement("canvas"); s.width = s.height = 64;
    const g = s.getContext("2d"), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.16, rgba(tint(c, 0.5), 0.95)); rg.addColorStop(0.42, rgba(c, 0.32)); rg.addColorStop(1, rgba(c, 0));
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); sprites.set(key, s);
  }
  return s;
}

// ============================================================ live effects
// One onset detector drives everything that "breathes" with the music:
// visualizer sparks and flashes, the seek-bar waveform and the player glow.
const fx = { pos: null, energy: 0, level: 0, hits: [], parts: [], flashes: [], last: performance.now() };
const fxAnim = () => S.animations !== false;
function fxStep(pos, now) {
  const dt = Math.min(0.1, Math.max(0, (now - fx.last) / 1000)); fx.last = now;
  fx.energy *= Math.exp(-dt * 2.4);
  const live = !!song && tick.playing && !tick.gated;
  // Small backwards jitter (tick interpolation) is ignored; seeks and big jumps never spawn a burst.
  if (live && fx.pos != null && pos > fx.pos - 0.25 && pos - fx.pos < 0.5) {
    if (pos > fx.pos) {
      const s = vis.starts; let lo = 0, hi = s.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] <= fx.pos) lo = m + 1; else hi = m; }
      let n = 0;
      for (let i = lo; i < s.length && s[i] <= pos; i++) {
        const [st, en, p0, tr] = vis.notes[i];
        if (!song.tracks[tr]?.enabled) continue;
        const p = effPitch(p0); if (p == null) continue;
        n++; if (fx.hits.length < 48) fx.hits.push({ p, tr, len: en - st });
      }
      if (n && fxAnim()) fx.energy = Math.min(1, fx.energy + 0.12 + Math.min(6, n) * 0.06);
      fx.pos = pos;
    }
  } else fx.pos = live ? pos : null;
  fx.level += (fx.energy - fx.level) * Math.min(1, dt * 16);
  return dt;
}
function stepParts(ctx, parts, dt) {
  if (!parts.length) return;
  ctx.globalCompositeOperation = "lighter";
  let j = 0;
  for (const q of parts) {
    q.life -= dt; if (q.life <= 0) continue;
    const d = Math.exp(-dt * q.drag);
    q.vx *= d; q.vy = q.vy * d + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    const u = q.life / q.max, size = q.r * (0.55 + 0.45 * u) * 6;
    ctx.globalAlpha = Math.min(1, u * 1.8) * q.a;
    ctx.drawImage(glowSprite(q.c), q.x - size / 2, q.y - size / 2, size, size);
    parts[j++] = q;
  }
  parts.length = j; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
}
function spark(parts, x, y, c, o) {
  if (parts.length > 700) return;
  const life = o.life * (0.6 + Math.random() * 0.8);
  parts.push({ x, y, c, vx: o.vx(), vy: o.vy(), g: o.g || 0, drag: o.drag || 1.2, r: o.r * (0.6 + Math.random() * 0.8), a: o.a || 0.9, life, max: life });
}
function drawFlashes(ctx, dt) {
  if (!fx.flashes.length) return;
  ctx.globalCompositeOperation = "lighter";
  let j = 0;
  for (const f of fx.flashes) {
    f.t += dt; const u = f.t / 0.5; if (u >= 1) continue;
    const k = (1 - u) * (1 - u), r = f.w * (1.1 + 3.2 * Math.sqrt(u));
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    g.addColorStop(0, rgba(f.hot, 0.75 * k)); g.addColorStop(0.35, rgba(f.c, 0.32 * k)); g.addColorStop(1, rgba(f.c, 0));
    ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
    fx.flashes[j++] = f;
  }
  fx.flashes.length = j; ctx.globalCompositeOperation = "source-over";
}
function flash(x, y, w, c) { if (fx.flashes.length < 80) fx.flashes.push({ x, y, w, c, hot: tint(c, 0.6), t: 0 }); }

/** Background light: a floor glow that swells with the music and two slow drifting aurora blobs. */
function drawAmbient(ctx, W, H, A, now, e, horiz) {
  const g = horiz ? ctx.createLinearGradient(0, 0, W, 0) : ctx.createLinearGradient(0, H, 0, 0);
  if (horiz) { g.addColorStop(0, rgba(A, 0.03)); g.addColorStop(0.22, rgba(A, 0.09 + e * 0.1)); g.addColorStop(0.6, rgba(A, 0.015)); g.addColorStop(1, rgba(A, 0)); }
  else { g.addColorStop(0, rgba(A, 0.1 + e * 0.12)); g.addColorStop(0.45, rgba(A, 0.025)); g.addColorStop(1, rgba(A, 0)); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!fxAnim()) return;
  const t = now / 1000, R = Math.max(W, H) * 0.55;
  for (let i = 0; i < 2; i++) {
    const x = W * (0.5 + 0.38 * Math.sin(t * (0.06 + i * 0.045) + i * 2.1)), y = H * (0.4 + 0.22 * Math.cos(t * (0.05 + i * 0.03) + i));
    const col = i ? tint(A, 0.3) : A, rg = ctx.createRadialGradient(x, y, 0, x, y, R);
    rg.addColorStop(0, rgba(col, 0.045 + e * 0.035)); rg.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
}

function drawRoll(pos, dt, now) {
  const c = $("#roll"); if (!c || !c.clientWidth) return;
  const [ctx, W, H] = fitCanvas(c);
  const bgHex = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  ctx.fillStyle = bgHex || "#0e1014"; ctx.fillRect(0, 0, W, H);
  const A = hexToRgb(S.accent), glow = S.vis_glow, anim = glow && fxAnim(), e = fx.level;
  if (glow) drawAmbient(ctx, W, H, A, now, e, S.vis_style === "ribbon");
  if (!song) return;
  const enabled = song.tracks.map((tr) => tr.enabled);
  if (S.vis_style === "ribbon") return drawRibbon(ctx, W, H, pos, enabled, dt, A);
  const [lo, hi] = range(), [keys, ww] = keyLayout(lo, hi, 0, W), win = Math.max(0.5, S.vis_window), sc = H / win;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255,255,255,.055)"; ctx.beginPath();
  for (let n = lo; n <= hi; n++) if (n % 12 === 0) { ctx.moveTo(keys[n][0] + 0.5, 0); ctx.lineTo(keys[n][0] + 0.5, H); }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.03)"; ctx.beginPath();
  for (let s = Math.floor(pos) + 1; s <= pos + win; s++) { const y = Math.round(H - (s - pos) * sc) + 0.5; ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  const items = [];
  for (const n of vis.visible(pos, pos + win)) { const p = effPitch(n[2]); if (p != null && keys[p]) items.push([n[0], n[1], p, n[3], BLACK.has(p % 12) ? 1 : 0]); }
  items.sort((a, b) => a[4] - b[4]);
  const isOn = (st, en, tr) => st <= pos && pos < en && enabled[tr];
  // light beams rising from every sounding key
  if (glow) {
    ctx.globalCompositeOperation = "lighter";
    const seen = new Set();
    for (const [st, en, p, tr] of items) {
      if (!isOn(st, en, tr) || seen.has(p)) continue; seen.add(p);
      const [x, w] = keys[p], col = noteRGB(tr, p, false), bh = H * (0.55 + e * 0.25);
      const g = ctx.createLinearGradient(0, H, 0, H - bh);
      g.addColorStop(0, rgba(col, 0.26 + e * 0.14)); g.addColorStop(0.5, rgba(col, 0.06)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(x - w * 0.25, H - bh, w * 1.5, bh);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.font = `700 ${Math.max(8, Math.min(11, ww * 0.42))}px Segoe UI`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const [st, en, p, tr] of items) {
    const [x, w] = keys[p], yb = H - (st - pos) * sc, yt = H - (en - pos) * sc, on = isOn(st, en, tr);
    const top = Math.max(yt, -20), bot = Math.min(yb, H), h = Math.max(4, bot - top), r = Math.min(5, w / 2.5, h / 2.5);
    if (!enabled[tr]) { ctx.fillStyle = "rgba(120,126,140,.22)"; rr(ctx, x + 1.5, top, w - 3, h, r); ctx.fill(); continue; }
    const col = noteRGB(tr, p, on);
    ctx.globalAlpha = Math.min(1, 0.3 + bot / (H * 0.2)); // notes fade in as they enter from the top
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, rgba(col, on ? 0.8 : 0.55)); g.addColorStop(1, rgba(on ? tint(col, 0.25) : col, 1));
    if (glow && on) { ctx.shadowColor = rgba(col, 0.9); ctx.shadowBlur = 14 + e * 14; }
    ctx.fillStyle = g; rr(ctx, x + 1.5, top, w - 3, h, r); ctx.fill(); ctx.shadowBlur = 0;
    if (w > 6 && h > 6) { ctx.strokeStyle = on ? "rgba(255,255,255,.6)" : "rgba(255,255,255,.14)"; rr(ctx, x + 2, top + 0.5, w - 4, h - 1, Math.max(0, r - 0.5)); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (S.show_key_labels && h > 16 && w > 9) { ctx.fillStyle = "rgba(10,10,16,.8)"; ctx.fillText(keyLabel(p), x + w / 2, bot - 8); }
  }
  // every new note: a flash on the hit line and a burst of sparks
  for (const hgt of fx.hits) {
    const k = keys[hgt.p]; if (!k) continue;
    const col = noteRGB(hgt.tr, hgt.p, true), cx = k[0] + k[1] / 2;
    if (glow) flash(cx, H, k[1], col);
    if (anim) for (let i = 0, n = 4 + ((Math.random() * 4) | 0); i < n; i++)
      spark(fx.parts, cx + (Math.random() - 0.5) * k[1], H - 3, col, { vx: () => (Math.random() - 0.5) * 110, vy: () => -(80 + Math.random() * 220), g: 140, drag: 1.6, r: 1.6, life: 0.85 });
  }
  // held notes keep shedding slow embers
  if (anim) for (const [st, en, p, tr] of items) if (isOn(st, en, tr) && Math.random() < dt * 7) {
    const [x, w] = keys[p];
    spark(fx.parts, x + Math.random() * w, H - 2, noteRGB(tr, p, true), { vx: () => (Math.random() - 0.5) * 24, vy: () => -(30 + Math.random() * 60), g: -10, drag: 0.6, r: 1.1, life: 1.3, a: 0.7 });
  }
  if (glow) {
    const gh = 26 + e * 34, g = ctx.createLinearGradient(0, H, 0, H - gh);
    g.addColorStop(0, rgba(A, 0.42 + e * 0.38)); g.addColorStop(1, rgba(A, 0));
    ctx.fillStyle = g; ctx.fillRect(0, H - gh, W, gh);
  }
  drawFlashes(ctx, dt); stepParts(ctx, fx.parts, dt);
  ctx.fillStyle = S.accent; ctx.fillRect(0, H - 2, W, 2);
  if (glow) { ctx.fillStyle = rgba(tint(A, 0.7), 0.3 + e * 0.5); ctx.fillRect(0, H - 2, W, 1); }
}

const ribbonCache = { key: "", lo: 0, hi: 0 };
function ribbonRange() {
  const [lo0, hi0] = range(), key = `${vis.id}|${S.transpose}|${S.fold_out_of_range}|${lo0}`;
  if (ribbonCache.key !== key) {
    let lo = lo0, hi = hi0, a = Infinity, b = -Infinity;
    for (const n of vis.notes) { const p = effPitch(n[2]); if (p == null) continue; if (p < a) a = p; if (p > b) b = p; }
    if (a <= b) { lo = Math.max(lo, a - 2); hi = Math.min(hi, b + 2); while (hi - lo < 24) { lo--; hi++; } }
    Object.assign(ribbonCache, { key, lo, hi });
  }
  return [ribbonCache.lo, ribbonCache.hi];
}
function drawRibbon(ctx, W, H, pos, enabled, dt, A) {
  const glow = S.vis_glow, anim = glow && fxAnim(), e = fx.level, [lo, hi] = ribbonRange();
  const rows = hi - lo + 1, rh = H / rows, win = Math.max(0.5, S.vis_window) * 1.6, headX = W * 0.22, sc = W / win, t0 = pos - headX / sc;
  ctx.fillStyle = "rgba(255,255,255,.025)";
  for (let n = lo; n <= hi; n++) if (BLACK.has(((n % 12) + 12) % 12)) ctx.fillRect(0, H - (n - lo + 1) * rh, W, rh);
  ctx.strokeStyle = "rgba(255,255,255,.03)"; ctx.lineWidth = 1; ctx.beginPath();
  for (let s = Math.ceil(t0); s <= t0 + win; s++) { const x = Math.round(headX + (s - pos) * sc) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  ctx.stroke();
  const items = [];
  for (const [st, en, p0, tr] of vis.visible(t0, t0 + win)) { const p = effPitch(p0); if (p != null && p >= lo && p <= hi) items.push([st, en, p, tr]); }
  const isOn = (st, en, tr) => st <= pos && pos < en && enabled[tr];
  // glowing trails behind every sounding note
  if (glow) {
    ctx.globalCompositeOperation = "lighter";
    for (const [st, en, p, tr] of items) {
      if (!isOn(st, en, tr)) continue;
      const col = noteRGB(tr, p, false), y = H - (p - lo + 0.5) * rh, len = headX * (0.7 + e * 0.3);
      const g = ctx.createLinearGradient(headX, 0, headX - len, 0);
      g.addColorStop(0, rgba(col, 0.24 + e * 0.14)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(headX - len, y - rh * 0.9, len, rh * 1.8);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  for (const [st, en, p, tr] of items) {
    const x0 = headX + (st - pos) * sc, x1 = headX + (en - pos) * sc, y = H - (p - lo + 1) * rh, on = isOn(st, en, tr);
    const w = Math.max(3, x1 - x0), h = Math.max(2.5, rh - 1), r = Math.min(4, h / 2.5);
    if (!enabled[tr]) { ctx.fillStyle = "rgba(120,126,140,.22)"; rr(ctx, x0, y + 0.5, w, h, r); ctx.fill(); continue; }
    const col = noteRGB(tr, p, on);
    ctx.globalAlpha = !on && x1 < headX ? 0.4 : Math.min(1, 0.3 + (W - x0) / (W * 0.12));
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, rgba(on ? tint(col, 0.25) : col, 1)); g.addColorStop(1, rgba(col, on ? 0.8 : 0.55));
    if (glow && on) { ctx.shadowColor = rgba(col, 0.9); ctx.shadowBlur = 12 + e * 12; }
    ctx.fillStyle = g; rr(ctx, x0, y + 0.5, w, h, r); ctx.fill(); ctx.shadowBlur = 0;
    if (h > 5 && w > 6) { ctx.strokeStyle = on ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.12)"; rr(ctx, x0 + 0.5, y + 1, w - 1, h - 1, Math.max(0, r - 0.5)); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  for (const hgt of fx.hits) {
    if (hgt.p < lo || hgt.p > hi) continue;
    const col = noteRGB(hgt.tr, hgt.p, true), cy = H - (hgt.p - lo + 0.5) * rh;
    if (glow) flash(headX, cy, Math.max(rh, 8), col);
    if (anim) for (let i = 0, n = 3 + ((Math.random() * 3) | 0); i < n; i++)
      spark(fx.parts, headX, cy + (Math.random() - 0.5) * rh, col, { vx: () => -(60 + Math.random() * 200), vy: () => (Math.random() - 0.5) * 90, g: 0, drag: 1.8, r: 1.4, life: 0.8 });
  }
  if (glow) {
    const gw = 14 + e * 18, g = ctx.createLinearGradient(headX - gw, 0, headX + gw, 0);
    g.addColorStop(0, rgba(A, 0)); g.addColorStop(0.5, rgba(A, 0.35 + e * 0.4)); g.addColorStop(1, rgba(A, 0));
    ctx.fillStyle = g; ctx.fillRect(headX - gw, 0, gw * 2, H);
  }
  drawFlashes(ctx, dt); stepParts(ctx, fx.parts, dt);
  ctx.fillStyle = S.accent; ctx.fillRect(headX - 1, 0, 2, H);
}

// ============================================================== seek bar
// A tiny waveform of the song (note density) that lights up, ripples and sparks as it plays.
const seekFx = { parts: [], hover: -1, dens: null, key: "", dirty: true, e: -1, drawn: 0 };
function seekDensity(n) {
  const mask = song.tracks.map((tr) => (tr.enabled ? 1 : 0)).join(""), key = `${vis.id}|${n}|${mask}`;
  if (seekFx.key === key) return seekFx.dens;
  const dur = Math.max(0.001, song.duration), c = new Float32Array(n), s = new Float32Array(n);
  for (const [st, , , tr] of vis.notes) if (song.tracks[tr]?.enabled) c[Math.min(n - 1, Math.max(0, Math.floor((st / dur) * n)))] += 1;
  let mx = 0;
  for (let i = 0; i < n; i++) { s[i] = c[i] * 0.5 + (c[i - 1] || 0) * 0.25 + (c[i + 1] || 0) * 0.25; if (s[i] > mx) mx = s[i]; }
  for (let i = 0; i < n; i++) s[i] = mx ? Math.sqrt(s[i] / mx) : 0;
  seekFx.dens = s; seekFx.key = key; return s;
}
function drawSeek(pos, dt, now) {
  const c = $("#seekViz"); if (!c || !c.clientWidth) return;
  const e = fx.level, live = tick.playing && !tick.gated;
  if (Math.abs(e - seekFx.e) > 0.01) { seekFx.e = e; $(".player").style.setProperty("--e", e.toFixed(3)); }
  // idle: redraw only when something changed, or a few times a second to pick up theme/track changes
  if (!live && !seeking && !seekFx.dirty && !seekFx.parts.length && e < 0.01 && now - seekFx.drawn < 250) return;
  seekFx.dirty = false; seekFx.drawn = now;
  const [ctx, W, H] = fitCanvas(c); ctx.clearRect(0, 0, W, H);
  const L = 7, TW = Math.max(1, W - 14), cy = H - 19, amp = 9, A = hexToRgb(S.accent), hot = tint(A, 0.5);
  if (!song || !vis.notes.length) { ctx.fillStyle = "rgba(255,255,255,.09)"; rr(ctx, L, cy - 2, TW, 4, 2); ctx.fill(); return; }
  const dur = tick.dur || song.duration || 0;
  const f = seeking ? $("#seek").value / 1000 : dur ? Math.max(0, Math.min(1, pos / dur)) : 0, px = L + f * TW;
  const bw = 2, n = Math.max(12, Math.floor(TW / 3.5)), step = TW / n, dens = seekDensity(n);
  const hx = seekFx.hover >= 0 ? L + seekFx.hover * TW : -1;
  const pg = ctx.createLinearGradient(L, 0, Math.max(L + 1, px), 0);
  pg.addColorStop(0, rgba(A, 0.5)); pg.addColorStop(1, rgba(hot, 1));
  for (let i = 0; i < n; i++) {
    const x = L + i * step + (step - bw) / 2, mid = x + bw / 2, near = Math.max(0, 1 - Math.abs(mid - px) / 30);
    let h = 1.5 + dens[i] * amp;
    if (live && near) h *= 1 + near * near * e * 0.9 + near * 0.12 * Math.sin(now / 85 + i * 0.9);
    ctx.fillStyle = mid <= px ? pg : hx > px && mid <= hx ? rgba(A, 0.35) : "rgba(255,255,255,.13)";
    rr(ctx, x, cy - h, bw, h * 2, 1); ctx.fill();
  }
  // a soft light sweep flowing through the played part, into the playhead
  if (live && fxAnim() && px - L > 20) {
    const sx = L + (((now / 1000) * 0.35) % 1) * (px - L + 80) - 40, a = Math.max(L, sx - 40), b = Math.min(px, sx + 40);
    if (b > a) {
      ctx.globalCompositeOperation = "source-atop";
      const g = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(a, 0, b - a, H);
      ctx.globalCompositeOperation = "source-over";
    }
  }
  ctx.globalCompositeOperation = "lighter";
  const r = 12 + e * 14, hg = ctx.createRadialGradient(px, cy, 0, px, cy, r);
  hg.addColorStop(0, rgba(hot, live ? 0.4 + e * 0.45 : 0.18)); hg.addColorStop(1, rgba(A, 0));
  ctx.fillStyle = hg; ctx.fillRect(px - r, cy - r, r * 2, r * 2);
  ctx.globalCompositeOperation = "source-over";
  if (live && fxAnim()) for (const hgt of fx.hits.slice(0, 3))
    spark(seekFx.parts, px, cy, noteRGB(hgt.tr, hgt.p, true), { vx: () => (Math.random() - 0.7) * 60, vy: () => -(25 + Math.random() * 55), g: 30, drag: 1.4, r: 1.1, life: 0.75 });
  stepParts(ctx, seekFx.parts, dt);
}
function buildVisualizer() {
  const pg = $("#page-visualizer");
  const style = segmented([["fall", t("v_fall")], ["ribbon", t("v_ribbon")]], S.vis_style, (v) => { set("vis_style", v); });
  const colors = segmented([["tracks", t("vc_tracks")], ["accent", t("vc_accent")], ["rainbow", t("vc_rainbow")]], S.vis_colors, (v) => set("vis_colors", v));
  const zoom = (d) => set("vis_window", Math.max(1, Math.min(10, Math.round(S.vis_window) + d)));
  pg.append(el("div", { class: "vis-bar" }, style, colors, el("span", { style: "flex:1" }), el("span", { class: "muted" }, t("zoom")),
    el("button", { class: "icon-btn", onclick: () => zoom(1) }, icon("minus")), el("button", { class: "icon-btn", onclick: () => zoom(-1) }, icon("plus"))),
  el("div", { class: "vis-wrap" }, el("canvas", { id: "roll" })));
}

// =============================================================== curve
function curveEval(pts, x) {
  pts = [...pts].map(([a, b]) => [Math.max(0, Math.min(127, a)), Math.max(0, Math.min(127, b))]).sort((a, b) => a[0] - b[0]);
  if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]); if (pts[pts.length - 1][0] < 127) pts.push([127, pts[pts.length - 1][1]]);
  const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  x = Math.max(xs[0], Math.min(xs[n - 1], x));
  const d = []; for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-9, xs[i + 1] - xs[i]));
  const m = [d[0]]; for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] > 0 ? (d[i - 1] + d[i]) / 2 : 0); m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; } else { const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const tt = 3 / Math.sqrt(s); m[i] = tt * a * d[i]; m[i + 1] = tt * b * d[i]; } } }
  let k = 0; while (k < n - 2 && x > xs[k + 1]) k++;
  const h = Math.max(1e-9, xs[k + 1] - xs[k]), u = (x - xs[k]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[k] + (u3 - 2 * u2 + u) * h * m[k] + (-2 * u3 + 3 * u2) * ys[k + 1] + (u3 - u2) * h * m[k + 1];
}
const CURVE_PRESETS = { linear: [[0, 0], [127, 127]], soft: [0, 16, 32, 48, 64, 80, 96, 112, 127].map((x) => [x, 127 * (x / 127) ** 0.7]), hard: [0, 16, 32, 48, 64, 80, 96, 112, 127].map((x) => [x, 127 * (x / 127) ** 1.4]) };
const curve = { pts: [], drag: -1, hover: -1, live: null, liveAt: 0, seg: null };
function curvePoints() { const c = S.velocity_curve; return c === "custom" ? S.custom_curve.map((p) => [...p]) : c === "fixed" ? [[0, S.fixed_velocity], [127, S.fixed_velocity]] : (CURVE_PRESETS[c] || CURVE_PRESETS.linear).map((p) => [...p]); }
function drawCurve() {
  const c = $("#curve"); if (!c || !c.offsetWidth) return;
  const [ctx, W, H] = fitCanvas(c), L = 30, R = 10, T = 10, B = 24, pw = W - L - R, ph = H - T - B;
  const px = (x, y) => [L + (x / 127) * pw, T + ph - (y / 127) * ph];
  ctx.clearRect(0, 0, W, H);
  const cs = getComputedStyle(document.documentElement);
  ctx.fillStyle = cs.getPropertyValue("--bg"); ctx.strokeStyle = cs.getPropertyValue("--border"); rr(ctx, L, T, pw, ph, 8); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.05)";
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(L + pw * k / 4, T); ctx.lineTo(L + pw * k / 4, T + ph); ctx.moveTo(L, T + ph * k / 4); ctx.lineTo(L + pw, T + ph * k / 4); ctx.stroke(); }
  ctx.fillStyle = cs.getPropertyValue("--dim"); ctx.font = "10px Segoe UI"; ctx.textAlign = "center";
  for (const v of [0, 64, 127]) { const [x] = px(v, 0); ctx.fillText(v, x, H - 8); const [, y] = px(0, v); ctx.textAlign = "right"; ctx.fillText(v, L - 6, y + 3); ctx.textAlign = "center"; }
  ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.moveTo(...px(0, 0)); ctx.lineTo(...px(127, 127)); ctx.stroke(); ctx.setLineDash([]);
  const path = new Path2D(), fill = new Path2D(); fill.moveTo(...px(0, 0));
  for (let s = 0; s <= 96; s++) { const x = 127 * s / 96, p = px(x, curveEval(curve.pts, x)); s ? path.lineTo(...p) : path.moveTo(...p); fill.lineTo(...p); }
  fill.lineTo(...px(127, 0)); fill.closePath();
  const g = ctx.createLinearGradient(0, T, 0, T + ph); g.addColorStop(0, S.accent + "55"); g.addColorStop(1, S.accent + "05");
  ctx.save(); rr(ctx, L, T, pw, ph, 8); ctx.clip(); ctx.fillStyle = g; ctx.fill(fill); ctx.restore();
  ctx.lineWidth = 7; ctx.strokeStyle = S.accent + "40"; ctx.stroke(path); ctx.lineWidth = 2.4; ctx.strokeStyle = S.accent; ctx.stroke(path); ctx.lineWidth = 1;
  const age = (performance.now() - curve.liveAt) / 900;
  if (curve.live && age < 1) { const [x, y] = px(...curve.live); ctx.globalAlpha = 1 - age; ctx.fillStyle = S.accent + "66"; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  curve.pts.forEach(([x, y], i) => {
    const [cx, cy] = px(x, y), act = i === curve.drag || i === curve.hover;
    if (act) { ctx.fillStyle = S.accent + "40"; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.fill(); }
    ctx.lineWidth = 2.2; ctx.strokeStyle = S.accent; ctx.fillStyle = act ? "#fff" : cs.getPropertyValue("--card"); ctx.beginPath(); ctx.arc(cx, cy, act ? 7 : 5.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
    if (i === curve.drag) { ctx.fillStyle = cs.getPropertyValue("--text"); ctx.fillText(`${Math.round(x)} → ${Math.round(y)}`, cx, cy - 18); }
  });
}
function bindCurve(c) {
  const val = (e) => { const r = c.getBoundingClientRect(), pw = r.width - 40, ph = r.height - 34; return [Math.max(0, Math.min(127, (e.clientX - r.left - 30) / pw * 127)), Math.max(0, Math.min(127, (r.top + 10 + ph - e.clientY) / ph * 127))]; };
  const hit = (e) => { const r = c.getBoundingClientRect(), pw = r.width - 40, ph = r.height - 34; return curve.pts.findIndex(([x, y]) => Math.abs(r.left + 30 + x / 127 * pw - e.clientX) + Math.abs(r.top + 10 + ph - y / 127 * ph - e.clientY) < 14); };
  const commit = () => { const pts = curve.pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]); set("custom_curve", pts); if (S.velocity_curve !== "custom") { set("velocity_curve", "custom"); curve.seg.set("custom"); } };
  c.addEventListener("pointerdown", (e) => {
    const i = hit(e);
    if (e.button === 2) { if (i > 0 && i < curve.pts.length - 1) { curve.pts.splice(i, 1); commit(); } return; }
    if (i >= 0) { curve.drag = i; c.setPointerCapture(e.pointerId); }
  });
  c.addEventListener("pointermove", (e) => {
    if (curve.drag >= 0) {
      let [x, y] = val(e); const i = curve.drag, n = curve.pts.length;
      x = i === 0 ? 0 : i === n - 1 ? 127 : Math.max(curve.pts[i - 1][0] + 2, Math.min(curve.pts[i + 1][0] - 2, x));
      curve.pts[i] = [x, y]; commit(); return;
    }
    curve.hover = hit(e); c.style.cursor = curve.hover >= 0 ? "grab" : "crosshair";
  });
  c.addEventListener("pointerup", () => { curve.drag = -1; });
  c.addEventListener("dblclick", (e) => { if (hit(e) >= 0) return; const [x] = val(e); if (x > 2 && x < 125) { curve.pts.push([x, curveEval(curve.pts, x)]); curve.pts.sort((a, b) => a[0] - b[0]); commit(); } });
  c.addEventListener("contextmenu", (e) => e.preventDefault());
}

// =========================================================== playback page
function buildPlayback() {
  const pg = $("#page-playback");
  const panels = {};
  const sub = segmented([["output", t("t_output")], ["pedal", t("t_pedal")], ["human", t("t_human")], ["net", t("t_net")], ["tracks", t("t_tracks")]], "output",
    (v) => { Object.entries(panels).forEach(([k, p]) => { p.style.display = k === v ? "" : "none"; if (k === v) { p.style.animation = "none"; p.offsetWidth; p.style.animation = "pageIn .28s var(--ease)"; } }); });
  sub.classList.add("subtabs"); sub.style.maxWidth = "620px";
  pg.append(sub);
  const twoCols = (a, b) => el("div", { class: "cols" }, el("div", { class: "col" }, ...a), el("div", { class: "col" }, ...b));

  // output
  const m = card(t("g_mode"), t("mode_tip"));
  m.body.append(segmented([["keys", t("mode_keys")], ["midiconnect", t("mode_mc")]], S.output_mode, (v) => set("output_mode", v)));
  const cv = card(t("g_curve"), t("curve_tip"));
  curve.seg = segmented([["linear", t("c_linear")], ["soft", t("c_soft")], ["hard", t("c_hard")], ["fixed", t("c_fixed")], ["custom", t("c_custom")]], S.velocity_curve,
    (v) => { set("velocity_curve", v); curve.pts = curvePoints(); });
  const canvas = el("canvas", { id: "curve" }); bindCurve(canvas);
  cv.body.append(curve.seg, canvas, el("div", { class: "row" }, el("span", { class: "hint", style: "flex:1" }, t("curve_hint")),
    el("button", { class: "btn ghost", onclick: () => { S.custom_curve = [[0, 0], [40, 40], [80, 80], [127, 127]]; set("custom_curve", S.custom_curve); set("velocity_curve", "custom"); curve.seg.set("custom"); curve.pts = curvePoints(); } }, icon("refresh"), t("reset"))));
  curve.pts = curvePoints();
  const k = card(t("g_keys"));
  k.body.append(toggle("keys88", t("keys88"), t("keys88_tip"), () => (kbdDirty = true)), toggle("fold_out_of_range", t("fold"), t("fold_tip")),
    toggle("game_only", t("game_only"), t("game_only_tip")),
    slider("batch_ms", t("batch"), { min: 0, max: 16, suffix: " ms", tipText: t("batch_tip") }),
    slider("retrigger_ms", t("retrig"), { min: 0, max: 60, suffix: " ms", tipText: t("retrig_tip") }),
    slider("min_hold_ms", t("min_hold"), { min: 0, max: 80, suffix: " ms", tipText: t("min_hold_tip") }));
  panels.output = twoCols([m.root, cv.root], [k.root]);

  // pedal
  const p1 = card(t("g_pedal"), t("pedal_tip"));
  p1.body.append(select("pedal_mode", t("pedal_mode"), [["adaptive", t("pm_adaptive")], ["auto", t("pm_auto")], ["file", t("pm_file")], ["always", t("pm_always")], ["off", t("pm_off")]], t("pm_tip"), updateHeader),
    slider("pedal_sensitivity", t("clarity"), { min: 0, max: 100, scale: 100, suffix: "%", tipText: t("clarity_tip") }));
  const p2 = card(t("g_pedal_key"));
  p2.body.append(select("pedal_key", t("pedal_key"), [["space", "Space"], ["shift", "Shift"]]), select("pedal_style", t("pedal_style"), [["hold", t("ps_hold")], ["tap", t("ps_tap")]], t("ps_tip")));
  panels.pedal = twoCols([p1.root], [p2.root]);

  // human
  const h1 = card(t("g_human"), t("human_tip"));
  h1.body.append(slider("humanize", t("amount"), { min: 0, max: 100, suffix: "%" }));
  const h2 = card(t("g_fine"), t("fine_tip"));
  for (const [key, l] of [["hum_timing", "h_timing"], ["hum_roll", "h_roll"], ["hum_drift", "h_drift"], ["hum_velocity", "h_velocity"]]) h2.body.append(slider(key, t(l), { min: 0, max: 200, scale: 100, suffix: "%" }));
  panels.human = twoCols([h1.root], [h2.root]);

  // net
  const n1 = card(t("g_net"), t("net_tip"));
  n1.body.append(toggle("net_safe", t("net_on")), el("div", { class: "row" }, el("span", { class: "label muted" }, t("stat_dropped")), el("span", { class: "val", id: "statDropped" }, "0")),
    el("div", { class: "row" }, el("span", { class: "label muted" }, t("stat_retrig")), el("span", { class: "val", id: "statRetrig" }, "0")));
  const n2 = card(t("g_limits"));
  n2.body.append(slider("net_max_chord", t("net_chord"), { min: 1, max: 10 }), slider("net_max_nps", t("net_nps"), { min: 6, max: 60 }));
  panels.net = twoCols([n1.root], [n2.root]);

  // tracks
  const tc = card(t("t_tracks"));
  const tools = el("div", { class: "row" },
    el("button", { class: "btn", onclick: () => setAllTracks(() => true) }, t("tr_all")),
    el("button", { class: "btn", onclick: () => setAllTracks((tr) => tr.is_piano) }, t("tr_piano")),
    el("button", { class: "btn", onclick: () => setAllTracks((tr) => !tr.enabled) }, t("tr_invert")),
    el("span", { style: "flex:1" }), toggle("auto_mute_drums", t("auto_drums")));
  tc.body.append(tools, el("div", { id: "trackList" }));
  panels.tracks = el("div", {}, tc.root);

  for (const [k2, p] of Object.entries(panels)) { p.style.display = k2 === "output" ? "" : "none"; pg.append(p); }
  renderTracks();
}
function renderTracks() {
  const host = $("#trackList"); if (!host) return;
  host.textContent = "";
  if (!song) { host.append(emptyState(t("no_song_tracks"))); return; }
  song.tracks.forEach((tr, i) => {
    const input = el("input", { type: "checkbox" }); input.checked = tr.enabled;
    input.onchange = () => { tr.enabled = input.checked; row.classList.toggle("off", !tr.enabled); invoke("set_tracks", { enabled: song.tracks.map((x) => x.enabled) }); };
    const row = el("div", { class: "track-row" + (tr.enabled ? "" : " off") },
      el("label", { class: "switch" }, input, el("span", { class: "track" }, el("span", { class: "knob", html: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>' }))),
      el("span", { class: "name" }, tr.name), el("span", { class: "muted" }, tr.instrument), el("span", { class: "badge" }, String(tr.note_count)));
    host.append(row);
  });
}
function setAllTracks(fn) { if (!song) return; song.tracks.forEach((tr) => { tr.enabled = !!fn(tr); }); invoke("set_tracks", { enabled: song.tracks.map((x) => x.enabled) }); renderTracks(); }

// =================================================================== live
let devices = [];
function buildLive() {
  const pg = $("#page-live");
  const d = card(t("g_device"), t("live_tip"));
  const sel = el("select", { class: "input", style: "flex:1" });
  const fill = () => { sel.textContent = ""; if (!devices.length) sel.append(el("option", { value: "" }, t("no_devices"))); devices.forEach((x) => sel.append(el("option", { value: x }, x))); if (devices.includes(S.live_device)) sel.value = S.live_device; };
  fill();
  const liveToggle = toggle("live_enabled", t("live_on"), null, async (on) => {
    const ok = await invoke("live_set", { enabled: on, device: sel.value || "" });
    if (on && !ok) { toast(t("live_failed", sel.value || "—")); liveToggle.input.checked = false; S.live_enabled = false; }
  });
  sel.onchange = async () => { S.live_device = sel.value; if (liveToggle.input.checked) await invoke("live_set", { enabled: true, device: sel.value }); };
  d.body.append(el("div", { class: "row" }, sel, el("button", { class: "icon-btn", "data-tip-key": "refresh", onclick: async () => { devices = await invoke("midi_devices"); fill(); } }, icon("refresh"))),
    liveToggle, el("div", { class: "hint", id: "liveNps" }));
  const p = card(t("g_params"));
  const tr = el("input", { class: "input num", type: "number", min: -24, max: 24, value: S.live_transpose });
  tr.onchange = () => set("live_transpose", Math.max(-24, Math.min(24, +tr.value || 0)));
  p.body.append(select("live_channel", t("channel"), [["-1", t("all_channels")], ...Array.from({ length: 16 }, (_, i) => [String(i), String(i + 1)])]),
    el("div", { class: "row" }, el("span", { class: "label" }, t("live_transpose")), tr), toggle("live_pedal", t("live_pedal")));
  pg.append(el("div", { class: "cols" }, el("div", { class: "col" }, d.root), el("div", { class: "col" }, p.root)));
}

// =============================================================== settings
function buildSettings() {
  const pg = $("#page-settings");
  const w = card(t("g_window"));
  w.body.append(toggle("always_on_top", t("on_top")), toggle("follow_roblox", t("follow"), t("follow_tip")), toggle("keep_game_focus", t("keep_focus"), t("keep_focus_tip")),
    slider("opacity", t("opacity"), { min: 30, max: 100, scale: 100, suffix: "%" }),
    select("language", t("language"), [["ru", "Русский"], ["en", "English"]], null, (v) => setLanguage(v)));

  const a = card(t("g_accent"), t("accent_tip"));
  a.body.append(buildColorPicker());

  const th = card(t("g_theme"));
  const tiles = el("div", { class: "tiles" });
  const paintTiles = () => { tiles.textContent = ""; THEMES.forEach((n) => { const [bg, panel, c, hi] = paletteOf(n, S.accent); tiles.append(el("div", { class: "tile" + (S.theme_name === n ? " on" : ""), style: `background:${bg}`, onclick: () => { set("theme_name", n); applyTheme(); paintTiles(); } },
    el("div", { class: "mini" }, el("i", { style: `width:22%;background:${panel}` }), el("i", { style: `flex:1;background:${c};position:relative` })), el("div", { class: "nm" }, t(`th_${n}`)))); }); };
  paintTiles(); th.body.append(tiles); th._paint = paintTiles;
  window._paintTiles = paintTiles;

  const sh = card(t("g_shape"));
  sh.body.append(slider("radius", t("radius"), { min: 0, max: 20, suffix: " px", after: applyTheme }), slider("font_scale", t("font"), { min: 85, max: 130, suffix: "%", after: applyTheme }),
    toggle("animations", t("animations"), null, applyTheme));

  const v = card(t("g_vis"));
  v.body.append(slider("vis_window", t("vis_window"), { min: 1, max: 10, suffix: LANG === "ru" ? " с" : " s" }), toggle("vis_glow", t("vis_glow")), toggle("show_key_labels", t("key_labels"), null, () => (kbdDirty = true)));

  const lib = card(t("g_library"));
  const dir = el("span", { class: "label muted", style: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "data-tip": S.library_dir }, S.library_dir);
  const bpm = el("input", { class: "input num", type: "number", min: 20, max: 400, value: S.txt_bpm });
  bpm.onchange = () => set("txt_bpm", Math.max(20, Math.min(400, +bpm.value || 120)));
  lib.body.append(el("div", { class: "row" }, dir, el("button", { class: "btn", onclick: async () => { const d = await invoke("pick_folder"); if (d) { await set("library_dir", d); dir.textContent = d; dir.dataset.tip = d; refreshLibrary(); } } }, icon("folder"), t("change"))),
    el("div", { class: "row" }, labelWithTip(t("txt_bpm"), t("txt_bpm_tip")), bpm),
    select("preview_sound", t("pv_sound"), [["grand", t("pv_grand")], ["epiano", t("pv_epiano")]], t("pv_sound_tip"), () => pianoLoad()),
    (pvVolField = slider("preview_volume", t("pv_volume"), { min: 0, max: 100, suffix: "%", tipText: t("pv_volume_tip"), after: () => { pvVolume(); document.querySelectorAll(".pv-vol").forEach((w) => w._paint()); } })));

  const hk = card(t("g_hotkeys"), t("hk_tip"));
  const btns = {};
  for (const act of ["play", "back", "forward", "stop", "next"]) {
    const b = el("button", { class: "btn hotkey-btn" }, S.hotkeys[act] || "—");
    b.onclick = () => captureHotkey(act, b);
    btns[act] = b;
    hk.body.append(el("div", { class: "row" }, el("span", { class: "label" }, t(`hk_${act}_l`)), b));
  }
  hk.body.append(el("div", { class: "row" }, el("button", { class: "btn ghost", onclick: () => saveHotkeys({ play: "F1", back: "F2", forward: "F3", stop: "F4", next: "F5" }, btns) }, icon("refresh"), t("hk_reset"))));
  window._hkBtns = btns;

  const ab = card(t("g_about"));
  const logo = document.querySelector(".rail .logo")?.cloneNode(true);
  if (logo) logo.setAttribute("class", "about-logo");
  ab.body.append(
    el("div", { class: "about" }, logo,
      el("div", { class: "about-text" },
        el("div", { class: "about-name" }, "Nocturne", el("span", { class: "badge" }, `v${APP_VERSION}`)),
        el("div", { class: "muted" }, t("made_by"), " ",
          el("a", { class: "author", href: AUTHOR_URL, onclick: (e) => { e.preventDefault(); openUrl(AUTHOR_URL); } }, `@${AUTHOR}`)))),
    el("div", { class: "row about-links" },
      el("button", { class: "btn", onclick: () => openUrl(REPO_URL) }, icon("github"), t("gh_repo")),
      el("button", { class: "btn", onclick: () => openUrl(`${REPO_URL}/releases/latest`) }, icon("download"), t("gh_releases"))),
    el("div", { class: "hint about-credits" }, t("credits_line")));

  pg.append(el("div", { class: "cols" }, el("div", { class: "col" }, w.root, a.root, sh.root, ab.root), el("div", { class: "col" }, th.root, v.root, lib.root, hk.root)));
}

let capturing = null;
const HK_KEYS = new Set([...Array.from({ length: 24 }, (_, i) => `F${i + 1}`), "Insert", "Home", "End", "PageUp", "PageDown", "Pause", "ScrollLock"]);
async function captureHotkey(act, btn) {
  if (capturing) return;
  capturing = act; btn.textContent = t("hk_press"); btn.classList.add("capturing");
  await grabKeyboard(); // the key press must reach Nocturne, not Roblox
  btn.focus();
  await invoke("hotkeys_pause", { paused: true });
  const onKey = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.key === "Escape") return done(null);
    if (!HK_KEYS.has(e.key)) return;
    const mods = [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift"].filter(Boolean);
    done([...mods, e.key].join("+"));
  };
  const done = async (combo) => {
    window.removeEventListener("keydown", onKey, true);
    btn.classList.remove("capturing"); capturing = null;
    if (!combo) { btn.textContent = S.hotkeys[act] || "—"; await invoke("hotkeys_pause", { paused: false }); return; }
    const binds = { ...S.hotkeys };
    for (const [k, v] of Object.entries(binds)) if (v === combo && k !== act) binds[k] = binds[act]; // swap duplicates
    binds[act] = combo;
    await saveHotkeys(binds, window._hkBtns);
  };
  window.addEventListener("keydown", onKey, true);
}
async function saveHotkeys(binds, btns) {
  S.hotkeys = binds;
  const failed = await invoke("hotkeys_set", { bindings: binds });
  for (const [k, b] of Object.entries(btns)) b.textContent = binds[k] || "—";
  renderHotkeyHints();
  toast(failed.length ? t("hk_failed", failed.join(", ")) : t("hk_saved"));
}

// ============================================================ color picker
function buildColorPicker() {
  const wheel = el("canvas", { id: "wheel" }), bar = el("canvas", { id: "valueBar" });
  const hex = el("input", { class: "input mono", style: "width:110px;text-align:center", maxlength: 7 });
  const swatches = el("div", { class: "swatches" });
  let [h, s, v] = rgbToHsv(...hexToRgb(S.accent)), drag = null, tm = 0;
  const color = () => rgbToHex(...hsvToRgb(h, s, v));
  const apply = (fromHex = false) => {
    const c = color(); if (!fromHex) hex.value = c.toUpperCase();
    S.accent = c; applyTheme(); draw();
    clearTimeout(tm); tm = setTimeout(() => { set("accent", c); window._paintTiles && window._paintTiles(); }, 60);
    swatches.querySelectorAll(".swatch").forEach((x) => x.classList.toggle("on", x.dataset.c.toLowerCase() === c.toLowerCase()));
  };
  function draw() {
    if (wheel.clientWidth < 40) return; // hidden tab: nothing to draw yet
    const [ctx, W, H] = fitCanvas(wheel), cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 6;
    ctx.clearRect(0, 0, W, H);
    const cg = ctx.createConicGradient(0, cx, cy);
    for (let i = 0; i <= 12; i++) cg.addColorStop(i / 12, `hsl(${i * 30},100%,50%)`);
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); rg.addColorStop(0, "#fff"); rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    if (v < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - v})`; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); }
    const a = h * Math.PI * 2, mx = cx + Math.cos(a) * s * R, my = cy + Math.sin(a) * s * R, mr = drag === "w" ? 11 : 9;
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(mx, my + 1.5, mr, 0, 7); ctx.fill();
    ctx.fillStyle = color(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill(); ctx.stroke();
    const [b, BW, BH] = fitCanvas(bar), g = b.createLinearGradient(10, 0, BW - 10, 0);
    g.addColorStop(0, "#000"); g.addColorStop(1, rgbToHex(...hsvToRgb(h, s, 1)));
    b.clearRect(0, 0, BW, BH); b.fillStyle = g; rr(b, 10, BH / 2 - 6, BW - 20, 12, 6); b.fill();
    const bx = 10 + (BW - 20) * v; b.fillStyle = color(); b.strokeStyle = "#fff"; b.lineWidth = 3; b.beginPath(); b.arc(bx, BH / 2, drag === "v" ? 10 : 8, 0, 7); b.fill(); b.stroke();
  }
  const pickW = (e) => { const r = wheel.getBoundingClientRect(), R = r.width / 2 - 6, dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; s = Math.min(1, Math.hypot(dx, dy) / R); h = ((Math.atan2(dy, dx) / (Math.PI * 2)) + 1) % 1; if (v < 0.15) v = 1; apply(); };
  const pickV = (e) => { const r = bar.getBoundingClientRect(); v = Math.max(0, Math.min(1, (e.clientX - r.left - 10) / (r.width - 20))); apply(); };
  wheel.addEventListener("pointerdown", (e) => { drag = "w"; wheel.setPointerCapture(e.pointerId); pickW(e); });
  wheel.addEventListener("pointermove", (e) => drag === "w" && pickW(e));
  bar.addEventListener("pointerdown", (e) => { drag = "v"; bar.setPointerCapture(e.pointerId); pickV(e); });
  bar.addEventListener("pointermove", (e) => drag === "v" && pickV(e));
  for (const x of [wheel, bar]) x.addEventListener("pointerup", () => { drag = null; draw(); });
  hex.value = S.accent.toUpperCase();
  hex.addEventListener("change", () => { let c = hex.value.trim(); if (!c.startsWith("#")) c = "#" + c; if (/^#[0-9a-f]{6}$/i.test(c)) { [h, s, v] = rgbToHsv(...hexToRgb(c)); apply(true); } });
  ACCENTS.forEach((c) => swatches.append(el("span", { class: "swatch", "data-c": c, style: `background:${c}`, onclick: () => { [h, s, v] = rgbToHsv(...hexToRgb(c)); apply(); } })));
  new ResizeObserver(draw).observe(wheel);
  return el("div", { class: "wheel-wrap" }, wheel, bar, el("div", { class: "row" }, hex), swatches);
}

// ============================================================ sheet modal
function openSheetModal() {
  const name = el("input", { class: "input", placeholder: t("sheet_name_ph") });
  const bpm = el("input", { class: "input num", type: "number", min: 20, max: 400, value: S.txt_bpm });
  const text = el("textarea", { class: "input", placeholder: t("sheet_ph"), spellcheck: "false" });
  const info = el("div", { class: "hint" }, t("sheet_empty"));
  const save = el("button", { class: "btn primary", disabled: true }, t("save"));
  const close = () => { bd.style.animation = "fade .15s reverse forwards"; setTimeout(() => bd.remove(), 140); };
  const bd = el("div", { class: "backdrop", onclick: (e) => e.target === bd && close() },
    el("div", { class: "modal" }, el("h2", {}, t("sheet_title")), el("div", { class: "hint" }, t("sheet_help")),
      el("div", { class: "row" }, el("div", { class: "field", style: "flex:1" }, el("span", { class: "muted" }, t("sheet_name")), name), el("div", { class: "field" }, el("span", { class: "muted" }, "BPM"), bpm)),
      el("span", { class: "muted" }, t("sheet_notes")), text, info,
      el("div", { class: "actions" }, el("button", { class: "btn", onclick: close }, t("cancel")), save)));
  let tm = 0;
  const update = () => { clearTimeout(tm); tm = setTimeout(async () => {
    if (!text.value.trim()) { info.textContent = t("sheet_empty"); save.disabled = true; return; }
    const [n, d] = await invoke("sheet_stats", { text: text.value, bpm: +bpm.value || 120 });
    info.textContent = n ? t("sheet_stats", n, fmtTime(d)) : t("sheet_none"); save.disabled = !n;
  }, 120); };
  text.addEventListener("input", update); bpm.addEventListener("input", update);
  save.onclick = async () => {
    const path = await invoke("save_sheet", { name: name.value, bpm: +bpm.value || 120, text: text.value });
    close(); libTab = "txt"; document.querySelector("#page-library .seg").set("txt"); await refreshLibrary(); loadPath(path, false, true);
  };
  document.body.append(bd);
  grabKeyboard().then(() => setTimeout(() => text.focus(), 50));
}

// ================================================================ compact
function setCompact(on) {
  S.compact = on; set("compact", on);
  document.body.classList.toggle("compact", on);
  $("#expandBtn").style.display = on ? "" : "none";
  requestAnimationFrame(() => {
    const main = $(".main"), h = on ? [$(".header"), $("#kbdWrap"), $(".player")].reduce((a, x) => a + x.offsetHeight, 0) + 24 + 20 + 40 : 0;
    invoke("window_compact", { compact: on, height: h });
    kbdDirty = true; main.offsetHeight;
  });
}
$("#compactBtn").onclick = () => setCompact(true);
$("#expandBtn").onclick = () => setCompact(false);

// ============================================================ drag & drop
(async () => {
  try {
    const wv = window.__TAURI__.webview.getCurrentWebview();
    await wv.onDragDropEvent(async (ev) => {
      const p = ev.payload, d = $("#drop");
      if (p.type === "enter" || p.type === "over") { d.textContent = t("drop"); d.classList.add("show"); }
      else if (p.type === "drop") { d.classList.remove("show"); const first = await invoke("import_files", { paths: p.paths }); if (first) { libTab = first.toLowerCase().endsWith(".txt") ? "txt" : "midi"; document.querySelector("#page-library .seg").set(libTab); await refreshLibrary(); loadPath(first); } }
      else d.classList.remove("show");
    });
  } catch (e) { /* drag & drop unavailable */ }
})();

// ============================================================ live ticks
let lastVelSeq = 0;
function onTick(tk) {
  Object.assign(tick, tk); tickAt = performance.now();
  if (!seeking) { const p = tick.dur ? (tick.pos / tick.dur) * 1000 : 0; $("#seek").value = p; $("#posLbl").textContent = fmtTime(tick.pos); }
  updatePlayIcon();
  const pill = $("#focusPill"), on = !S.game_only || tick.roblox;
  pill.classList.toggle("on", on);
  pill.querySelector(".txt").textContent = !S.game_only ? t("any_window") : tick.roblox ? t("roblox_on") : t("roblox_off");
  const act = new Set(tick.active);
  if (act.size !== kbdActive.size || [...act].some((x) => !kbdActive.has(x)) || tick.pedal !== kbdPedal) { kbdActive = act; kbdPedal = tick.pedal; kbdDirty = true; }
  $("#modeChip").textContent = S.output_mode === "midiconnect" ? t("mode_mc") : `${t("mode_keys")} · ${S.keys88 ? 88 : 61}`;
  $("#npsChip").textContent = `${tick.nps + tick.live_nps} ${LANG === "ru" ? "нот/с" : "notes/s"}`;
  const sd = $("#statDropped"); if (sd) { sd.textContent = tick.dropped; $("#statRetrig").textContent = tick.retriggers; }
  const ln = $("#liveNps"); if (ln) ln.textContent = tick.live ? t("live_nps", tick.live_nps) : "";
  if (tick.vel && tick.vel_seq !== lastVelSeq) { lastVelSeq = tick.vel_seq; curve.live = tick.vel; curve.liveAt = performance.now(); }
}

function frame() {
  const now = performance.now();
  const p0 = tick.playing && !tick.gated ? tick.pos + ((now - tickAt) / 1000) * tick.tempo : tick.pos, pos = Math.min(p0, tick.dur || p0);
  const dt = fxStep(pos, now);
  if (kbdDirty) { kbdDirty = false; drawKeyboard(); }
  if (page === "visualizer") drawRoll(pos, dt, now);
  else { fx.parts.length = 0; fx.flashes.length = 0; }
  drawSeek(pos, dt, now);
  fx.hits.length = 0;
  if (pv.path && page === "library") drawPreview(now);
  if (page === "playback") drawCurve();
  requestAnimationFrame(frame);
}

// =================================================================== boot
(async function boot() {
  const info = await invoke("init");
  S = info.settings; LANG = S.language === "en" ? "en" : "ru";
  document.documentElement.lang = LANG;
  APP_VERSION = info.version || APP_VERSION;
  document.querySelector(".rail .logo")?.setAttribute("data-tip", t("logo_tip", AUTHOR));
  applyTheme();
  devices = info.devices;
  buildLibrary(); buildVisualizer(); buildPlayback(); buildLive(); buildSettings(); buildPlayer();
  showPage("library");
  renderHotkeyHints(); updateHeader();
  if (S.compact) setCompact(true);
  await refreshLibrary();
  if (info.hotkeys_failed.length) toast(t("hk_failed", info.hotkeys_failed.join(", ")), 6000);
  await listen("tick", (e) => onTick(e.payload));
  await listen("finished", () => onFinished());
  await listen("library_changed", () => autoRefreshLibrary());
  await listen("hotkey", (e) => {
    const a = e.payload;
    if (a === "play" && !song) togglePlay();   // Rust toggles natively when a song is loaded
    else if (a === "next") nextSong();
  });
  new ResizeObserver(() => (kbdDirty = true)).observe($("#kbdWrap"));
  requestAnimationFrame(frame);
})().catch((e) => { document.body.innerHTML = `<pre style="padding:20px;color:#f88">${e}</pre>`; });
