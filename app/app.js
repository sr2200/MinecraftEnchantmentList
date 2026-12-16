// 名前を付けた複数のチェック状態（データ）を、まとめて1つのキーに保存する
const PROFILES_KEY = "minecraft-enchantment-profiles";
// 以前の版が使っていたキー（チェック状態の配列が1つだけ入っている）。見つけたら「データ1」として引き継ぐ
const LEGACY_KEY = "minecraft-enchantment-checks";
const UNREADABLE_KEY = `${LEGACY_KEY}-unreadable`;
const DEFAULT_NAME = "データ1";
const MAX_NAME_LENGTH = 30;

const progress = document.querySelector("#progress");
const progressBar = document.querySelector("#progressBar");
const list = document.querySelector("#enchantmentList");
const searchInput = document.querySelector("#searchInput");
const missingOnly = document.querySelector("#missingOnly");
const profileSelect = document.querySelector("#profileSelect");
const newProfileButton = document.querySelector("#newProfileButton");
const renameProfileButton = document.querySelector("#renameProfileButton");
const deleteProfileButton = document.querySelector("#deleteProfileButton");
const exportButton = document.querySelector("#exportButton");
const importButton = document.querySelector("#importButton");
const importInput = document.querySelector("#importInput");
const clearButton = document.querySelector("#clearButton");
const statusMessage = document.querySelector("#status");
const scopeDialog = document.querySelector("#scopeDialog");
const scopeMessage = document.querySelector("#scopeMessage");
const scopeCurrentButton = document.querySelector("#scopeCurrentButton");
const scopeAllButton = document.querySelector("#scopeAllButton");
const scopeCancelButton = document.querySelector("#scopeCancelButton");

let enchantments = [];
let namesById = new Map();
let profiles = [{ name: DEFAULT_NAME, checked: new Set() }]; // [{ name, checked: Set }]
let currentName = DEFAULT_NAME;
// 保存先に入っているとわかっている、データごとのチェック状態（名前 → Set）。
// 保存に失敗している間に、この画面で変えた分を割り出すのに使う
let lastSaved = new Map();
let saveError = ""; // 保存に失敗している間のメッセージ。空なら保存できている
let notice = ""; // 消さずに残しておくお知らせ（保存データの控えの場所など）
let statusTimer;

function currentProfile() {
  return profiles.find((profile) => profile.name === currentName) ?? profiles[0];
}

function currentChecked() {
  return currentProfile().checked;
}

// 一覧にないIDも捨てずに持っておく（新しい版で増えたエンチャントのチェックを、古い版の画面が消さないため）。
// 一覧にないIDは、表示と件数から外すだけにする
function stringIdsOnly(ids) {
  return new Set(ids.filter((id) => typeof id === "string"));
}

function countKnown(ids) {
  return enchantments.filter((item) => ids.has(item.id)).length;
}

function cloneProfiles(source) {
  return source.map((profile) => ({ name: profile.name, checked: new Set(profile.checked) }));
}

function snapshot(source) {
  return new Map(source.map((profile) => [profile.name, new Set(profile.checked)]));
}

function defaultState() {
  return { profiles: [{ name: DEFAULT_NAME, checked: new Set() }], current: DEFAULT_NAME };
}

// 全部のデータ（保存の形・書き出しファイルの形）を読む。形がおかしければ Error を投げる
function parseProfiles(data) {
  if (!Array.isArray(data?.profiles) || data.profiles.length === 0) {
    throw new Error("データの一覧がありません");
  }
  const names = new Set();
  const parsed = data.profiles.map((profile) => {
    const name = typeof profile?.name === "string" ? profile.name.trim() : "";
    if (!name) throw new Error("名前のないデータがあります");
    if (names.has(name)) throw new Error(`「${name}」という名前のデータが2つあります`);
    if (!Array.isArray(profile.checked)) throw new Error(`「${name}」のチェック状態が配列ではありません`);
    names.add(name);
    return { name, checked: stringIdsOnly(profile.checked) };
  });
  const current = names.has(data.current) ? data.current : parsed[0].name;
  return { profiles: parsed, current };
}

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

// 保存してある全部のデータを読む。
// 保存がなければ { state: null, empty: true }、
// 読めない形なら上書きで失わないように控えを取り { state: null, backupKey } を返す
function loadStored() {
  let raw = null;
  try {
    raw = localStorage.getItem(PROFILES_KEY);
  } catch {
    return { state: null, empty: true };
  }
  if (raw === null) return { state: null, empty: true };

  try {
    return { state: parseProfiles(JSON.parse(raw)) };
  } catch {
    return { state: null, backupKey: backupUnreadable(raw) };
  }
}

// 以前の版の保存（チェック状態の配列1つ）を「データ1」として読む
function loadLegacy() {
  let raw = null;
  try {
    raw = localStorage.getItem(LEGACY_KEY);
  } catch {
    return { state: null, empty: true };
  }
  if (raw === null) return { state: null, empty: true };

  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) {
      return { state: { profiles: [{ name: DEFAULT_NAME, checked: stringIdsOnly(saved) }], current: DEFAULT_NAME } };
    }
  } catch {
    // 下で控えを取る
  }
  return { state: null, backupKey: backupUnreadable(raw) };
}

function backupNote(backupKey) {
  return backupKey ? `（元のデータは ${backupKey} に控えました）` : "";
}

// 今の状態を保存する。失敗したら例外を投げる
function writeState() {
  const data = {
    version: 2,
    current: currentName,
    profiles: profiles.map((profile) => ({ name: profile.name, checked: [...profile.checked] })),
  };
  localStorage.setItem(PROFILES_KEY, JSON.stringify(data));
  lastSaved = snapshot(profiles);
  // 新しい形で保存できたので、以前の版のキーはもう要らない（消せなくても保存はできている）
  try {
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // そのままにする
  }
  if (saveError) {
    saveError = "";
    showPersistentStatus();
  }
}

// チェックの付け外しや、データの切り替えを保存する。
// 失敗しても画面の状態はそのまま保ち、保存できるまでエラーを出し続ける
function saveChecked() {
  try {
    writeState();
    return true;
  } catch (error) {
    saveError = `チェック状態を保存できませんでした：${error.message}`;
    showPersistentStatus();
    return false;
  }
}

// データの作成・名前変更・削除などをして保存する。保存に失敗したら、変える前に戻す
function commitChange(apply, failMessage) {
  const before = { profiles: cloneProfiles(profiles), current: currentName };
  apply();
  try {
    writeState();
    return true;
  } catch (error) {
    profiles = before.profiles;
    currentName = before.current;
    setStatus(`${failMessage}：${error.message}`);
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

// 「今のデータだけ」か「全部」かを選んでもらう。選んだ方の "current" / "all"、やめたら null を返す。
// ボタンを押したその場で結果を返すので、そのあとに共有シートを開いても、ユーザーの操作として扱われる
function chooseScope(message, { currentLabel, allLabel, allDanger = false }) {
  scopeMessage.textContent = message;
  scopeCurrentButton.textContent = currentLabel;
  scopeAllButton.textContent = allLabel;
  scopeAllButton.classList.toggle("danger", allDanger);

  return new Promise((resolve) => {
    const finish = (value) => {
      scopeCurrentButton.onclick = null;
      scopeAllButton.onclick = null;
      scopeCancelButton.onclick = null;
      scopeDialog.onclose = null;
      if (scopeDialog.open) scopeDialog.close();
      resolve(value);
    };
    scopeCurrentButton.onclick = () => finish("current");
    scopeAllButton.onclick = () => finish("all");
    scopeCancelButton.onclick = () => finish(null);
    scopeDialog.onclose = () => finish(null); // Esc キーなどで閉じたとき
    scopeDialog.showModal();
    scopeCancelButton.focus();
  });
}

// 検索用に表記をそろえる（全角半角・大文字小文字・カタカナをひらがなに）
function normalizeForSearch(text) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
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
  const count = countKnown(currentChecked());
  progress.textContent = `${count} / ${enchantments.length} 入手済み`;
  progressBar.max = Math.max(enchantments.length, 1);
  progressBar.value = count;
}

// データを選ぶ欄を作り直す（名前と入手数を出す）
function renderProfiles() {
  profileSelect.replaceChildren(...profiles.map((profile) => {
    const option = document.createElement("option");
    option.value = profile.name;
    option.textContent = `${profile.name}（${countKnown(profile.checked)} / ${enchantments.length}）`;
    return option;
  }));
  profileSelect.value = currentProfile().name;
  deleteProfileButton.disabled = profiles.length <= 1;
}

function render() {
  const checked = currentChecked();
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

// データを変えたあとに、画面全体を描き直す
function renderAll() {
  renderProfiles();
  updateProgress();
  render();
}

function onToggle(item, input, card) {
  const checked = currentChecked();
  if (input.checked) checked.add(item.id);
  else checked.delete(item.id);
  saveChecked();
  card.classList.toggle("checked", input.checked);
  updateProgress();
  renderProfiles();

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

// データの名前を確かめる。問題があればメッセージ、なければ null を返す
function nameProblem(name, exceptName = null) {
  if (!name) return "名前を入れてください";
  if (name.length > MAX_NAME_LENGTH) return `名前は ${MAX_NAME_LENGTH} 文字までにしてください`;
  if (name !== exceptName && profiles.some((profile) => profile.name === name)) {
    return `「${name}」という名前のデータはすでにあります`;
  }
  return null;
}

// 名前を聞く。やめたら null を返す。名前に問題があれば、理由を出して聞き直す
function askName(message, initial, exceptName = null) {
  let value = initial;
  for (;;) {
    const answer = prompt(message, value);
    if (answer === null) return null;
    const name = answer.trim();
    const problem = nameProblem(name, exceptName);
    if (!problem) return name;
    alert(problem);
    value = name;
  }
}

function unusedDefaultName() {
  for (let i = profiles.length + 1; ; i++) {
    const name = `データ${i}`;
    if (!profiles.some((profile) => profile.name === name)) return name;
  }
}

profileSelect.addEventListener("change", () => {
  currentName = profileSelect.value;
  saveChecked(); // 次に開いたときも、このデータから始めるため
  renderAll();
  setStatus(`「${currentName}」に切り替えました`);
});

newProfileButton.addEventListener("click", () => {
  const name = askName("新しいデータの名前", unusedDefaultName());
  if (name === null) return;
  const ok = commitChange(() => {
    profiles.push({ name, checked: new Set() });
    currentName = name;
  }, "データを作れませんでした");
  renderAll();
  if (ok) setStatus(`「${name}」を作りました`);
});

renameProfileButton.addEventListener("click", () => {
  const oldName = currentProfile().name;
  const name = askName(`「${oldName}」の新しい名前`, oldName, oldName);
  if (name === null || name === oldName) return;
  const ok = commitChange(() => {
    currentProfile().name = name;
    currentName = name;
  }, "名前を変えられませんでした");
  renderAll();
  if (ok) setStatus(`「${oldName}」を「${name}」に変えました`);
});

deleteProfileButton.addEventListener("click", () => {
  if (profiles.length <= 1) return;
  const profile = currentProfile();
  const ok = confirm(
    `データ「${profile.name}」（${countKnown(profile.checked)} 件のチェック）を削除します。\n`
    + "元に戻せません。残したい場合は、先に「JSONで書き出し」をしてください。よろしいですか？",
  );
  if (!ok) return;

  const index = profiles.indexOf(profile);
  const deleted = commitChange(() => {
    profiles = profiles.filter((item) => item !== profile);
    currentName = profiles[Math.min(index, profiles.length - 1)].name;
  }, "データを削除できませんでした");
  renderAll();
  if (deleted) setStatus(`「${profile.name}」を削除しました`);
});

// iPad・iPhone のホーム画面から開いているか。iPadOS の Safari は Mac として名乗るので、タッチ対応かどうかでも見分ける
function isAppleHomeScreenApp() {
  const isAppleTouch = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isStandalone = navigator.standalone === true
    || window.matchMedia("(display-mode: standalone)").matches;
  return isAppleTouch && isStandalone;
}

// ファイル名に使えない文字を置き換える
function safeFileName(name) {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
}

async function saveFile(fileName, data) {
  const file = new File([JSON.stringify(data, null, 2)], fileName, { type: "application/json" });

  // iPad・iPhone のホーム画面から開いたアプリでは <a download> が動かないことがあるため、共有シートでファイルを渡す
  if (isAppleHomeScreenApp() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "done";
    } catch (error) {
      if (error.name === "AbortError") return "aborted";
      throw error;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "done";
}

exportButton.addEventListener("click", async () => {
  // 一覧を読み込めていないときに書き出すと、空のバックアップで上書きしてしまうため止める
  if (enchantments.length === 0) {
    setStatus("エンチャント一覧が読み込まれていないため、書き出せません");
    return;
  }

  const profile = currentProfile();
  // データが1つだけなら、聞かずに今のデータを書き出す
  const scope = profiles.length === 1 ? "current" : await chooseScope(
    "どのデータを書き出しますか？",
    { currentLabel: `今のデータだけ（${profile.name}）`, allLabel: `全部（${profiles.length} 件）` },
  );
  if (scope === null) {
    setStatus("書き出しを取り消しました");
    return;
  }

  const exportedAt = new Date().toISOString();
  // 今のデータだけのファイルは checked 配列を持つので、以前の版でも読み込める
  const [fileName, data, label] = scope === "all"
    ? [
      "minecraft-enchantment-checks-all.json",
      {
        version: 2,
        exportedAt,
        current: currentName,
        profiles: profiles.map((item) => ({ name: item.name, checked: [...item.checked] })),
      },
      `全部のデータ（${profiles.length} 件）`,
    ]
    : [
      `minecraft-enchantment-checks-${safeFileName(profile.name)}.json`,
      { version: 2, exportedAt, name: profile.name, checked: [...profile.checked] },
      `「${profile.name}」`,
    ];

  try {
    const result = await saveFile(fileName, data);
    setStatus(result === "aborted" ? "書き出しを取り消しました" : `${label}を書き出しました`);
  } catch (error) {
    setStatus(`書き出しに失敗しました：${error.message}`);
  }
});

importButton.addEventListener("click", () => importInput.click());

// 1つのデータのファイル（以前の版の形も含む）を今のデータに読み込む。
// 取り消したら "cancelled"、読み込んだら保存できたかどうか（true / false）を返す
function importCurrent(ids) {
  const profile = currentProfile();
  const imported = stringIdsOnly(ids);
  const knownCount = countKnown(imported);
  const unknownCount = imported.size - knownCount;
  const invalidCount = ids.filter((id) => typeof id !== "string").length;
  const notes = [
    unknownCount > 0 ? `${unknownCount} 件は今の一覧にないため表示されません（データには残します）` : "",
    invalidCount > 0 ? `${invalidCount} 件はIDとして読めないため無視します` : "",
  ].filter(Boolean).map((note) => `\n（${note}）`).join("");

  const ok = confirm(
    `${knownCount} 件のチェック状態を「${profile.name}」に読み込みます。${notes}\n`
    + `「${profile.name}」のチェック状態（${countKnown(profile.checked)} 件）は置き換えられます。よろしいですか？`,
  );
  if (!ok) return "cancelled";

  profile.checked = imported;
  return saveChecked();
}

// 全部のデータのファイルを読み込み、今のデータを全部置き換える。返す値は importCurrent と同じ
function importAll(data) {
  const state = parseProfiles(data);
  const listText = state.profiles
    .map((profile) => `・${profile.name}（${countKnown(profile.checked)} 件）`)
    .join("\n");
  const ok = confirm(
    `${state.profiles.length} 件のデータを読み込みます。\n${listText}\n`
    + `今のデータ（${profiles.length} 件）はすべて置き換えられます。よろしいですか？`,
  );
  if (!ok) return "cancelled";

  profiles = state.profiles;
  currentName = state.current;
  return saveChecked();
}

importInput.addEventListener("change", async () => {
  const file = importInput.files[0];
  if (!file) return;

  try {
    if (enchantments.length === 0) {
      throw new Error("エンチャント一覧が読み込まれていません");
    }

    const data = JSON.parse(await file.text());
    let result;
    if (Array.isArray(data?.profiles)) {
      result = importAll(data);
    } else {
      const ids = Array.isArray(data) ? data : data?.checked;
      if (!Array.isArray(ids)) throw new Error("チェック状態の形式ではありません");
      result = importCurrent(ids);
    }

    if (result === "cancelled") {
      setStatus("読み込みを取り消しました");
      return;
    }
    renderAll();
    if (result) {
      setNotice(""); // 読み込みで状態を取り直したので、前のお知らせは消す
      setStatus("チェック状態を読み込みました");
    }
  } catch (error) {
    setStatus(`読み込みに失敗しました：${error.message}`);
  } finally {
    importInput.value = "";
  }
});

// このアプリが localStorage に保存したもの（全部のデータ、以前の版のチェック状態、読めなかったデータの控え）の名前
function storedKeys() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key === PROFILES_KEY || key === LEGACY_KEY || key?.startsWith(UNREADABLE_KEY)) keys.push(key);
  }
  return keys;
}

clearButton.addEventListener("click", async () => {
  const profile = currentProfile();
  let backupCount = 0;
  try {
    backupCount = storedKeys().filter((key) => key.startsWith(UNREADABLE_KEY)).length;
  } catch {
    // 数えられなくても続ける
  }
  const backupLine = backupCount > 0 ? `\n「全部」では、読めなかったデータの控え（${backupCount} 件）も消します。` : "";
  const scope = await chooseScope(
    `「今のデータだけ」は「${profile.name}」のチェック（${countKnown(profile.checked)} 件）をすべて外します。\n`
    + `「全部」は ${profiles.length} 件のデータをすべて消し、空の「${DEFAULT_NAME}」だけにします。${backupLine}\n`
    + "どちらも元に戻せません。残したい場合は、先に「JSONで書き出し」をしてください。",
    { currentLabel: "今のデータだけ", allLabel: "全部消す", allDanger: true },
  );
  if (scope === null) {
    setStatus("消すのを取り消しました");
    return;
  }

  if (scope === "current") {
    const ok = commitChange(() => {
      profile.checked = new Set();
    }, "チェックを外せませんでした");
    renderAll();
    if (ok) setStatus(`「${profile.name}」のチェックをすべて外しました`);
    return;
  }

  try {
    storedKeys().forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    setStatus(`保存データを消せませんでした：${error.message}`);
    return;
  }

  ({ profiles, current: currentName } = defaultState());
  lastSaved = new Map();
  saveError = "";
  setNotice("");
  saveChecked(); // 空の「データ1」を保存しておく
  renderAll();
  setStatus("保存データを全部消しました");
});

searchInput.addEventListener("input", render);
missingOnly.addEventListener("change", render);

// 別のタブやインストールしたアプリで保存されたら、そちらの内容に合わせる（上書きで消さないため）
window.addEventListener("storage", (event) => {
  if (enchantments.length === 0) return;
  if (event.key !== null && event.key !== PROFILES_KEY) return;
  const loaded = loadStored();
  // 全部消された（保存がない）ときは、空の状態に合わせる
  const stored = loaded.empty ? defaultState() : loaded.state;
  if (stored === null) {
    // 別の画面が読めない形で保存した。この画面の状態はそのまま保つ（空で置き換えて上書きしないため）
    setNotice(`別の画面で保存されたデータを読めなかったため、この画面のデータをそのまま使います${backupNote(loaded.backupKey)}`);
    return;
  }
  setNotice(""); // 正常なデータで同期できたので、前のお知らせは消す

  // この画面で見ているデータは、別の画面でも残っていればそのまま見続ける
  const keepName = stored.profiles.some((profile) => profile.name === currentName);

  if (saveError) {
    // この画面で変えた分はまだ保存できていない。データごとに、最後に保存できた状態からの差分（付けた分と外した分）
    // だけを、別の画面の内容に重ねて保存し直す（単純に足し合わせると、別の画面で外したチェックが元に戻ってしまうため）
    const pending = profiles;
    const base = lastSaved;
    profiles = stored.profiles;
    lastSaved = snapshot(stored.profiles);
    pending.forEach((local) => {
      const target = profiles.find((profile) => profile.name === local.name);
      if (!target) return;
      const saved = base.get(local.name) ?? new Set();
      const added = [...local.checked].filter((id) => !saved.has(id));
      const removed = new Set([...saved].filter((id) => !local.checked.has(id)));
      target.checked = new Set([...target.checked, ...added].filter((id) => !removed.has(id)));
    });
    if (!keepName) currentName = stored.current;
    saveChecked();
  } else {
    profiles = stored.profiles;
    lastSaved = snapshot(stored.profiles);
    if (!keepName) currentName = stored.current;
  }
  renderProfiles();
  updateProgress();
  renderKeepingFocus();
});

async function initialize() {
  try {
    const response = await fetch("./enchantments.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    enchantments = await response.json();
    namesById = new Map(enchantments.map((item) => [item.id, item.japaneseName]));

    let loaded = loadStored();
    let migrated = false;
    if (loaded.empty) {
      loaded = loadLegacy();
      migrated = loaded.state !== null;
    }
    const state = loaded.state ?? defaultState();
    profiles = state.profiles;
    currentName = state.current;
    lastSaved = loaded.state ? snapshot(profiles) : new Map();
    if (loaded.state === null && !loaded.empty) {
      setNotice(`保存データを読めなかったため、空の状態で始めます${backupNote(loaded.backupKey)}`);
    }
    // 以前の版の保存を引き継いだら、新しい形で保存し直す（以前のキーは writeState が消す）
    if (migrated) saveChecked();

    renderAll();
    [profileSelect, newProfileButton, renameProfileButton, exportButton, importButton, clearButton]
      .forEach((element) => { element.disabled = false; });
    deleteProfileButton.disabled = profiles.length <= 1;
  } catch (error) {
    progress.textContent = "データを読み込めませんでした";
    setNotice(`enchantments.json の読み込みに失敗しました：${error.message}`);
  }
}

initialize();
