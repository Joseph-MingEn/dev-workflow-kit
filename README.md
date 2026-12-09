# dev-workflow-kit

單一來源（Single Source of Truth）的 **9 階段開發工作流＋程式最佳化專線**套件，深度整合 **[mattpocock/skills](https://github.com/mattpocock/skills)**（20 個精選工程與生產力 skills）並加上工作流治理疊加層與四平台適配，支援 **Claude Code、Codex、Antigravity、Cursor**，同時適用個人與團隊開發。

> 📘 **完整工作流與用法說明書**：請見 [docs/USER-GUIDE.md](./docs/USER-GUIDE.md)（含流程圖、S/M/L 分級情境、9 階段細節、`wf-optimize` 雙軌實戰、四平台 Prompt 範本庫、23 個 Skills 速查表與 FAQ）。

## 流程與技能對應

### 標準 9 階段工作流
```text
1. Grill-me        → grill-with-docs / grill-me / grilling (+ domain-modeling)
2. Spec            → to-spec (+ .workflow/ 本地預設疊加)
3. Plan            → to-tickets / wayfinder / 輕量 plan.md
4. Implement       → implement-checklist (Git pre-flight) + tdd / implement / implement-spec (+ diagnosing-bugs, handoff)
5. Code Review     → code-review (雙軸 Standards+Fowler Smells & Spec + 四平台適配 + 3輪上限 + Draft降級)
6. Final Verify    → wf-verify (對照 Spec 逐項驗收與證據表 + 3輪上限)
7. Document        → document-checklist (+ GLOSSARY.md / ADR / 使用者與維運文件)
8. PR              → pr (視覺化 Summary + Before/After Evidence + Merge Danger + Draft/Ready 門檻)
9. Retro           → retro (兩段式回顧 + Agent 環境 7 大改善維度 + 共用規則修改先提案)
```

### 程式最佳化專線（`wf-optimize`）
- **Track A：架構與結構最佳化**：串接 `improve-codebase-architecture`（熱點掃描與互動 HTML 視覺報告）＋ `codebase-design`（Deep Modules、Seam、Deletion Test）＋ `to-tickets`（寬重構採 Expand–Contract）。
- **Track B：效能與資源最佳化**：先補齊測試保護網 → 建立可重現 Baseline Benchmark → 用 `diagnosing-bugs` / Profiling 找真實瓶頸（禁止猜測性優化）→ 小步最佳化 → Before/After 數據對比，最後接回 Stage 5–9。

### 執行模式（`Interactive` / `One-shot`）與 Gate Policy
- 預設為 **Interactive**；僅在使用者於提示詞中明確寫出「one-shot」時啟用 **One-shot**（AI 不得自行推斷）。
- 所有確認點集中由 [`core/sop.md`](./core/sop.md) 第 4 節 **Gate Policy** 管理：One-shot 下可逆決策改為查證自答並寫入假設紀錄（存在未確認 `significant` 假設時強制 Draft PR），遇到 One-way Door（`G3`）、3 輪上限／分歧／第 2 次需求回退（`G4`）、Large Stage 3（`G-L`）或最佳化前置煞車（`G-O`：Track B 量不出可重現 Baseline 或 Track A 無 `Strong` 可逆候選）則**暫停交接**（已有程式變更則 commit 並開 `## ⏸ Paused` Draft PR；尚無程式變更如初始 Baseline 失敗或 Stage 1–3 暫停，則直接於對話回報卡點與選項、不開 PR）；**One-way Door 與合併 PR（`G5`）在兩種模式下皆不放寬**。`wf-optimize` 支援 One-shot，`retro` 亦會統計 One-shot `significant` 假設準確率；`wayfinder` 仍維持 Interactive。

## 目錄結構（零重複、易升級）

```text
.
├── docs/
│   └── USER-GUIDE.md                    # 完整工作流與用法說明書（流程圖、Prompt 範本、23 Skills 速查、FAQ）
├── core/
│   ├── sop.md                           # 權威共用 SOP
│   ├── entry-rule.md                    # 入口規則範本
│   └── skills/
│       ├── dev-workflow/                # 總控 orchestrator（分級、狀態機、Git pre-flight、文件盤點；含 references/assumptions-template.md）
│       ├── wf-verify/                   # Stage 6 Final Verify（補齊上游缺口）
│       └── wf-optimize/                 # 程式最佳化專線（Track A 架構深化 / Track B 效能基準）
├── upstream/
│   └── mattpocock/                      # 20 個精選 mattpocock/skills 原檔（含 LICENSE，不直接修改）
├── overlays/                            # 15 份治理疊加層：建置時插在 frontmatter 之後、覆蓋衝突的上游正文
│   ├── grilling.md
│   ├── to-spec.md
│   ├── to-tickets.md
│   ├── code-review.md                   # 內含 <!-- ADAPTER:independent-review -->
│   ├── improve-codebase-architecture.md
│   ├── implement.md
│   ├── implement-spec.md
│   ├── wayfinder.md
│   ├── research.md
│   ├── prototype.md
│   ├── tdd.md
│   ├── handoff.md
│   ├── domain-modeling.md
│   ├── pr.md
│   └── retro.md
├── adapters/                            # 四平台最小差異層
│   ├── claude-code/
│   ├── codex/
│   ├── antigravity/
│   └── cursor/
├── scripts/
│   └── sync.mjs                         # 零相依跨平台同步腳本（Node.js）
└── tests/
    └── sync.test.mjs                    # 自動化測試
```

> 上游原檔保留在 `upstream/mattpocock/` 不動手改；治理 overlay **插在 frontmatter 之後、上游正文之前**，衝突時以 overlay 為準。日後可用 `--upstream <新版 mattpocock/skills 路徑>` 升級（授權文字優先讀該目錄的 `LICENSE`，否則回退到內建 `upstream/mattpocock/LICENSE`）。每個 skills 輸出目錄含 `THIRD_PARTY_NOTICES.md`（Matt Pocock MIT）與 `.dev-workflow-kit-manifest.json`（記錄該目錄目前安裝的 `platforms`、套件擁有的 `skills` 與 `files`）。`--prune` / `--uninstall` 只刪 manifest 裡屬於本套件的路徑，不會清掉使用者自己的 skill。

## 快速使用：同步到目標專案

需求：Node.js 18+（無外部套件相依）。

```bash
# 先預覽將產生的檔案（不寫入磁碟）
node scripts/sync.mjs --target /path/to/your-project --dry-run

# 同步全部 4 個平台（23 個整合 skills + 入口規則 + .gitignore + THIRD_PARTY_NOTICES）
node scripts/sync.mjs --target /path/to/your-project

# 只同步部分平台（支援別名 claude、agy）。
# Codex 與 Antigravity 共用 `.agents/skills` 與 `AGENTS.md`：若 manifest 已記錄其中一個，再同步另一個會一併保留，不會覆寫掉已安裝的平台。
node scripts/sync.mjs --target /path/to/your-project --platforms claude,codex,antigravity

# 直接從本機最新版的 mattpocock/skills repo 拉取上游並同步
node scripts/sync.mjs --target /path/to/your-project --upstream /path/to/mattpocock-skills

# 只移除 manifest 記錄過、且這次不再輸出的套件 skill／檔案。
# 不會刪使用者自己的 skill。尚無 manifest 時，未知目錄會原樣保留並印出警告。
node scripts/sync.mjs --target /path/to/your-project --prune

# 移除本套件寫入的 skills 與標記區塊（保留專案其他內容、.gitignore，以及沒有標記的檔案）。
# Codex 與 Antigravity 共用 `.agents/skills` 和 `AGENTS.md`：只解除其中一個時，會為仍安裝的平台重寫共用目錄。
# 不可與 --prune 同時使用。
node scripts/sync.mjs --target /path/to/your-project --uninstall
```

### 各平台輸出對照

| 平台 | Skills 輸出目錄（23 個 skills） | 入口規則檔案 |
|---|---|---|
| **Antigravity** | `.agents/skills/` | `AGENTS.md`（標記區塊非破壞式更新） |
| **Codex** | `.agents/skills/` | `AGENTS.md`（標記區塊非破壞式更新） |
| **Claude Code** | `.claude/skills/` | `CLAUDE.md`（標記區塊非破壞式更新） |
| **Cursor** | `.cursor/skills/` | `.cursor/rules/dev-workflow.mdc` |

每個輸出目錄都會寫入 `.dev-workflow-kit-manifest.json`。`.gitignore` 只在**還沒有**涵蓋倉庫根目錄 `.workflow/` 的規則、且使用者也沒有對 `.workflow` 寫否定規則時，才會追加 `.workflow/`。`docs/.workflow/` 或 `.workflow/cache/` 不算涵蓋根目錄。若已有 `!.workflow` 這類否定規則，腳本不會覆蓋它，並在 `.workflow/` 仍未被忽略時印出警告。

## 驗證測試

覆蓋 overlay 前置覆蓋、授權聲明、gitignore negation、`--prune` / `--uninstall` 與跨平台注入。

```bash
node --test tests/sync.test.mjs
```
