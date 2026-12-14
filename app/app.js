const STORAGE_KEY = "minecraft-enchantment-checks";

const progress = document.querySelector("#progress");
const progressBar = document.querySelector("#progressBar");
const list = document.querySelector("#enchantmentList");
const searchInput = document.querySelector("#searchInput");
const missingOnly = document.querySelector("#missingOnly");
const exportButton = document.querySelector("#exportButton");
const importButton = document.querySelector("#importButton");
const importInput = document.querySelector("#importInput");
const statusMessage = document.querySelector("#status");

let enchantments = [];
let namesById = new Map();
let checked = new Set();
let saveError = ""; // 保存に失敗している間のメッセージ。空なら保存できている
let statusTimer;

function knownIdsOnly(ids) {
  const knownIds = new Set(enchantments.map((item) => item.id));
  return new Set(ids.filter((id) => typeof id === "string" && knownIds.has(id)));
}

// 一覧にないID（古いデータや壊れた値）は捨てる。一覧の読み込み後に呼ぶこと
function loadChecked() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return knownIdsOnly(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function saveChecked() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...checked]));
    if (saveError) {
      saveError = "";
      setStatus("");
    }
    return true;
  } catch (error) {
    saveError = `チェック状態を保存できませんでした：${error.message}`;
    setStatus(saveError, { sticky: true });
    return false;
  }
}

// sticky でないメッセージは数秒で消す。保存に失敗している間は、消えたあとに保存エラーを出し直す
function setStatus(message, { sticky = false } = {}) {
  clearTimeout(statusTimer);
  statusMessage.textContent = message || saveError;
  if (message && !sticky) {
    statusTimer = setTimeout(() => {
      statusMessage.textContent = saveError;
    }, 5000);
  }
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
  const count = enchantments.filter((item) => checked.has(item.id)).length;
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
    const allCollected = enchantments.length > 0 && checked.size > 0
      && enchantments.every((item) => checked.has(item.id));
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

  if (!missingOnly.checked || !input.checked) return;

  // 「未入手のみ表示」中は入手済みにした行を消す。キーボード操作のためにフォーカスを次の行へ移す
  const boxes = [...list.querySelectorAll('input[type="checkbox"]')];
  const next = boxes[boxes.indexOf(input) + 1] ?? boxes[boxes.indexOf(input) - 1];
  const nextId = next?.id;
  render();
  if (nextId) document.getElementById(nextId)?.focus();
  else searchInput.focus();
}

exportButton.addEventListener("click", () => {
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
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "minecraft-enchantment-checks.json";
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

    const imported = knownIdsOnly(ids);
    const ignored = ids.filter((id) => !imported.has(id)).length;
    const ignoredNote = ignored > 0 ? `\n（${ignored} 件は一覧にないため無視します）` : "";

    const ok = confirm(
      `${imported.size} 件のチェック状態を読み込みます。${ignoredNote}\n現在のチェック状態（${checked.size} 件）は置き換えられます。よろしいですか？`,
    );
    if (!ok) {
      setStatus("読み込みを取り消しました");
      return;
    }

    checked = imported;
    const saved = saveChecked();
    updateProgress();
    render();
    if (saved) setStatus("チェック状態を読み込みました");
  } catch (error) {
    setStatus(`読み込みに失敗しました：${error.message}`);
  } finally {
    importInput.value = "";
  }
});

searchInput.addEventListener("input", render);
missingOnly.addEventListener("change", render);

// 別のタブやインストールしたアプリで保存されたら、そちらの内容に合わせる（上書きで消さないため）
window.addEventListener("storage", (event) => {
  if (enchantments.length === 0) return;
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  checked = loadChecked();
  updateProgress();

  // 描き直すとチェックボックスが作り直されるので、フォーカスを元の要素へ戻す
  const focusedId = document.activeElement?.id;
  render();
  if (focusedId) document.getElementById(focusedId)?.focus();
});

async function initialize() {
  try {
    const response = await fetch("./enchantments.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    enchantments = await response.json();
    namesById = new Map(enchantments.map((item) => [item.id, item.japaneseName]));

    checked = loadChecked();
    // 一覧にないIDを捨てた結果を保存し直す
    let stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // 読めない環境では何もしない（loadChecked が空の状態を返している）
    }
    if (stored !== null && stored !== JSON.stringify([...checked])) saveChecked();

    updateProgress();
    render();
    exportButton.disabled = false;
    importButton.disabled = false;
  } catch (error) {
    progress.textContent = "データを読み込めませんでした";
    setStatus(`enchantments.json の読み込みに失敗しました：${error.message}`, { sticky: true });
  }
}

initialize();
