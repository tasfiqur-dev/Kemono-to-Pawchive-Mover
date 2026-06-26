# 🐾 Kemono → Pawchive Mover (Following & Bookmarks)

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) (or Violentmonkey / Greasemonkey).
2. Click to install: **[follow-bookmark-migrator.user.js](follow-bookmark-migrator.user.js)**  
   Or use the raw link from this repo’s default branch once published on GitHub.

---

<!-- Languages: English · 中文 · 日本語 -->
**English** · [中文](#-中文) · [日本語](#-日本語)

---

Move your **following list (artists)** and **bookmarks (posts)** from **kemono.cr** to **pawchive.st** in two clicks. The script remembers your data across both sites, so you don't even need to download a file — capture on one site, switch tabs, apply on the other.

*Made by Misery.*

## ✨ What it does
- **Migrate your Following list** — all the artists/creators you're subscribed to.
- **Migrate your Bookmarks** — the individual posts you've favorited.
- **No file required.** Captured data is stored inside the script and shared across both sites, so it's waiting for you when you switch over. (A JSON export/import is also available if you *want* a backup.)
- **Skips duplicates.** Anything you already follow/bookmarked on the new site is left alone — and every skipped item is listed so you know exactly what happened.
- **Shows what couldn't move.** Items that don't exist on the destination site (or failed) are reported and can be saved to a file to retry later.
- **Multi-language UI** — English, 中文 (简体/繁體), 日本語. You pick on first run; you can change it anytime.

## 🚀 How to use
A small panel appears in the bottom-right corner of the page.

**Step 1 — Capture (on kemono.cr)**
1. Open **kemono.cr** and make sure you're **signed in**.
2. Tick **Following** and/or **Bookmarks**.
3. Click **Capture & Save to script**.

**Step 2 — Apply (on pawchive.st)**
1. Open **pawchive.st** and make sure you're **signed in**.
2. Your saved data appears automatically.
3. Tick what to apply, then click **Apply on this site**.
4. The log shows everything added, skipped (already there / not found), or failed.

The same panel works both directions, so you can also go pawchive → kemono.

## 🔒 Privacy
- Your data **never leaves your browser** except to talk to kemono/pawchive's own API.
- Captured data is stored locally by your userscript manager (Tampermonkey/Violentmonkey) — **not** sent to any third party.
- Wipe it anytime with **🗑 Clear saved**.

## 🧩 Backup options (optional)
- **⬇ Export JSON** — save your captured list as a file.
- **⬆ Import JSON** — load a previously exported file back in.
- **🗑 Clear saved** — delete the saved capture.

## ✅ Compatibility
- **Managers:** Tampermonkey (recommended), Violentmonkey, Greasemonkey.
- **Sites:** `kemono.cr`, `kemono.su`, `pawchive.st`.
- You must be **logged in** on a site for the script to read/write your account data.

## ❓ FAQ
- **Counts are blank?** Sign in on that site and reload.
- **Creators skipped as "not found"?** That artist doesn't exist on the destination site yet. They're listed, and you can save the skipped list to retry later.
- **Can I run it again?** Yes — safe to re-run; duplicates are skipped.
- **Must I download a JSON?** No. The file export is optional; the script holds your data on its own.

---

# 🐾 中文

两步即可把你的**关注列表（作者）**和**收藏（帖子）**从 **kemono.cr** 迁移到 **pawchive.st**。脚本会跨站点记住你的数据，所以连文件都不用下载——在一个站点采集，切换标签页，在另一个站点应用即可。

*由 Misery 制作。*

## ✨ 功能
- **迁移关注列表** —— 你订阅的所有作者。
- **迁移收藏** —— 你收藏的单个帖子。
- **无需文件。** 采集到的数据保存在脚本内并跨站点共享，切换站点后即已就绪。（如需备份，也可使用 JSON 导出/导入。）
- **跳过重复。** 在新站点已关注/已收藏的内容会被保留，且每个被跳过的项都会列出，让你清楚发生了什么。
- **显示未能迁移的内容。** 目标站点不存在（或失败）的项会被报告，并可保存为文件以便稍后重试。
- **多语言界面** —— English、中文（简体/繁體）、日本語。首次运行时选择，之后可随时更改。

## 🚀 使用方法
页面右下角会出现一个小面板。

**第 1 步 —— 采集（在 kemono.cr）**
1. 打开 **kemono.cr** 并确保已**登录**。
2. 勾选**关注**和/或**收藏**。
3. 点击**采集并保存到脚本**。

**第 2 步 —— 应用（在 pawchive.st）**
1. 打开 **pawchive.st** 并确保已**登录**。
2. 已保存的数据会自动显示。
3. 勾选要应用的内容，点击**应用到本站点**。
4. 日志会显示已新增、已跳过（已存在/不存在）或失败的项。

同一面板支持双向操作，因此也可以从 pawchive 迁移回 kemono。

## 🔒 隐私
- 除了与 kemono/pawchive 自身的 API 通信外，你的数据**绝不离开浏览器**。
- 采集的数据由你的用户脚本管理器（Tampermonkey/Violentmonkey）本地保存——**不会**发送给任何第三方。
- 可随时用**🗑 清除已保存**抹除。

## 🧩 备份选项（可选）
- **⬇ 导出 JSON** —— 将采集的列表保存为文件。
- **⬆ 导入 JSON** —— 重新载入之前导出的文件。
- **🗑 清除已保存** —— 删除已保存的采集数据。

## ✅ 兼容性
- **管理器：** Tampermonkey（推荐）、Violentmonkey、Greasemonkey。
- **站点：** `kemono.cr`、`kemono.su`、`pawchive.st`。
- 脚本需要你在站点上**已登录**才能读写账号数据。

## ❓ 常见问题
- **数量为空？** 在该站点登录后重新加载。
- **作者被跳过并显示“不存在”？** 该作者在目标站点尚不存在。它们会被列出，你可以保存跳过列表以便稍后重试。
- **可以再次运行吗？** 可以——重复运行是安全的，重复项会被跳过。
- **必须下载 JSON 吗？** 不必。文件导出是可选的，脚本会自行保存你的数据。

---

# 🐾 日本語

**フォローリスト（作者）**と**ブックマーク（投稿）**を、**kemono.cr** から **pawchive.st** へ 2 クリックで移行します。データはサイトをまたいで保持されるので、ファイルをダウンロードする必要すらありません——片方のサイトで取得し、タブを切り替えて、もう片方で適用するだけ。

*制作：Misery。*

## ✨ できること
- **フォローリストの移行** —— 購読しているすべての作者。
- **ブックマークの移行** —— お気に入りに登録した個々の投稿。
- **ファイル不要。** 取得したデータはスクリプト内に保存され、両サイトで共有されるため、切り替えればすぐに利用できます。（バックアップが欲しい場合は JSON の書出/取込も利用可能。）
- **重複をスキップ。** 新しいサイトで既にフォロー/ブックマーク済みのものはそのまま残り、スキップした項目はすべて一覧表示されます。
- **移行できなかったものを表示。** 移行先サイトに存在しない（または失敗した）項目は報告され、後で再試行できるようファイルに保存できます。
- **多言語 UI** —— English、中文（简体/繁體）、日本語。初回起動時に選択でき、いつでも変更可能。

## 🚀 使い方
ページ右下に小さなパネルが表示されます。

**STEP 1 — 取得（kemono.cr で）**
1. **kemono.cr** を開き、**ログイン**していることを確認。
2. **フォロー**および／または**ブックマーク**にチェック。
3. **取得してスクリプトに保存**をクリック。

**STEP 2 — 適用（pawchive.st で）**
1. **pawchive.st** を開き、**ログイン**していることを確認。
2. 保存済みデータが自動的に表示されます。
3. 適用するものにチェックし、**このサイトに適用**をクリック。
4. ログに、追加・スキップ（既存／不在）・失敗が表示されます。

同じパネルが双方向に対応しているので、pawchive → kemono の移行も可能です。

## 🔒 プライバシー
- データは kemono/pawchive 自身の API との通信を除き、**ブラウザの外に出ることはありません**。
- 取得データはユーザースクリプトマネージャー（Tampermonkey/Violentmonkey）によってローカルに保存され、**第三者には送信されません**。
- **🗑 保存削除**でいつでも消去できます。

## 🧩 バックアップ（任意）
- **⬇ JSON 書出** —— 取得したリストをファイルに保存。
- **⬆ JSON 取込** —— 以前に書き出したファイルを読み込み。
- **🗑 保存削除** —— 保存済みの取得データを削除。

## ✅ 対応環境
- **マネージャー：** Tampermonkey（推奨）、Violentmonkey、Greasemonkey。
- **サイト：** `kemono.cr`、`kemono.su`、`pawchive.st`。
- アカウントのデータを読み書きするには、サイトに**ログイン**している必要があります。

## ❓ よくある質問
- **件数が空？** そのサイトにログインして再読み込みしてください。
- **作者が「不在」でスキップされた？** その作者は移行先サイトにまだ存在しません。一覧表示されるので、スキップ一覧を保存して後で再試行できます。
- **もう一度実行できる？** はい——再実行は安全で、重複はスキップされます。
- **JSON をダウンロードする必要は？** いいえ。ファイル書出は任意で、スクリプトが自分でデータを保持します。

---

*Made by Misery · 由 Misery 制作 · 制作：Misery* — MIT
