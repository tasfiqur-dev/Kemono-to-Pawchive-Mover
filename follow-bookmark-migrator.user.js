// ==UserScript==
// @name         Kemono → Pawchive Mover (Following & Bookmarks)
// @name:en      Kemono → Pawchive Mover (Following & Bookmarks)
// @name:zh-CN   Kemono → Pawchive 搬家助手（关注与收藏）
// @name:zh-TW   Kemono → Pawchive 搬家助手（關注與收藏）
// @name:ja      Kemono → Pawchive お引っ越しツール（フォロー＆ブックマーク）
// @namespace    kemono-pawchive-mover
// @author       Misery
// @version      1.1.0
// @description  Migrate your following list (artists) and bookmarks (posts) between kemono.cr and pawchive.st. The script remembers your data across both sites — no file needed. JSON export/import is optional.
// @description:zh-CN 在 kemono.cr 与 pawchive.st 之间迁移关注的作者与收藏的帖子。脚本会跨站点记住数据，无需文件。JSON 导出/导入为可选。
// @description:zh-TW 在 kemono.cr 與 pawchive.st 之間遷移關注的作者與收藏的貼文。腳本會跨站點記住資料，無需檔案。JSON 匯出/匯入為選用。
// @description:ja   kemono.cr と pawchive.st の間でフォロー（作者）とブックマーク（投稿）を移行します。データはサイトをまたいで保持され、ファイル不要。JSON の書出/取込は任意です。
// @match        https://kemono.cr/*
// @match        https://kemono.su/*
// @match        https://pawchive.st/*
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_download
// @grant        GM_registerMenuCommand
// @license      MIT
// ==/UserScript==

(function () {
    'use strict';

    /* ============================================================
     * Config
     * ========================================================== */
    const KEMONO_SERVER = 'https://kemono.cr/api/v1';
    const PAWCHIVE_SERVER = 'https://pawchive.st/api/v1';
    const isKemono = /kemono/.test(location.hostname);
    const SERVER = isKemono ? KEMONO_SERVER : PAWCHIVE_SERVER;

    // Header trick carried over from the reference script.
    const HEADERS = { accept: isKemono ? 'text/css' : '*/*' };

    const STORAGE_LANG = 'fbm_lang';
    const STORAGE_CAPTURE = 'fbm_capture';

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    /* ---------- cross-domain storage (shared by the whole script) ---------- */
    const store = {
        get(key, fallback) {
            try {
                if (typeof GM_getValue === 'function') {
                    const v = GM_getValue(key, undefined);
                    return v === undefined ? fallback : v;
                }
            } catch (e) {}
            try {
                const raw = localStorage.getItem(key);
                return raw == null ? fallback : JSON.parse(raw);
            } catch (e) {
                return fallback;
            }
        },
        set(key, value) {
            try {
                if (typeof GM_setValue === 'function') return GM_setValue(key, value);
            } catch (e) {}
            try {
                localStorage.setItem(key, JSON.stringify(value));
            } catch (e) {}
        },
        del(key) {
            try {
                if (typeof GM_deleteValue === 'function') return GM_deleteValue(key);
            } catch (e) {}
            try {
                localStorage.removeItem(key);
            } catch (e) {}
        },
    };

    /* ============================================================
     * i18n  (en / zh-cn / zh-tw / ja)
     * ========================================================== */
    const I18N = {
        // language gate
        chooseLang: { en: 'Choose your language', 'zh-cn': '选择语言', 'zh-tw': '選擇語言', ja: '言語を選択' },
        langChinese: { en: '中文', 'zh-cn': '中文', 'zh-tw': '中文', ja: '中文' },
        langSimplified: { en: '简体中文', 'zh-cn': '简体中文', 'zh-tw': '简体中文', ja: '简体中文' },
        langTraditional: { en: '繁體中文', 'zh-cn': '繁體中文', 'zh-tw': '繁體中文', ja: '繁體中文' },
        langBack: { en: '‹ Back', 'zh-cn': '‹ 返回', 'zh-tw': '‹ 返回', ja: '‹ 戻る' },

        // header / shell
        title: { en: 'Kemono → Pawchive Mover', 'zh-cn': 'Kemono → Pawchive 搬家助手', 'zh-tw': 'Kemono → Pawchive 搬家助手', ja: 'Kemono → Pawchive お引っ越し' },
        onHost: { en: 'on {host}', 'zh-cn': '当前：{host}', 'zh-tw': '當前：{host}', ja: '{host} で実行中' },
        madeBy: { en: 'Made by Misery', 'zh-cn': '由 Misery 制作', 'zh-tw': '由 Misery 製作', ja: '制作：Misery' },
        changeLang: { en: 'Change language', 'zh-cn': '切换语言', 'zh-tw': '切換語言', ja: '言語変更' },
        minimize: { en: 'Minimize', 'zh-cn': '最小化', 'zh-tw': '最小化', ja: '最小化' },

        // step 1 capture
        step1Title: { en: 'Capture from this site', 'zh-cn': '从本站点采集', 'zh-tw': '從本站點擷取', ja: 'このサイトから取得' },
        step1Hint: {
            en: 'Sign in here, choose what to grab, then save it into the script.',
            'zh-cn': '请先登录本站，勾选要采集的内容，保存到脚本。',
            'zh-tw': '請先登入本站，勾選要擷取的內容，儲存到腳本。',
            ja: 'このサイトにログインし、取得対象を選んでスクリプトに保存します。',
        },
        following: { en: 'Following (artists)', 'zh-cn': '关注（作者）', 'zh-tw': '關注（作者）', ja: 'フォロー（作者）' },
        bookmarks: { en: 'Bookmarks (posts)', 'zh-cn': '收藏（帖子）', 'zh-tw': '收藏（貼文）', ja: 'ブックマーク（投稿）' },
        btnCapture: { en: 'Capture & Save to script', 'zh-cn': '采集并保存到脚本', 'zh-tw': '擷取並儲存到腳本', ja: '取得してスクリプトに保存' },

        // step 2 apply
        step2Title: { en: 'STEP 2 — Apply on this site', 'zh-cn': '第 2 步 — 应用到本站点', 'zh-tw': '第 2 步 — 套用到本站點', ja: 'STEP 2 — このサイトに適用' },
        step2Hint: {
            en: 'Go to the other site, sign in, then apply your saved data here.',
            'zh-cn': '前往另一个站点并登录，然后在此应用已保存的数据。',
            'zh-tw': '前往另一個站點並登入，然後在此套用已儲存的資料。',
            ja: 'もう一方のサイトでログインし、保存済みデータをここに適用します。',
        },
        noSaved: { en: 'Nothing saved yet — do Step 1 first.', 'zh-cn': '尚未保存任何数据 — 请先完成第 1 步。', 'zh-tw': '尚未儲存任何資料 — 請先完成第 1 步。', ja: 'まだ保存データがありません — まず STEP 1 を実行してください。' },
        savedSummary: {
            // {n} {m} {host} {time}
            en: 'Saved: {n} following, {m} bookmarks — from {host} ({time})',
            'zh-cn': '已保存：{n} 个关注，{m} 个收藏 — 来自 {host}（{time}）',
            'zh-tw': '已儲存：{n} 個關注，{m} 個收藏 — 來自 {host}（{time}）',
            ja: '保存済み：フォロー {n}、ブックマーク {m} — {host}（{time}）より',
        },
        btnApply: { en: 'Apply on this site', 'zh-cn': '应用到本站点', 'zh-tw': '套用到本站點', ja: 'このサイトに適用' },
        sameSiteWarn: {
            en: 'Saved data is from THIS site. Applying will just restore/fill gaps.',
            'zh-cn': '已保存的数据来自“本站点”。应用只会补齐缺失项。',
            'zh-tw': '已儲存的資料來自「本站點」。套用只會補齊缺失項。',
            ja: '保存データはこのサイトのものです。適用は欠落分の補完のみ行います。',
        },

        // backup section
        backupTitle: { en: 'Backup options', 'zh-cn': '备份选项', 'zh-tw': '備份選項', ja: 'バックアップ' },
        btnExport: { en: '⬇ Export JSON', 'zh-cn': '⬇ 导出 JSON', 'zh-tw': '⬇ 匯出 JSON', ja: '⬇ JSON 書出' },
        btnImport: { en: '⬆ Import JSON', 'zh-cn': '⬆ 导入 JSON', 'zh-tw': '⬆ 匯入 JSON', ja: '⬆ JSON 取込' },
        btnClear: { en: '🗑 Clear saved', 'zh-cn': '🗑 清除已保存', 'zh-tw': '🗑 清除已儲存', ja: '🗑 保存削除' },
        btnSaveSkipped: { en: '💾 Save skipped list (JSON)', 'zh-cn': '💾 保存跳过列表 (JSON)', 'zh-tw': '💾 儲存跳過清單 (JSON)', ja: '💾 スキップ一覧を保存 (JSON)' },

        // logs / status
        capturing: { en: 'Capturing from {host}…', 'zh-cn': '正在从 {host} 采集…', 'zh-tw': '正在從 {host} 擷取…', ja: '{host} から取得中…' },
        capturedNone: { en: 'Nothing selected to capture.', 'zh-cn': '未选择要采集的内容。', 'zh-tw': '未選擇要擷取的內容。', ja: '取得対象が選択されていません。' },
        capturedFollowing: { en: 'Following captured: {n}', 'zh-cn': '已采集关注：{n}', 'zh-tw': '已擷取關注：{n}', ja: 'フォロー取得：{n}' },
        capturedBookmarks: { en: 'Bookmarks captured: {n}', 'zh-cn': '已采集收藏：{n}', 'zh-tw': '已擷取收藏：{n}', ja: 'ブックマーク取得：{n}' },
        captureSaved: { en: 'Saved to script ✓ You can now switch to the other site.', 'zh-cn': '已保存到脚本 ✓ 现在可切换到另一个站点。', 'zh-tw': '已儲存到腳本 ✓ 現在可切換到另一個站點。', ja: 'スクリプトに保存 ✓ もう一方のサイトに切替できます。' },
        captureEmpty: { en: 'Got 0 items — are you signed in on this site?', 'zh-cn': '采集到 0 项 — 你在本站点登录了吗？', 'zh-tw': '擷取到 0 項 — 你在本站點登入了嗎？', ja: '0 件です — このサイトにログインしていますか？' },
        captureFailed: { en: 'Capture failed: {msg}', 'zh-cn': '采集失败：{msg}', 'zh-tw': '擷取失敗：{msg}', ja: '取得失敗：{msg}' },

        applyStart: { en: 'Applying saved data to {host}…', 'zh-cn': '正在将已保存数据应用到 {host}…', 'zh-tw': '正在將已儲存資料套用到 {host}…', ja: '保存データを {host} に適用中…' },
        applyNothingSel: { en: 'Nothing selected to apply.', 'zh-cn': '未选择要应用的内容。', 'zh-tw': '未選擇要套用的內容。', ja: '適用対象が選択されていません。' },
        loadingState: { en: 'Loading current state on this site…', 'zh-cn': '正在加载本站点当前状态…', 'zh-tw': '正在載入本站點當前狀態…', ja: 'このサイトの現在の状態を読み込み中…' },
        secFollowing: { en: '— Following —', 'zh-cn': '— 关注 —', 'zh-tw': '— 關注 —', ja: '— フォロー —' },
        secBookmarks: { en: '— Bookmarks —', 'zh-cn': '— 收藏 —', 'zh-tw': '— 收藏 —', ja: '— ブックマーク —' },
        applying: { en: 'Applying {done}/{total}', 'zh-cn': '应用中 {done}/{total}', 'zh-tw': '套用中 {done}/{total}', ja: '適用中 {done}/{total}' },
        progressDone: { en: 'Done', 'zh-cn': '完成', 'zh-tw': '完成', ja: '完了' },
        nothingToAdd: { en: 'Nothing new to add — already up to date.', 'zh-cn': '没有需要新增的内容 — 已是最新。', 'zh-tw': '沒有需要新增的內容 — 已是最新。', ja: '追加するものはありません — 既に最新です。' },

        okItem: { en: '✓ {label}', 'zh-cn': '✓ {label}', 'zh-tw': '✓ {label}', ja: '✓ {label}' },
        failItem: { en: '✗ {label} ({msg})', 'zh-cn': '✗ {label}（{msg}）', 'zh-tw': '✗ {label}（{msg}）', ja: '✗ {label}（{msg}）' },
        skipDup: { en: '↷ skip (already there): {label}', 'zh-cn': '↷ 跳过（已存在）：{label}', 'zh-tw': '↷ 跳過（已存在）：{label}', ja: '↷ スキップ（既存）：{label}' },
        skipMissing: { en: '↷ skip (not found on this site): {label}', 'zh-cn': '↷ 跳过（本站点不存在）：{label}', 'zh-tw': '↷ 跳過（本站點不存在）：{label}', ja: '↷ スキップ（このサイトに無し）：{label}' },
        reqFailed: { en: 'request failed', 'zh-cn': '请求失败', 'zh-tw': '請求失敗', ja: 'リクエスト失敗' },
        degraded: { en: 'Many errors — slowing to single worker.', 'zh-cn': '错误较多 — 降为单线程。', 'zh-tw': '錯誤較多 — 降為單執行緒。', ja: 'エラー多発 — シングルスレッドに減速。' },

        summary: {
            // {added} {dup} {missing} {failed}
            en: 'Summary — added {added}, skipped duplicates {dup}, skipped missing {missing}, failed {failed}',
            'zh-cn': '汇总 — 新增 {added}，跳过重复 {dup}，跳过不存在 {missing}，失败 {failed}',
            'zh-tw': '彙總 — 新增 {added}，跳過重複 {dup}，跳過不存在 {missing}，失敗 {failed}',
            ja: 'まとめ — 追加 {added}、重複スキップ {dup}、不在スキップ {missing}、失敗 {failed}',
        },
        applyDone: { en: 'All done. Skipped items are listed above.', 'zh-cn': '全部完成。已跳过项见上方列表。', 'zh-tw': '全部完成。已跳過項見上方清單。', ja: 'すべて完了。スキップ項目は上記の通りです。' },
        applyFailed: { en: 'Apply failed: {msg}', 'zh-cn': '应用失败：{msg}', 'zh-tw': '套用失敗：{msg}', ja: '適用失敗：{msg}' },

        exportEmpty: { en: 'Nothing saved to export.', 'zh-cn': '没有可导出的已保存数据。', 'zh-tw': '沒有可匯出的已儲存資料。', ja: '書き出す保存データがありません。' },
        exported: { en: 'Exported: {name}', 'zh-cn': '已导出：{name}', 'zh-tw': '已匯出：{name}', ja: '書出完了：{name}' },
        exportFailed: { en: 'Export failed: {msg}', 'zh-cn': '导出失败：{msg}', 'zh-tw': '匯出失敗：{msg}', ja: '書出失敗：{msg}' },
        importBadJson: { en: 'File is not valid JSON.', 'zh-cn': '文件不是有效的 JSON。', 'zh-tw': '檔案不是有效的 JSON。', ja: '有効な JSON ではありません。' },
        importEmpty: { en: 'No following/bookmarks found in that file.', 'zh-cn': '该文件中没有关注/收藏数据。', 'zh-tw': '該檔案中沒有關注/收藏資料。', ja: 'そのファイルにフォロー/ブックマークがありません。' },
        imported: { en: 'Imported into script ✓ {n} following, {m} bookmarks.', 'zh-cn': '已导入脚本 ✓ {n} 关注，{m} 收藏。', 'zh-tw': '已匯入腳本 ✓ {n} 關注，{m} 收藏。', ja: 'スクリプトに取込 ✓ フォロー {n}、ブックマーク {m}。' },
        cleared: { en: 'Saved data cleared.', 'zh-cn': '已清除保存的数据。', 'zh-tw': '已清除儲存的資料。', ja: '保存データを削除しました。' },
        confirmClear: { en: 'Clear the saved capture from the script?', 'zh-cn': '确定要清除脚本中保存的采集数据吗？', 'zh-tw': '確定要清除腳本中儲存的擷取資料嗎？', ja: 'スクリプトの保存データを削除しますか？' },

        errFetch: { en: 'Fetch failed: {status} {statusText}', 'zh-cn': '请求失败：{status} {statusText}', 'zh-tw': '請求失敗：{status} {statusText}', ja: '取得失敗：{status} {statusText}' },
    };

    let LANG = store.get(STORAGE_LANG, null); // null until chosen

    function detectDefaultLang() {
        const langs = Array.isArray(navigator.languages) ? navigator.languages : [navigator.language || 'en'];
        for (const v of langs) {
            const l = (v || '').toLowerCase();
            const [primary, ...parts] = l.split('-');
            if (primary === 'zh') {
                if (l === 'zh' || parts.includes('hans') || parts.some((x) => ['cn', 'sg'].includes(x))) return 'zh-cn';
                return 'zh-tw';
            }
            if (primary === 'ja') return 'ja';
            if (primary === 'en') return 'en';
        }
        return 'en';
    }

    function t(key, vars) {
        const entry = I18N[key];
        const lang = LANG || detectDefaultLang();
        if (!entry) return String(key);
        let s = entry[lang] ?? entry.en ?? key;
        if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
        return s;
    }

    /* ============================================================
     * API
     * ========================================================== */
    async function apiGet(path, useCache = false) {
        const res = await fetch(SERVER + path, {
            headers: HEADERS,
            credentials: 'include',
            cache: useCache ? 'force-cache' : 'no-store',
        });
        if (!res.ok) throw new Error(t('errFetch', { status: res.status, statusText: res.statusText }));
        return res.json();
    }

    const asArray = (x) => (Array.isArray(x) ? x : x && Array.isArray(x.creators) ? x.creators : x && Array.isArray(x.posts) ? x.posts : []);

    const fetchAllCreators = () => apiGet('/creators', true).then(asArray);
    const fetchFavArtists = () => apiGet('/account/favorites?type=artist').then(asArray);
    const fetchFavPosts = () => apiGet('/account/favorites?type=post').then(asArray);

    async function postWithRetry(url) {
        const opts = { headers: HEADERS, method: 'POST', mode: 'cors', credentials: 'include' };
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const res = await fetch(url, opts);
                if (res.ok) return true;
                if (attempt === 0) await sleep(300);
            } catch (e) {
                if (attempt === 0) { await sleep(300); continue; }
                throw e;
            }
        }
        return false;
    }
    const addFavCreator = (c) => postWithRetry(SERVER + `/favorites/creator/${c.service}/${c.id}`);
    const addFavPost = (p) => postWithRetry(SERVER + `/favorites/post/${p.service}/${p.user}/${p.id}`);

    // normalized keys
    const artistKey = (c) => `${c.service}/${c.id}`;
    const postKey = (p) => `${p.service}/${p.user}/${p.id}`;
    const normArtist = (c) => ({ service: c.service, id: String(c.id), name: c.name || '' });
    const normPost = (p) => ({ service: p.service, user: String(p.user), id: String(p.id), title: p.title || '' });

    /* ============================================================
     * File save helpers (optional JSON)
     * ========================================================== */
    function saveTextFallback(text, fileName) {
        const a = document.createElement('a');
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        a.href = url;
        a.download = fileName;
        a.rel = 'noopener';
        setTimeout(() => URL.revokeObjectURL(url), 4e4);
        setTimeout(() => a.click(), 4);
    }
    function saveJson(text, fileName) {
        return new Promise((resolve, reject) => {
            if (typeof GM_download !== 'function') {
                try { saveTextFallback(text, fileName); resolve(); } catch (e) { reject(e); }
                return;
            }
            const url = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }));
            GM_download({
                url, name: fileName,
                onload() { URL.revokeObjectURL(url); resolve(); },
                ontimeout() { URL.revokeObjectURL(url); saveTextFallback(text, fileName); resolve(); },
                onerror() { URL.revokeObjectURL(url); saveTextFallback(text, fileName); resolve(); },
            });
        });
    }

    /* ============================================================
     * UI (Shadow DOM web component)
     * ========================================================== */
    const STYLE = `
    :host {
        all: initial;
        --bg:#0f141b; --card:#19212c; --line:rgba(255,255,255,.07);
        --text:#e8edf3; --muted:#8d97a6; --dim:#5b6573;
        --teal:#14b8a6; --cyan:#22d3ee; --amber:#f59e0b;
        position: fixed; inset: auto 20px 18px auto; z-index: 2147483647;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", "Hiragino Kaku Gothic ProN", Meiryo, sans-serif;
    }
    .panel { width: 366px; max-height: 84vh; background:var(--bg); color:var(--text); border-radius:16px;
        box-shadow:0 18px 50px rgba(0,0,0,.5), 0 0 0 1px var(--line); overflow:hidden; display:flex; flex-direction:column; }

    header { display:flex; align-items:center; gap:10px; padding:13px 15px;
        background:linear-gradient(135deg,#0e7490 0%, #0891b2 55%, #06b6d4 100%); user-select:none; }
    .brand { display:flex; align-items:center; gap:10px; flex:1; min-width:0; }
    .logo { width:32px; height:32px; flex:none; display:flex; align-items:center; justify-content:center;
        background:rgba(255,255,255,.18); border-radius:10px; font-size:17px; }
    .brand .txt { min-width:0; }
    .brand h3 { margin:0; font-size:13.5px; font-weight:700; color:#fff; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .brand .sub { font-size:10.5px; color:rgba(255,255,255,.82); }
    .hdr-actions { display:flex; gap:6px; flex:none; }
    .icon-btn { background:rgba(255,255,255,.16); border:none; color:#fff; cursor:pointer; border-radius:8px;
        font-size:13px; width:28px; height:28px; line-height:1; display:flex; align-items:center; justify-content:center; }
    .icon-btn:hover { background:rgba(255,255,255,.30); }
    .body { padding:13px 15px; overflow-y:auto; flex:1; }

    .step-no { display:inline-flex; align-items:center; justify-content:center; width:18px; height:18px; border-radius:50%;
        background:var(--cyan); color:#06222a; font-size:11px; font-weight:800; margin-right:7px; flex:none; }
    .card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:12px 13px; margin-bottom:12px; }
    .card h4 { margin:0 0 5px; font-size:12.5px; font-weight:700; color:#dfe5ec; display:flex; align-items:center; }
    .card .hint { margin:0 0 9px; font-size:11px; color:var(--muted); line-height:1.45; padding-left:25px; }

    label.check { display:flex; align-items:center; gap:9px; font-size:12.5px; padding:5px 0; cursor:pointer; color:#d4dae2; }
    label.check input { width:16px; height:16px; accent-color:var(--cyan); cursor:pointer; }
    label.check .count { margin-left:auto; font-size:11px; font-weight:700; color:var(--cyan); background:rgba(34,211,238,.10); padding:1px 8px; border-radius:9px; }
    label.check.disabled { opacity:.45; cursor:not-allowed; }

    button.action { width:100%; margin-top:10px; padding:10px; border:none; border-radius:9px; font-size:13px; font-weight:700;
        cursor:pointer; transition:filter .15s, transform .05s; letter-spacing:.2px; }
    button.action:active { transform:translateY(1px); }
    button.action:disabled { opacity:.45; cursor:not-allowed; }
    .btn-capture { background:linear-gradient(135deg,#14b8a6,#0ea5a4); color:#04221f; }
    .btn-apply   { background:linear-gradient(135deg,#f59e0b,#f97316); color:#2a1602; }
    .btn-capture:hover:not(:disabled), .btn-apply:hover:not(:disabled) { filter:brightness(1.08); }

    .saved-summary { font-size:11.5px; color:#aeb6c2; line-height:1.5; margin-bottom:4px; }
    .saved-summary.warn { color:var(--amber); }

    .section.backup { margin-bottom:12px; }
    .section.backup h4 { margin:0 0 9px; font-size:12.5px; font-weight:700; color:#dfe5ec; }
    .backup-row { display:flex; gap:8px; flex-wrap:wrap; }
    .backup-row button { flex:1; min-width:96px; padding:8px; border:1px solid var(--line); border-radius:8px; font-size:11.5px; font-weight:600; cursor:pointer; color:#cfd6df; background:#222c38; }
    .backup-row button:hover { background:#2b3744; }
    .backup-row button.danger { color:#fca5a5; border-color:rgba(248,113,113,.25); }
    .backup-row button.danger:hover { background:#3a2626; }
    input[type=file] { display:none; }

    .progress-wrap { margin:7px 0; display:none; }
    .progress-wrap.active { display:block; }
    .progress-bar { height:8px; background:#222c38; border-radius:6px; overflow:hidden; }
    .progress-fill { height:100%; width:0%; background:linear-gradient(90deg,var(--teal),var(--cyan)); transition:width .2s ease; }
    .progress-text { margin-top:5px; font-size:11.5px; color:var(--muted); text-align:center; }

    .log { margin-top:2px; }
    .log-content { max-height:200px; overflow-y:auto; background:#0b0f15; border:1px solid var(--line); border-radius:9px; padding:8px 10px; font-size:11.5px; line-height:1.5; }
    .log-content:empty { display:none; }
    .log-content .line { padding:1px 0; word-break:break-all; }
    .log-content .info { color:#c8d0da; }
    .log-content .ok   { color:#34d399; }
    .log-content .warn { color:var(--amber); }
    .log-content .err  { color:#f87171; }
    .log-content .step { color:var(--cyan); font-weight:700; }
    .log-content .dim  { color:var(--dim); }
    .log-content::-webkit-scrollbar { width:7px; height:7px; }
    .log-content::-webkit-scrollbar-thumb { background:#3a4452; border-radius:4px; }
    #btn-skipped { display:none; }
    .log.has-skipped #btn-skipped { display:block; }

    .footer { margin-top:12px; padding-top:10px; border-top:1px solid var(--line); text-align:center;
        font-size:10.5px; color:var(--dim); letter-spacing:.4px; }
    .footer b { color:var(--teal); font-weight:700; }

    /* language gate */
    .gate { padding:24px 20px; text-align:center; }
    .gate .logo-lg { font-size:30px; margin-bottom:8px; }
    .gate h3 { margin:0 0 18px; font-size:15px; color:var(--text); font-weight:600; }
    .gate .lang-btn { display:block; width:100%; margin:9px 0; padding:13px; border:1px solid var(--line); border-radius:11px;
        background:var(--card); color:var(--text); font-size:14px; font-weight:600; cursor:pointer; transition:background .15s, border-color .15s; }
    .gate .lang-btn:hover { background:#222c38; border-color:rgba(34,211,238,.4); }
    .gate .gate-back { margin-top:12px; background:transparent; color:var(--cyan); border:none; cursor:pointer; font-size:12px; }
    .gate .gate-foot { margin-top:14px; font-size:10.5px; color:var(--dim); }

    /* minimized launcher */
    .launcher { width:auto; padding:11px 16px; background:linear-gradient(135deg,#0891b2,#06b6d4); color:#fff;
        border-radius:26px; box-shadow:0 10px 28px rgba(0,0,0,.45); cursor:pointer; font-size:13px; font-weight:700; user-select:none;
        display:flex; align-items:center; gap:7px; }
    .hidden { display:none !important; }
    `;

    class MigratorPanel extends HTMLElement {
        constructor() {
            super();
            this.shadow = this.attachShadow({ mode: 'open' });
            this.busy = false;
            this._skippedPayload = null;
            this.render();
        }

        $(sel) { return this.shadow.querySelector(sel); }

        render() {
            this.shadow.innerHTML = `<style>${STYLE}</style><div id="root"></div>`;
            this.root = this.$('#root');
            if (!LANG) this.renderGate();
            else this.renderMain();
        }

        /* ---------------- language gate ---------------- */
        renderGate() {
            this.root.innerHTML = `
            <div class="panel">
              <div class="gate" id="gate">
                <div class="logo-lg">🐾</div>
                <h3>${t('chooseLang')}</h3>
                <div id="gate-options">
                  <button class="lang-btn" data-lang="en">English</button>
                  <button class="lang-btn" data-pick="zh">${t('langChinese')}</button>
                  <button class="lang-btn" data-lang="ja">日本語</button>
                </div>
                <div class="gate-foot">${t('madeBy')}</div>
              </div>
            </div>`;
            this.$('#gate').addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;
                if (btn.dataset.lang) { this.pickLang(btn.dataset.lang); return; }
                if (btn.dataset.pick === 'zh') this.showChineseChoice();
                if (btn.dataset.back) this.renderGate();
            });
        }
        showChineseChoice() {
            this.$('#gate-options').innerHTML = `
                <button class="lang-btn" data-lang="zh-cn">${t('langSimplified')}</button>
                <button class="lang-btn" data-lang="zh-tw">${t('langTraditional')}</button>
                <button class="gate-back" data-back="1">${t('langBack')}</button>`;
        }
        pickLang(lang) {
            LANG = lang;
            store.set(STORAGE_LANG, lang);
            this.renderMain();
        }

        /* ---------------- main wizard ---------------- */
        renderMain() {
            const cap = store.get(STORAGE_CAPTURE, null);
            this.root.innerHTML = `
            <div class="panel" id="panel">
              <header>
                <div class="brand">
                  <span class="logo">🐾</span>
                  <div class="txt">
                    <h3>${t('title')}</h3>
                    <span class="sub">${t('onHost', { host: location.hostname })}</span>
                  </div>
                </div>
                <div class="hdr-actions">
                  <button class="icon-btn" id="btn-lang" title="${t('changeLang')}">🌐</button>
                  <button class="icon-btn" id="btn-min" title="${t('minimize')}">—</button>
                </div>
              </header>
              <div class="body">

                <div class="card">
                  <h4><span class="step-no">1</span>${t('step1Title')}</h4>
                  <p class="hint">${t('step1Hint')}</p>
                  <label class="check"><input type="checkbox" id="cap-follow" checked>${t('following')}<span class="count" id="cap-follow-n"></span></label>
                  <label class="check"><input type="checkbox" id="cap-book" checked>${t('bookmarks')}<span class="count" id="cap-book-n"></span></label>
                  <button class="action btn-capture" id="btn-capture">${t('btnCapture')}</button>
                </div>

                <div class="card">
                  <h4><span class="step-no">2</span>${t('step2Title')}</h4>
                  <p class="hint">${t('step2Hint')}</p>
                  <div id="saved-box"></div>
                  <label class="check" id="lbl-apply-follow"><input type="checkbox" id="apply-follow" checked>${t('following')}<span class="count" id="apply-follow-n"></span></label>
                  <label class="check" id="lbl-apply-book"><input type="checkbox" id="apply-book" checked>${t('bookmarks')}<span class="count" id="apply-book-n"></span></label>
                  <button class="action btn-apply" id="btn-apply">${t('btnApply')}</button>
                </div>

                <div class="section backup">
                  <h4>${t('backupTitle')}</h4>
                  <div class="backup-row">
                    <button id="btn-export">${t('btnExport')}</button>
                    <button id="btn-import">${t('btnImport')}</button>
                    <button id="btn-clear" class="danger">${t('btnClear')}</button>
                  </div>
                </div>
                <input type="file" id="file-input" accept="application/json,.json">

                <div class="progress-wrap" id="progress-wrap">
                  <div class="progress-bar"><div class="progress-fill" id="progress-fill"></div></div>
                  <div class="progress-text" id="progress-text"></div>
                </div>

                <div class="log" id="log">
                  <div class="log-content" id="log-content"></div>
                  <button class="action btn-blue" id="btn-skipped" style="margin-top:8px;">${t('btnSaveSkipped')}</button>
                </div>
              </div>
            </div>
            <div class="launcher hidden" id="launcher">${t('title')}</div>`;

            this.bindMain();
            this.refreshSavedBox(cap);
            // light, silent count of what's grabbable on this site
            this.previewCounts();
        }

        bindMain() {
            this.$('#btn-lang').addEventListener('click', () => this.renderGate());
            this.$('#btn-min').addEventListener('click', () => this.toggleMin(true));
            this.$('#launcher').addEventListener('click', () => this.toggleMin(false));
            this.$('#btn-capture').addEventListener('click', () => this.capture());
            this.$('#btn-apply').addEventListener('click', () => this.apply());
            this.$('#btn-export').addEventListener('click', () => this.exportJson());
            this.$('#btn-import').addEventListener('click', () => this.$('#file-input').click());
            this.$('#btn-clear').addEventListener('click', () => this.clearSaved());
            this.$('#file-input').addEventListener('change', (e) => this.onFilePicked(e));
            this.$('#btn-skipped').addEventListener('click', () => this.saveSkipped());
        }

        toggleMin(min) {
            this.$('#panel').classList.toggle('hidden', min);
            this.$('#launcher').classList.toggle('hidden', !min);
        }

        refreshSavedBox(cap) {
            const box = this.$('#saved-box');
            const lblF = this.$('#lbl-apply-follow');
            const lblB = this.$('#lbl-apply-book');
            const apF = this.$('#apply-follow');
            const apB = this.$('#apply-book');
            const btnApply = this.$('#btn-apply');
            if (!cap || (!(cap.following || []).length && !(cap.bookmarks || []).length)) {
                box.innerHTML = `<div class="saved-summary">${t('noSaved')}</div>`;
                this.$('#apply-follow-n').textContent = '';
                this.$('#apply-book-n').textContent = '';
                btnApply.disabled = true;
                return;
            }
            const nF = (cap.following || []).length;
            const nB = (cap.bookmarks || []).length;
            const time = new Date(cap.capturedAt || Date.now()).toLocaleString();
            const sameSite = cap.sourceHost === location.host;
            box.innerHTML =
                `<div class="saved-summary">${t('savedSummary', { n: nF, m: nB, host: cap.sourceHost || '?', time })}</div>` +
                (sameSite ? `<div class="saved-summary warn">${t('sameSiteWarn')}</div>` : '');
            this.$('#apply-follow-n').textContent = nF;
            this.$('#apply-book-n').textContent = nB;
            // disable a checkbox if that data type is empty
            apF.disabled = nF === 0; lblF.classList.toggle('disabled', nF === 0); if (nF === 0) apF.checked = false;
            apB.disabled = nB === 0; lblB.classList.toggle('disabled', nB === 0); if (nB === 0) apB.checked = false;
            btnApply.disabled = false;
        }

        async previewCounts() {
            try {
                const [arts, posts] = await Promise.allSettled([fetchFavArtists(), fetchFavPosts()]);
                if (arts.status === 'fulfilled') this.$('#cap-follow-n').textContent = arts.value.length;
                if (posts.status === 'fulfilled') this.$('#cap-book-n').textContent = posts.value.length;
            } catch (e) { /* not signed in / offline — ignore */ }
        }

        /* ---------------- logging / progress ---------------- */
        log(msg, type = 'info') {
            const box = this.$('#log-content');
            const line = document.createElement('div');
            line.className = `line ${type}`;
            line.textContent = msg;
            box.appendChild(line);
            box.scrollTop = box.scrollHeight;
        }
        clearLog() {
            this.$('#log-content').innerHTML = '';
            this.$('#log').classList.remove('has-skipped');
            this._skippedPayload = null;
        }
        setProgress(done, total, text) {
            const wrap = this.$('#progress-wrap');
            if (total <= 0) { wrap.classList.remove('active'); return; }
            wrap.classList.add('active');
            this.$('#progress-fill').style.width = Math.round((done / total) * 100) + '%';
            this.$('#progress-text').textContent = text || `${done}/${total}`;
        }
        hideProgress() {
            this.$('#progress-wrap').classList.remove('active');
            this.$('#progress-fill').style.width = '0%';
        }
        setBusy(b) {
            this.busy = b;
            ['btn-capture', 'btn-apply', 'btn-export', 'btn-import', 'btn-clear'].forEach((id) => {
                const el = this.$('#' + id); if (el) el.disabled = b;
            });
            if (!b) this.refreshSavedBox(store.get(STORAGE_CAPTURE, null));
        }

        /* ---------------- STEP 1: capture ---------------- */
        async capture() {
            if (this.busy) return;
            this.setBusy(true);
            this.clearLog();
            const wantF = this.$('#cap-follow').checked;
            const wantB = this.$('#cap-book').checked;
            try {
                if (!wantF && !wantB) { this.log(t('capturedNone'), 'warn'); return; }
                this.log(t('capturing', { host: location.host }), 'step');

                const prev = store.get(STORAGE_CAPTURE, {}) || {};
                const cap = {
                    sourceHost: location.host,
                    capturedAt: new Date().toISOString(),
                    following: wantF ? [] : (prev.following || []),
                    bookmarks: wantB ? [] : (prev.bookmarks || []),
                };

                if (wantF) {
                    const arts = await fetchFavArtists();
                    cap.following = arts.map(normArtist);
                    this.log(t('capturedFollowing', { n: cap.following.length }), 'ok');
                }
                if (wantB) {
                    const posts = await fetchFavPosts();
                    cap.bookmarks = posts.map(normPost);
                    this.log(t('capturedBookmarks', { n: cap.bookmarks.length }), 'ok');
                }

                if (!cap.following.length && !cap.bookmarks.length) {
                    this.log(t('captureEmpty'), 'warn');
                }
                store.set(STORAGE_CAPTURE, cap);
                this.log(t('captureSaved'), 'step');
            } catch (e) {
                this.log(t('captureFailed', { msg: e.message }), 'err');
            } finally {
                this.setBusy(false);
            }
        }

        /* ---------------- STEP 2: apply ---------------- */
        async apply() {
            if (this.busy) return;
            const cap = store.get(STORAGE_CAPTURE, null);
            if (!cap) return;
            const doF = this.$('#apply-follow').checked && (cap.following || []).length;
            const doB = this.$('#apply-book').checked && (cap.bookmarks || []).length;
            if (!doF && !doB) { this.clearLog(); this.log(t('applyNothingSel'), 'warn'); return; }

            this.setBusy(true);
            this.clearLog();
            const skipped = { following: [], bookmarks: [] }; // missing + failed, for re-save
            try {
                this.log(t('applyStart', { host: location.host }), 'step');
                this.log(t('loadingState'), 'dim');

                const needCreators = doF || doB; // both need creator-existence info
                const [favArtists, favPosts, allCreators] = await Promise.all([
                    doF ? fetchFavArtists() : Promise.resolve([]),
                    doB ? fetchFavPosts() : Promise.resolve([]),
                    needCreators ? fetchAllCreators() : Promise.resolve([]),
                ]);

                const allCreatorKeys = new Set(allCreators.map(artistKey));
                let totals = { added: 0, dup: 0, missing: 0, failed: 0 };

                if (doF) {
                    this.log(t('secFollowing'), 'step');
                    const have = new Set(favArtists.map(artistKey));
                    const toAdd = [];
                    for (const c of cap.following) {
                        const k = artistKey(c);
                        if (have.has(k)) { totals.dup++; this.log(t('skipDup', { label: this.fLabel(c) }), 'dim'); continue; }
                        if (!allCreatorKeys.has(k)) { totals.missing++; skipped.following.push(c); this.log(t('skipMissing', { label: this.fLabel(c) }), 'warn'); continue; }
                        toAdd.push(c);
                    }
                    const r = await this.runJobs(toAdd, addFavCreator, (c) => this.fLabel(c));
                    totals.added += r.ok; totals.failed += r.fail;
                    skipped.following.push(...r.failed);
                }

                if (doB) {
                    this.log(t('secBookmarks'), 'step');
                    const have = new Set(favPosts.map(postKey));
                    const toAdd = [];
                    for (const p of cap.bookmarks) {
                        const k = postKey(p);
                        if (have.has(k)) { totals.dup++; this.log(t('skipDup', { label: this.bLabel(p) }), 'dim'); continue; }
                        // creator must exist on this site for the post to exist
                        if (!allCreatorKeys.has(`${p.service}/${p.user}`)) { totals.missing++; skipped.bookmarks.push(p); this.log(t('skipMissing', { label: this.bLabel(p) }), 'warn'); continue; }
                        toAdd.push(p);
                    }
                    const r = await this.runJobs(toAdd, addFavPost, (p) => this.bLabel(p));
                    totals.added += r.ok; totals.failed += r.fail;
                    skipped.bookmarks.push(...r.failed);
                }

                this.setProgress(1, 1, t('progressDone'));
                if (totals.added === 0 && totals.failed === 0 && totals.missing === 0) {
                    this.log(t('nothingToAdd'), 'ok');
                }
                this.log(t('summary', totals), 'step');
                this.log(t('applyDone'), 'ok');

                // offer to save everything that didn't make it
                if (skipped.following.length || skipped.bookmarks.length) {
                    this._skippedPayload = {
                        type: 'fbm-skipped',
                        host: location.host,
                        sourceHost: cap.sourceHost,
                        exportedAt: new Date().toISOString(),
                        following: skipped.following,
                        bookmarks: skipped.bookmarks,
                    };
                    this.$('#log').classList.add('has-skipped');
                }
            } catch (e) {
                this.log(t('applyFailed', { msg: e.message }), 'err');
            } finally {
                this.hideProgress();
                this.setBusy(false);
            }
        }

        fLabel(c) { return `${c.service}/${c.id}${c.name ? ' ' + c.name : ''}`; }
        bLabel(p) { return `${p.service}/${p.user}/${p.id}${p.title ? ' ' + p.title : ''}`; }

        /* generic worker pool with auto-degrade to single worker on repeated errors */
        async runJobs(items, action, labelFn) {
            const total = items.length;
            if (total === 0) return { ok: 0, fail: 0, failed: [] };
            let done = 0, ok = 0, fail = 0, idx = 0, consec = 0, degraded = false;
            const failed = [];
            const FAIL_THRESHOLD = 3;
            let widCounter = 0;

            const worker = async () => {
                const wid = widCounter++;
                while (idx < total) {
                    if (degraded && wid !== 0) return;
                    const my = idx++;
                    if (my >= total) return;
                    const item = items[my];
                    try {
                        const success = await action(item);
                        if (success) { ok++; consec = 0; this.log(t('okItem', { label: labelFn(item) }), 'ok'); }
                        else { fail++; consec++; failed.push(item); this.log(t('failItem', { label: labelFn(item), msg: t('reqFailed') }), 'err'); }
                    } catch (err) {
                        fail++; consec++; failed.push(item);
                        this.log(t('failItem', { label: labelFn(item), msg: err.message }), 'err');
                    }
                    done++;
                    this.setProgress(done, total, t('applying', { done, total }));
                    if (!degraded && consec >= FAIL_THRESHOLD) { degraded = true; this.log(t('degraded'), 'warn'); }
                }
            };
            await Promise.all([worker(), worker()]);
            return { ok, fail, failed };
        }

        /* ---------------- backup: export / import / clear / skipped ---------------- */
        async exportJson() {
            const cap = store.get(STORAGE_CAPTURE, null);
            if (!cap || (!(cap.following || []).length && !(cap.bookmarks || []).length)) { this.log(t('exportEmpty'), 'warn'); return; }
            const payload = { type: 'fbm-capture', ...cap };
            const name = `[${cap.sourceHost || location.host}] follow_bookmarks.json`;
            try { await saveJson(JSON.stringify(payload, null, 2), name); this.log(t('exported', { name }), 'ok'); }
            catch (e) { this.log(t('exportFailed', { msg: e.message }), 'err'); }
        }

        async saveSkipped() {
            if (!this._skippedPayload) return;
            const name = `[${location.host}] skipped.json`;
            try { await saveJson(JSON.stringify(this._skippedPayload, null, 2), name); this.log(t('exported', { name }), 'ok'); }
            catch (e) { this.log(t('exportFailed', { msg: e.message }), 'err'); }
        }

        async onFilePicked(e) {
            const file = e.target.files && e.target.files[0];
            e.target.value = '';
            if (!file) return;
            this.clearLog();
            try {
                let parsed;
                try { parsed = JSON.parse(await file.text()); }
                catch { throw new Error(t('importBadJson')); }

                // accept our own export, the skipped export, or a bare list
                let following = [], bookmarks = [];
                if (Array.isArray(parsed)) {
                    // bare array: guess by shape
                    for (const x of parsed) {
                        if (x && x.user != null) bookmarks.push(normPost(x));
                        else if (x && x.id != null && x.service) following.push(normArtist(x));
                    }
                } else if (parsed && typeof parsed === 'object') {
                    following = (parsed.following || []).map(normArtist);
                    bookmarks = (parsed.bookmarks || []).map(normPost);
                    // legacy: { creators: [...] } artist-only backups
                    if (!following.length && Array.isArray(parsed.creators)) following = parsed.creators.map(normArtist);
                }

                if (!following.length && !bookmarks.length) { this.log(t('importEmpty'), 'warn'); return; }
                const cap = {
                    sourceHost: parsed.sourceHost || parsed.host || '(imported file)',
                    capturedAt: parsed.capturedAt || parsed.exportedAt || new Date().toISOString(),
                    following, bookmarks,
                };
                store.set(STORAGE_CAPTURE, cap);
                this.refreshSavedBox(cap);
                this.log(t('imported', { n: following.length, m: bookmarks.length }), 'ok');
            } catch (e) {
                this.log(t('importBadJson') === e.message ? e.message : t('exportFailed', { msg: e.message }), 'err');
            }
        }

        clearSaved() {
            if (!confirm(t('confirmClear'))) return;
            store.del(STORAGE_CAPTURE);
            this.clearLog();
            this.refreshSavedBox(null);
            this.log(t('cleared'), 'ok');
        }
    }

    /* ============================================================
     * Inject
     * ========================================================== */
    function inject() {
        if (customElements.get('fbm-panel')) return;
        customElements.define('fbm-panel', MigratorPanel);
        const el = document.createElement('fbm-panel');
        document.documentElement.appendChild(el);
        return el;
    }

    let panelEl = null;
    function boot() { panelEl = inject(); }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();

    // Tampermonkey menu helpers
    try {
        if (typeof GM_registerMenuCommand === 'function') {
            GM_registerMenuCommand('Toggle migrator panel', () => {
                if (!panelEl) { boot(); return; }
                const p = panelEl.shadowRoot.querySelector('#panel');
                const l = panelEl.shadowRoot.querySelector('#launcher');
                if (p && l) { const min = !p.classList.contains('hidden'); p.classList.toggle('hidden', min); l.classList.toggle('hidden', !min); }
            });
            GM_registerMenuCommand('Reset language choice', () => { store.del(STORAGE_LANG); LANG = null; if (panelEl) panelEl.render(); });
        }
    } catch (e) {}
})();
