const STORAGE_KEY = "minecraft-enchantment-checks";

const progress = document.querySelector("#progress");
const progressBar = document.querySelector("#progressBar");
const list = document.querySelector("#enchantmentList");
const searchInput = document.querySelector("#searchInput");
const missingOnly = document.querySelector("#missingOnly");
const exportButton = document.querySelector("#exportButton");
const importButton = document.querySelector("#importButton");
const importInput = document.querySelector("#importInput");
const clearButton = document.querySelector("#clearButton");
const statusMessage = document.querySelector("#status");

let enchantments = [];
let namesById = new Map();
let checked = new Set();
// 保存先に入っているとわかっているチェック状態。保存に失敗している間に、この画面で変えた分を割り出すのに使う
let lastSaved = new Set();
let saveError = ""; // 保存に失敗している間のメッセージ。空なら保存できている
let notice = ""; // 消さずに残しておくお知らせ（保存データの控えの場所など）
let statusTimer;

// 一覧にないIDも捨てずに持っておく（新しい版で増えたエンチャントのチェックを、古い版の画面が消さないため）。
// 一覧にないIDは、表示と件数から外すだけにする
function stringIdsOnly(ids) {
  return new Set(ids.filter((id) => typeof id === "string"));
}

function countKnown(ids) {
  return enchantments.filter((item) => ids.has(item.id)).length;
}

const UNREADABLE_KEY = `${STORAGE_KEY}-unreadable`;

// 読めない保存データを別の名前で控え、控えた名前を返す（控えられなければ null）。
// 同じ内容の控えがすでにあればそれを使い、別の内容の控えは上書きしない
function backupUnreadable(raw) {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(UNREADABLE_KEY) && localStorage.getItem(key) === raw) return key;
    }
    const key = localStorage.getItem(UNREADABLE_KEY) === null
      ? UNREADABLE_KEY
      : `${UNREADABLE_KEY}-${Date.now()}`;
    localStorage.setItem(key, raw);
    return key;
  } catch {
    return null;
  }
}

// 保存してあるチェック状態を読む。
// 読めない形なら、上書きで失わないように控えを取り { ids: null, backupKey } を返す
function loadChecked() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { ids: new Set() };
  }
  if (raw === null) return { ids: new Set() };

  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) return { ids: stringIdsOnly(saved) };
  } catch {
    // 下で控えを取る
  }
  return { ids: null, backupKey: backupUnreadable(raw) };
}

function backupNote(backupKey) {
  return backupKey ? `（元のデータは ${backupKey} に控えました）` : "";
}

function saveChecked() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...checked]));
    lastSaved = new Set(checked);
    if (saveError) {
      saveError = "";
      showPersistentStatus();
    }
    return true;
  } catch (error) {
    saveError = `チェック状態を保存できませんでした：${error.message}`;
    showPersistentStatus();
    return false;
  }
}

// 残しておくメッセージ（保存エラーを優先し、なければお知らせ）を表示する
function showPersistentStatus() {
  clearTimeout(statusTimer);
  statusMessage.textContent = saveError || notice;
}

function setNotice(message) {
  notice = message;
  showPersistentStatus();
}

// 一時的なメッセージを出す。5秒後に、残しておくメッセージへ戻す
function setStatus(message) {
  clearTimeout(statusTimer);
  statusMessage.textContent = message;
  statusTimer = setTimeout(showPersistentStatus, 5000);
}

// 検索用に表記をそろえる（全角半角・大文字小文字・カタカナをひらがなに）
function normalizeForSearch(text) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function conflictNames(ids) {
  return ids.map((id) => namesById.get(id) ?? id).join("、");
}

function updateProgress() {
  const count = countKnown(checked);
  progress.textContent = `${count} / ${enchantments.length} 入手済み`;
  progressBar.max = Math.max(enchantments.length, 1);
  progressBar.value = count;
}

function render() {
  const query = normalizeForSearch(searchInput.value.trim());
  const grouped = new Map();

  enchantments.forEach((item) => {
    if (missingOnly.checked && checked.has(item.id)) return;
    if (query && !normalizeForSearch(`${item.japaneseName} ${item.englishName} ${item.id}`).includes(query)) return;

    if (!grouped.has(item.category)) grouped.set(item.category, []);
    grouped.get(item.category).push(item);
  });

  list.replaceChildren();

  if (grouped.size === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    const allCollected = enchantments.length > 0 && countKnown(checked) === enchantments.length;
    empty.textContent = missingOnly.checked && !query && allCollected
      ? "すべて入手済みです"
      : "該当するエンチャントはありません";
    list.append(empty);
    return;
  }

  grouped.forEach((items, category) => {
    const section = document.createElement("section");
    section.className = "category";

    const heading = document.createElement("h2");
    heading.textContent = category;
    section.append(heading);

    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = `enchantment-card${checked.has(item.id) ? " checked" : ""}`;

      const input = document.createElement("input");
      input.type = "checkbox";
      input.id = `check-${item.id}`;
      input.checked = checked.has(item.id);
      input.addEventListener("change", () => onToggle(item, input, card));

      const label = document.createElement("label");
      label.htmlFor = input.id;
      label.innerHTML = `
        <span class="name-line">
          <span class="japanese-name">${escapeHtml(item.japaneseName)}</span>
          <span class="english-name">${escapeHtml(item.englishName)}</span>
          <span class="level">最大Lv ${escapeHtml(item.maxLevel)}</span>
          <span class="id">${escapeHtml(item.id)}</span>
        </span>
        <span class="details">
          ${item.targets ? `<span>対象：${escapeHtml(item.targets)}</span>` : ""}
          ${item.anvilOnly ? `<span>金床のみ：${escapeHtml(item.anvilOnly)}</span>` : ""}
          ${item.conflicts.length ? `<span>競合：${escapeHtml(conflictNames(item.conflicts))}</span>` : ""}
          ${item.notes ? `<span>備考：${escapeHtml(item.notes)}</span>` : ""}
        </span>
      `;

      card.append(input, label);
      section.append(card);
    });

    list.append(section);
  });
}

function onToggle(item, input, card) {
  if (input.checked) checked.add(item.id);
  else checked.delete(item.id);
  saveChecked();
  card.classList.toggle("checked", input.checked);
  updateProgress();

  // 「未入手のみ表示」中は入手済みにした行を消す
  if (missingOnly.checked && input.checked) renderKeepingFocus();
}

// 描き直すとチェックボックスが作り直されるので、フォーカスを元の行へ戻す。
// 元の行が消えていたら次の行（なければ前の行、それもなければ検索欄）へ移す
function renderKeepingFocus() {
  const active = document.activeElement;
  const inList = Boolean(active) && list.contains(active);
  const order = [...list.querySelectorAll('input[type="checkbox"]')].map((box) => box.id);
  const index = order.indexOf(active?.id);

  render();
  if (!inList) return;

  const candidates = index < 0
    ? []
    : [...order.slice(index), ...order.slice(0, index).reverse()];
  const target = candidates.map((id) => document.getElementById(id)).find(Boolean);
  (target ?? searchInput).focus();
}

// iPad・iPhone のホーム画面から開いているか。iPadOS の Safari は Mac として名乗るので、タッチ対応かどうかでも見分ける
function isAppleHomeScreenApp() {
  const isAppleTouch = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isStandalone = navigator.standalone === true
    || window.matchMedia("(display-mode: standalone)").matches;
  return isAppleTouch && isStandalone;
}

exportButton.addEventListener("click", async () => {
  // 一覧を読み込めていないときに書き出すと、空のバックアップで上書きしてしまうため止める
  if (enchantments.length === 0) {
    setStatus("エンチャント一覧が読み込まれていないため、書き出せません");
    return;
  }

  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    checked: [...checked],
  };
  const fileName = "minecraft-enchantment-checks.json";
  const file = new File([JSON.stringify(backup, null, 2)], fileName, { type: "application/json" });

  // iPad・iPhone のホーム画面から開いたアプリでは <a download> が動かないことがあるため、共有シートでファイルを渡す
  if (isAppleHomeScreenApp() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      setStatus("チェック状態を書き出しました");
    } catch (error) {
      setStatus(error.name === "AbortError" ? "書き出しを取り消しました" : `書き出しに失敗しました：${error.message}`);
    }
    return;
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus("チェック状態を書き出しました");
});

importButton.addEventListener("click", () => importInput.click());

importInput.addEventListener("change", async () => {
  const file = importInput.files[0];
  if (!file) return;

  try {
    if (enchantments.length === 0) {
      throw new Error("エンチャント一覧が読み込まれていません");
    }

    const backup = JSON.parse(await file.text());
    const ids = Array.isArray(backup) ? backup : backup?.checked;
    if (!Array.isArray(ids)) throw new Error("チェック状態の配列形式ではありません");

    const imported = stringIdsOnly(ids);
    const knownCount = countKnown(imported);
    const unknownCount = imported.size - knownCount;
    const invalidCount = ids.filter((id) => typeof id !== "string").length;
    const notes = [
      unknownCount > 0 ? `${unknownCount} 件は今の一覧にないため表示されません（データには残します）` : "",
      invalidCount > 0 ? `${invalidCount} 件はIDとして読めないため無視します` : "",
    ].filter(Boolean).map((note) => `\n（${note}）`).join("");

    const ok = confirm(
      `${knownCount} 件のチェック状態を読み込みます。${notes}\n現在のチェック状態（${countKnown(checked)} 件）は置き換えられます。よろしいですか？`,
    );
    if (!ok) {
      setStatus("読み込みを取り消しました");
      return;
    }

    checked = imported;
    const saved = saveChecked();
    updateProgress();
    render();
    if (saved) {
      setNotice(""); // 読み込みで状態を取り直したので、前のお知らせは消す
      setStatus("チェック状態を読み込みました");
    }
  } catch (error) {
    setStatus(`読み込みに失敗しました：${error.message}`);
  } finally {
    importInput.value = "";
  }
});

// このアプリが localStorage に保存したもの（チェック状態と、読めなかったデータの控え）の名前
function storedKeys() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key === STORAGE_KEY || key?.startsWith(UNREADABLE_KEY)) keys.push(key);
  }
  return keys;
}

clearButton.addEventListener("click", () => {
  try {
    const keys = storedKeys();
    const backupCount = keys.filter((key) => key !== STORAGE_KEY).length;
    const backupLine = backupCount > 0 ? `\n読めなかったデータの控え（${backupCount} 件）も消します。` : "";
    const ok = confirm(
      `保存データを消し、チェック状態（${countKnown(checked)} 件）をすべて外します。${backupLine}\n`
      + "元に戻せません。残したい場合は、先に「JSONで書き出し」をしてください。よろしいですか？",
    );
    if (!ok) {
      setStatus("消すのを取り消しました");
      return;
    }

    keys.forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    setStatus(`保存データを消せませんでした：${error.message}`);
    return;
  }

  checked = new Set();
  lastSaved = new Set();
  saveError = "";
  setNotice("");
  updateProgress();
  render();
  setStatus("保存データを消しました");
});

searchInput.addEventListener("input", render);
missingOnly.addEventListener("change", render);

// 別のタブやインストールしたアプリで保存されたら、そちらの内容に合わせる（上書きで消さないため）
window.addEventListener("storage", (event) => {
  if (enchantments.length === 0) return;
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  const { ids: stored, backupKey } = loadChecked();
  if (stored === null) {
    // 別の画面が読めない形で保存した。この画面のチェック状態はそのまま保つ（空で置き換えて上書きしないため）
    setNotice(`別の画面で保存されたデータを読めなかったため、この画面のチェック状態をそのまま使います${backupNote(backupKey)}`);
    return;
  }
  setNotice(""); // 正常なデータで同期できたので、前のお知らせは消す

  if (saveError) {
    // この画面で変えた分はまだ保存できていない。最後に保存できた状態からの差分（付けた分と外した分）だけを、
    // 別の画面の内容に重ねて保存し直す（単純に足し合わせると、別の画面で外したチェックが元に戻ってしまうため）
    const added = [...checked].filter((id) => !lastSaved.has(id));
    const removed = new Set([...lastSaved].filter((id) => !checked.has(id)));
    checked = new Set([...stored, ...added].filter((id) => !removed.has(id)));
    lastSaved = stored;
    saveChecked();
  } else {
    checked = stored;
    lastSaved = new Set(stored);
  }
  updateProgress();
  renderKeepingFocus();
});

async function initialize() {
  try {
    const response = await fetch("./enchantments.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    enchantments = await response.json();
    namesById = new Map(enchantments.map((item) => [item.id, item.japaneseName]));

    const { ids, backupKey } = loadChecked();
    checked = ids ?? new Set();
    lastSaved = new Set(checked);
    if (ids === null) {
      setNotice(`保存データを読めなかったため、空の状態で始めます${backupNote(backupKey)}`);
    }

    updateProgress();
    render();
    exportButton.disabled = false;
    importButton.disabled = false;
    clearButton.disabled = false;
  } catch (error) {
    progress.textContent = "データを読み込めませんでした";
    setNotice(`enchantments.json の読み込みに失敗しました：${error.message}`);
  }
}

initialize();
