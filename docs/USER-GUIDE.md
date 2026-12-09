# dev-workflow-kit 完整工作流與使用說明書

這份說明書介紹如何安裝、操作與維護 `dev-workflow-kit`：一套整合 **Matt Pocock Skills**、**9 階段開發工作流** 與 **程式最佳化專線（`wf-optimize`）** 的跨平台 AI 協作流程，支援 **Claude Code、Codex、Antigravity、Cursor**，同時適用個人開發與團隊協作。

---

## 目錄

1. [快速上手（30 秒安裝到專案）](#1-快速上手30-秒安裝到專案)
2. [完整工作流總覽（9 階段 + 最佳化專線）](#2-完整工作流總覽9-階段--最佳化專線)
3. [任務規模分級（Small / Medium / Large）與實戰情境](#3-任務規模分級small--medium--large與實戰情境)
4. [九階段詳細運作方式與關卡](#4-九階段詳細運作方式與關卡)
5. [程式最佳化專線（`wf-optimize`）實戰指南](#5-程式最佳化專線wf-optimize實戰指南)
6. [四個平台實戰操作與 Prompt 範本庫](#6-四個平台實戰操作與-prompt-範本庫)
7. [全部 23 個 Skills 速查表](#7-全部-23-個-skills-速查表)
8. [檔案落點與 Git 版控規則](#8-檔案落點與-git-版控規則)
9. [CLI 維運指南（同步、升級、清理、移除）](#9-cli-維運指南同步升級清理移除)
10. [常見問題（FAQ）](#10-常見問題faq)

---

## 1. 快速上手（30 秒安裝到專案）

### 環境需求
- **Node.js 18+**（零外部套件相依，不需要 `npm install`）
- 目標專案建議為 Git repository

### 安裝步驟

```bash
# 1. 下載本套件到本機任一位置（只需做一次）
git clone https://github.com/Joseph-MingEn/dev-workflow-kit.git ~/dev-workflow-kit

# 2. 先用 --dry-run 預覽會寫入目標專案的檔案（不會修改任何檔案）
node ~/dev-workflow-kit/scripts/sync.mjs --target /path/to/your-project --dry-run

# 3. 正式同步（預設安裝全部 4 個平台）
node ~/dev-workflow-kit/scripts/sync.mjs --target /path/to/your-project
```

如果只使用部分平台，可加上 `--platforms`（支援別名 `claude`、`agy`）：

```bash
node ~/dev-workflow-kit/scripts/sync.mjs \
  --target /path/to/your-project \
  --platforms claude,codex,antigravity,cursor
```

### 安裝完成後，目標專案會多出什麼？

| 平台 | Skills 目錄（23 個 skills） | 入口規則檔案 |
|---|---|---|
| **Antigravity** | `.agents/skills/` | `AGENTS.md`（標記區塊，不覆蓋既有內容） |
| **Codex** | `.agents/skills/` | `AGENTS.md`（標記區塊，不覆蓋既有內容） |
| **Claude Code** | `.claude/skills/` | `CLAUDE.md`（標記區塊，不覆蓋既有內容） |
| **Cursor** | `.cursor/skills/` | `.cursor/rules/dev-workflow.mdc` |

另外還會：
- 在各 skills 輸出目錄寫入 `THIRD_PARTY_NOTICES.md`（Matt Pocock MIT 授權聲明）與 `.dev-workflow-kit-manifest.json`（供安全 `--prune` 與 `--uninstall` 追蹤套件檔案）。
- 若 `.gitignore` 尚未忽略根目錄 `.workflow/`（且無否定規則），自動追加 `.workflow/`，避免過程檔誤進 Git。

---

## 2. 完整工作流總覽（9 階段 + 最佳化專線）

### 標準開發流程

```mermaid
flowchart LR
    S1["1. Grill-me<br/>grill-with-docs / grill-me"] --> S2["2. Spec<br/>to-spec"]
    S2 --> S3["3. Plan<br/>to-tickets / wayfinder / plan.md"]
    S3 --> S4["4. Implement<br/>Git Pre-flight + tdd / implement<br/>+ 開發自檢"]
    S4 --> S5["5. Code Review<br/>code-review (雙軸獨立審查)"]
    S5 -->|Blocker 修復，最多 3 輪| S4
    S5 --> S6["6. Final Verify<br/>wf-verify (對照 Spec 驗收)"]
    S6 -->|失敗回修，最多 3 輪| S4
    S6 --> S7["7. Document<br/>document-checklist"]
    S7 --> S8["8. PR<br/>pr (Draft/Ready 門檻)"]
    S8 --> S9["9. Retro<br/>retro (開 PR + 合併後)"]
```

### 程式最佳化專線（`wf-optimize`）

```mermaid
flowchart LR
    OPT["wf-optimize"] --> A["Track A：架構與結構最佳化<br/>improve-codebase-architecture<br/>+ codebase-design + Expand-Contract"]
    OPT --> B["Track B：效能與資源最佳化<br/>測試保護網 → Baseline → Profiling<br/>→ 小步優化 → Before/After"]
    A --> OUT[".workflow/&lt;slug&gt;/optimize.md"]
    B --> OUT
    OUT --> R["接回 Stage 5–9<br/>code-review → wf-verify → Document → PR → Retro"]
```

### 核心設計原則（五大護欄）
1. **風險導向人工確認**：一般可逆工作由 AI 自主推進，只在**重大需求歧義、重大設計取捨、不可逆高風險操作（One-way Door）、連續 3 輪失敗、或修改共用 SOP/Skills** 時停下確認。
2. **先自檢再審查**：Stage 4 必須先跑過開發期基礎檢查（build / lint / tests），禁止把未測過的程式碼直接丟給獨立 Reviewer。
3. **雙軸獨立審查＋安全降級**：Stage 5 平行派出兩個獨立上下文 subagent（**Standards + Fowler 12 Smells** 軸與 **Spec** 軸）；若平台環境無法啟動獨立 subagent，降級為嚴格雙軸自審並**強制建為 Draft PR**。
4. **3 輪回退上限**：Review 或 Verify 連續 **3 輪**未通過，或實作者與 reviewer 意見衝突，強制停下交由人裁決，杜絕無限迴圈。
5. **PR 自主建立、合併另授權**：流程啟動後 AI 可自主在功能分支 commit、push 並建 PR；**永遠禁止自主合併 PR**，合併前必須取得你的明確授權。

---

## 3. 任務規模分級（Small / Medium / Large）與實戰情境

啟動 `dev-workflow` 時，AI 會先判斷 **協作模式（Solo / Team）** 與 **任務規模（Small / Medium / Large）** 並說明理由，你隨時可以要求升級或降級。

| 規模 | 典型情境 | 流程執行方式 | 產出放哪裡 |
|---|---|---|---|
| **Small (S)** | 修 typo、單點 bug fix、微調文案或局部邏輯 | 合併 1–3 為對話簡短確認 → Stage 4（Pre-flight + 實作 + 自檢）→ Stage 5（`code-review`）→ Stage 6（`wf-verify`）→ Stage 7（說明無需改文件）→ Stage 8（`pr`）→ Stage 9（數行回顧） | 全部留在對話中，不建 `.workflow/` 檔案 |
| **Medium (M)** | 新增 API 端點、新增 UI 流程、跨多檔的行為調整 | 完整走 1–9，以 `state.md`、`spec.md`、輕量 `plan.md`（或 2–4 張本地 tickets）追蹤，執行 `implement` + `tdd` | 優先沿用專案慣例；無慣例時放 `.workflow/<task-slug>/` |
| **Large (L)** | 跨模組架構調整、新子系統、高風險資料遷移、或跨多輪對話 | 超出單次對話時先用 `wayfinder` 畫決策地圖 → `grill-with-docs` → `to-spec` → `to-tickets`（垂直切片 task graph）→ `implement-spec` + `tdd`（跨對話用 `handoff`）→ Stage 5–9 | 專案既有 Issue Tracker 或 `.workflow/<task-slug>/` |

### 個人模式（Solo） vs. 團隊模式（Team）

| 項目 | 個人模式（Solo） | 團隊模式（Team） |
|---|---|---|
| **自動判定訊號** | 個人 repo、無團隊審查規範 | 專案含 `CODEOWNERS`、PR template、分支保護或多人協作 |
| **人工審查** | 預設由獨立 AI 審查；高風險或 One-way Door 改動請你確認 | 獨立 AI 審查後，重要變更（架構、API、資安、DB schema、核心邏輯）在 PR 標記需指定人工 reviewer |
| **文件與 Tracker** | 過程檔放 `.workflow/`，摘要寫進 PR body | 優先遵守專案既有的 Issue Tracker、PR template、RFC/ADR 慣例 |

### 執行模式：Interactive（預設） vs. One-shot

在提示詞裡**明確寫出「one-shot」**才會啟用，AI 不會自己切換：

```text
用 dev-workflow one-shot 實作：匯出報表支援 CSV 下載
```

| 項目 | Interactive | One-shot |
|---|---|---|
| **需求釐清** | 逐輪問你、等你確認 | AI 查程式碼自答，寫進 `.workflow/<slug>/assumptions.md`（Small 寫在 PR body） |
| **設計取捨** | 停下確認 | 優先選可逆方案並記成 `significant` 假設 |
| **One-way Door / 合併 PR** | 須你確認 | **一樣須你確認，不放寬** |
| **3 輪上限 / reviewer 分歧 / 需求回退** | 停下裁決 | 需求層級回退最多自主 1 次（Medium/Large 記 `state.md` `Spec Rollback: 1/1` 與 `assumptions.md`；Small 記在對話並帶入 PR body／暫停交接）；第 2 次或 Review/Verify 連 3 輪失敗 → 暫停交接（有程式變更則 commit＋`⏸ Paused` Draft PR；尚無程式變更則直接於對話回報卡點與選項） |
| **Large 任務** | 逐步確認 | 跑完 Stage 1–3 後固定暫停一次讓你看計畫，再跑完 4–9 |
| **`wf-optimize` 最佳化專線** | 逐項確認候選與指標 | 支援 One-shot（`G-O`）：Track A 自動挑 `Strong` 可逆候選並記假設；Track B 量不出可重現 Baseline 立即暫停交接（尚無程式變更則在對話回報卡點，不開 PR），禁止猜測性優化 |
| **PR 狀態** | 依 Review / Verify | 另外：有未確認的 `significant` 假設 → 強制 Draft |
| **Retro 假設準確率** | 一般環境回顧 | 另統計 `significant` 假設的 `confirmed` vs. `overturned` 比例與被推翻根因 |

暫停後回覆 `continue` 或你的裁決，Medium / Large 會讀 `state.md` 與 `assumptions.md` 從斷點續跑；Small 則依對話中的暫停交接摘要（與既有 Draft PR 說明，若有）續跑並沿用已消耗的 `Spec Rollback` 額度。`wayfinder` 屬跨多 session 的探索式 HITL 決策地圖，**不適用 One-shot**（先以 Interactive 完成地圖，再對定案 spec 使用 One-shot）。完整規則見 SOP 第 4 節 Gate Policy。

---

## 4. 九階段詳細運作方式與關卡

### Stage 1：Grill-me（需求拷問）
- **使用技能**：`grill-with-docs`（程式專案推薦，同步維護 `GLOSSARY.md` 與 ADR）、`grill-me` / `grilling`
- **做什麼**：以「設計樹（design tree）」分輪提問，一次問完目前可回答的 frontier 問題，每題附建議預設值（你可以直接回「1B、2A、3C」快速收斂）。凡是能從 codebase 查到的事實由 AI 自行查證，不拿來問你。
- **通過條件**：重大歧義已解決、非目標明確。

### Stage 2：Spec（規格定義）
- **使用技能**：`to-spec`（＋ `overlays/to-spec.md`）
- **做什麼**：將已釐清的需求整理成 Problem Statement、Solution、User Stories、Implementation Decisions、**Testing Seams**（要從哪個公開介面測試）、可驗證的 Acceptance Criteria 與 Out of Scope。
- **落點**：Small 留對話；Medium / Large 寫入專案規格目錄或 `.workflow/<task-slug>/spec.md`。

### Stage 3：Plan（實作規劃）
- **使用技能**：`to-tickets`（＋ `overlays/to-tickets.md`）、`wayfinder`（超大任務）、或 Medium 的輕量 `plan.md`
- **做什麼**：拆成可獨立驗證的 **tracer-bullet 垂直切片**（含依賴與 blocking 關係）；若是跨多檔改介面/型別的寬重構，採用 **Expand–Contract**（先擴充 → 分批遷移 → 再移除舊介面）。每份計畫必須包含「開發期自檢指令」與「最終驗收方式」。

### Stage 4：Implement（實作與開發自檢）
- **使用清單與技能**：`dev-workflow/references/implement-checklist.md` → `tdd` + `implement`（單分支）或 `implement-spec`（多 ticket task graph）；遇疑難雜症搭配 `diagnosing-bugs`；長任務跨對話用 `handoff`。
- **動工前 Git Pre-flight**：確認不在 `main` / `master`、工作區乾淨無無關改動、`.workflow/` 不會被 staged。
- **通過條件**：在功能分支完成實作與 commit（禁提交 `.workflow/`、禁 force push），**且 build / typecheck / lint / 相關單元測試全過**，整理自檢摘要交給 Stage 5。

### Stage 5：Independent Code Review（雙軸獨立審查）
- **使用技能**：`code-review`（＋ `overlays/code-review.md` ＋ 各平台 `independent-review.md`）
- **做什麼**：平行啟動 **兩個隔離上下文唯讀 subagent**：
  1. **Standards 軸**：對照專案規範檔案（如 `CODING_STANDARDS.md`）＋ Fowler 12 Code Smells 基準 ＋ 輕量效能/結構冗餘檢查。
  2. **Spec 軸**：對照 `spec.md`（最佳化任務對照 `optimize.md`）檢查遺漏需求、scope creep 與行為錯誤。
- **分級與處置**：
  - `Blocker`：實作者自行修復、重跑開發自檢，再啟動新一輪獨立雙軸重檢（**上限 3 輪**）。
  - `Needs User Decision`：停下給你選項裁決。
  - `Non-blocking`：可順手安全修，或記錄於 PR 不阻塞流程（大範圍重構建議拆成後續 `wf-optimize`）。
- **降級規則**：若工具無法啟動隔離 subagent，改嚴格雙軸自審、標註 `Independent Review: Skipped (<原因>)`，Stage 8 **強制建立為 Draft PR**。

### Stage 6：Final Verify（最終驗收）
- **使用技能**：`wf-verify`
- **做什麼**：在 Review 修完所有 Blocker 後，針對最終程式碼執行與風險相稱的測試（單元/整合/E2E/實際指令驗證/Benchmark），逐條對照 Spec AC（或 `optimize.md`）產出證據表。
- **重要規則**：
  - 無法驗證的項目不可宣稱通過，必須記錄「項目、原因、影響」，關鍵驗證缺項於 Stage 8 強制開 **Draft PR**。
  - 若 Verify 失敗回改且改動超出極小微調，必須先回 Stage 5 補做受影響範圍的審查，再重跑 Verify（上限 3 輪）。

### Stage 7：Document（受影響文件更新）
- **使用清單**：`dev-workflow/references/document-checklist.md`（配合 `domain-modeling`）
- **做什麼**：盤點四類文件——領域資產（`GLOSSARY.md` / `docs/adr/`）、使用者文件（`README` / CLI `--help`）、開發者文件（API / Schema / `.env.example`）、維運文件（部署 / migration / runbook）。
- **通過條件**：受影響文件皆已更新並與最終程式碼一致；若完全無需更新，於回報與 PR 中用一句話說明原因。

### Stage 8：PR（建立 Pull Request）
- **使用技能**：`pr`（＋ `overlays/pr.md`）
- **PR 內容結構**：
  - `Summary`：用最精簡的視覺化呈現（diff-sketch、call tree、file tree、Mermaid 圖或 pseudocode）
  - `Evidence`：Before / After 實測輸出、截圖或 Verify 證據表
  - `Merge Danger`：**Door**（One-way / Two-way）＋ **Blast Radius**
  - `Code Review Status`、`Documentation`、`Open Gaps`、`Assumptions`（One-shot 時必填，未確認 `significant` 假設列於頂部）
- **Draft vs. Ready 強制門檻**：
  - **Ready PR**：獨立雙軸審查完成無未解 Blocker **且** 關鍵 Final Verify 全數通過。
  - **Draft PR**：只要獨立 Review 降級/未完成、關鍵 Verify 缺項、尚有阻塞待確認，或 **One-shot 仍有未確認（`open`）的 `significant` 假設**，**一律開為 Draft PR** 並於頂部標明缺項或假設清單；補齊缺項或確認假設前不得轉 Ready（僅有 `trivial` 假設不影響 Ready）。
- **授權邊界**：AI 可自主 push 與建 PR；**合併必須等你明確授權**。

### Stage 9：Retro（兩段式回顧）
- **使用技能**：`retro`（＋ `overlays/retro.md` ＋ `writing-for-agents`）
- **兩段式執行**：
  - **Phase 1（開 PR 後立即執行）**：簡短回顧本次順暢點、摩擦點、回退根因與 Agent 環境 7 大改善維度（Navigation、Automated checks、Coding standards、AGENTS.md、Tool economy、No-ops、Information access）。Small 留對話 3–5 行；Medium/Large 寫入 `.workflow/<slug>/retro.md`。
  - **Phase 2（PR 合併後選用）**：你可在 PR 合併後手動呼叫 `retro` 並附上 PR 連結，補入人工 review 與 CI 的經驗。
- **改善落地權限**：明確低風險局部改善可直接做並回報；涉及修改共用 SOP、`AGENTS.md`/`CLAUDE.md` 或 skills 時，必須先提案經你同意再改。

---

## 5. 程式最佳化專線（`wf-optimize`）實戰指南

不要把大範圍重構或深度效能調校硬塞進功能 PR。遇到「想整理架構、消除技術債、加速效能、降記憶體或縮 bundle」時，直接啟動 `wf-optimize`：

### Track A：架構與結構最佳化（可讀性、可測性、模組深度）
1. 呼叫 `improve-codebase-architecture`（搭配 `codebase-design`）：掃描近期高頻異動的熱點模組，產出互動式 HTML 視覺報告（每個候選附 Before/After 架構圖與推薦強度）。
2. 你挑選要處理的候選，透過 `grilling` 敲定介面與 seam。
3. **先補測試保護網**：目標區域沒有 seam 測試時，先補寫行為鎖定測試跑綠再動結構。
4. 小步重構（局部深化或消除 Fowler 12 Smells；跨多檔寬重構走 `to-tickets` 的 **Expand–Contract**）。
5. 記錄至 `.workflow/<task-slug>/optimize.md` 後接回 **Stage 5 → 9**。

### Track B：效能與資源最佳化（Latency / Throughput / Memory / SQL / Bundle）
1. **禁止猜測性優化**：沒有可重現基準數據前不改一行程式。
2. 建立 **Baseline**（固定環境與資料集，至少測 3 次取中位數）。
3. 透過 profiler、flamegraph、`EXPLAIN ANALYZE` 或 `diagnosing-bugs` 找到真正瓶頸。
4. 先確認正確性與邊界測試齊備（特別是快取失效與併發一致性）。
5. 每次只套用一個高槓桿假設，立刻重跑**正確性測試 ＋ 同一套 Benchmark**；若改善微弱卻傷害可讀性，直接回退。
6. 填好 `optimize.md` 的 **Before vs. After 對照表**，接回 **Stage 5（`code-review`）→ Stage 6（`wf-verify` 核對 `optimize.md`）→ Stage 7–9**。

---

## 6. 四個平台實戰操作與 Prompt 範本庫

### 各平台怎麼啟動？

| 平台 | 讀取路徑 | 呼叫方式範例 |
|---|---|---|
| **Claude Code** | `.claude/skills/` + `CLAUDE.md` | 輸入 `/dev-workflow ...`、`/wf-optimize ...`，或直接用自然語言描述任務 |
| **Codex** | `.agents/skills/` + `AGENTS.md` | 輸入 `$dev-workflow ...`、`$wf-optimize ...`，或直接描述需求 |
| **Antigravity** | `.agents/skills/` + `AGENTS.md` | 直接提 skill 名稱（如「用 `dev-workflow` 實作...」、「用 `wf-optimize` 優化...」） |
| **Cursor** | `.cursor/skills/` + `.cursor/rules/dev-workflow.mdc` | 在 Agent Chat 提 `/dev-workflow`、`/wf-optimize` 或直接描述需求 |

> **跨平台補充**：有 10 個上游 Matt Pocock skill 帶有 `disable-model-invocation: true` / `allow_implicit_invocation: false`。本套件已在 `dev-workflow`、`wf-optimize` 與入口規則中配置好**直接讀取相鄰 `../<skill-name>/SKILL.md`** 的指引，因此四個平台都能無痛自動串接整條工作流。

### 常用 Prompt 範本（可直接複製貼上）

#### 1. 完整開發一個新功能（從 Stage 1 走到 Stage 9）
```text
用 dev-workflow 幫我開發「支援匯出報表為 CSV」功能。先判定規模與模式，從 grill-me 開始。
```

#### 2. 處理一個小修正（自動走 Small 快速通道）
```text
用 dev-workflow 修正登入表單 email 前後空白未 trim 的問題，這應該屬於 Small 任務。
```

#### 3. 掃描並深化專案架構（Track A 最佳化）
```text
用 wf-optimize（Track A）掃描 src/orders 近期常改的模組，找出淺模組並給出互動式架構改善報告。
```

#### 4. 針對慢 API / 查詢做效能最佳化（Track B 最佳化）
```text
用 wf-optimize（Track B）優化 GET /api/reports 的回應時間，目標是 p95 降到 200ms 以下。先建立測試保護網與可重現 benchmark，不要猜測性修改。
```

#### 5. 已經自己寫好 code，只想單獨跑雙軸獨立審查 + 驗收 + 開 PR
```text
請依序執行 code-review（以 main 為基準）、wf-verify 與 pr，幫我檢查目前的分支並建立 PR。
```

#### 6. 除錯一個難搞的 bug 或效能退化
```text
用 diagnosing-bugs 調查為什麼 webhook 重試偶爾會重複入帳，先建立可重現的紅燈迴圈再提假設。
```

#### 7. 長任務做到一半想換新對話接力
```text
用 handoff 把目前進度整理到 .workflow/<task-slug>/handoff.md，方便下一個 session 接手。
```

#### 8. PR 合併後執行第二段 Retro
```text
用 retro 執行 Phase 2 合併後回顧，參考 PR #128 的人工 review 與 CI 紀錄，整理這次環境與規則可改善之處。
```

#### 9. One-shot 跑完整功能或程式最佳化（自動推進＋安全煞車）
```text
用 dev-workflow one-shot 實作：匯出報表支援 CSV 下載（含完整測試與 PR，有重大假設請開 Draft PR 並置頂列出）
```
```text
用 wf-optimize（Track B）one-shot 優化 GET /api/reports 的回應時間。若量不出可重現 baseline 請立即暫停交接，不要猜測性修改。
```

---

## 7. 全部 23 個 Skills 速查表

### 核心自建與補齊 Skills（3 個）

| Skill | 定位 | 何時呼叫 |
|---|---|---|
| `dev-workflow` | 9 階段總控 Orchestrator | 從頭到尾走完功能開發、修 bug 或重構 |
| `wf-verify` | Stage 6 Final Verify | Review 後對照 Spec / `optimize.md` 逐項驗收並留證據 |
| `wf-optimize` | 程式最佳化專線 | 架構深化（Track A）或效能/資源優化（Track B） |

### 整合的 Matt Pocock Skills（20 個，已套用 15 份治理 Overlays）

| 分類 | Skill | 用途 | 是否有治理 Overlay |
|---|---|---|---|
| **需求釐清** | `grilling` | 設計樹多輪拷問引擎 | 有（One-shot 改為自答＋假設紀錄） |
| | `grill-me` | 啟動 `grilling`（非程式/一般設計） | — |
| | `grill-with-docs` | `grilling` + `domain-modeling`（程式專案首選） | — |
| | `domain-modeling` | 同步維護 `GLOSSARY.md` 與 `docs/adr/` | 有（Small 不新建檔案；One-shot 依 Gate Policy 記假設不反問） |
| **規劃與探索** | `to-spec` | 收斂成含 Testing Seams 與 AC 的 Spec | 有（預設 `.workflow/spec.md`） |
| | `to-tickets` | 拆成垂直切片 task graph / Expand–Contract | 有（依規模彈性、寫 `.workflow/`） |
| | `wayfinder` | 超出單次 session 的大型決策地圖 | 有（寫 `.workflow/`、禁未授權 push、不適用 One-shot） |
| | `research` | 背景一手資料調查 | 有（寫 `.workflow/`、禁未授權 push） |
| | `prototype` | 快速拋棄式原型驗證邏輯或 UI | 有（隔離清理，防混進 PR） |
| **實作與除錯** | `tdd` | Red-Green 垂直切片測試驅動 | 有（沿用 Spec 已確認 seams） |
| | `implement` | 單分支實作（配 `tdd`） | 有（交還 Stage 5 審查、禁提交 `.workflow/`） |
| | `implement-spec` | 多子 agent 併行實作 task graph | 有（禁 Stage 4 內 review 或轉 Ready） |
| | `diagnosing-bugs` | 6 階段除錯與效能退化診斷迴圈 | — |
| | `handoff` | 跨對話上下文交接文件 | 有（寫 `.workflow/<slug>/handoff.md`） |
| **架構與品質** | `codebase-design` | Deep Modules、Seam、Deletion Test 設計詞彙 | — |
| | `improve-codebase-architecture` | 熱點掃描＋互動 HTML 架構深化報告 | 有（One-shot 依 `G-O` 自動挑 `Strong` 可逆候選並記假設，無則暫停交接） |
| | `code-review` | Standards(+Fowler 12 Smells) & Spec 雙軸獨立審查 | 有（4 平台適配、3 輪上限、Draft 降級、`optimize.md`） |
| **交付與復盤** | `pr` | 視覺化 Summary + Evidence + Merge Danger | 有（Draft/Ready 門檻、One-shot 假設／`Paused` 暫停交接不進 Stage 9、合併另授權） |
| | `retro` | Agent 環境 7 大維度改善回顧 | 有（兩段式＋One-shot 假設準確率統計＋改共用規則須提案確認） |
| | `writing-for-agents` | 撰寫給 AI agent 閱讀的高效規則與文件 | — |

---

## 8. 檔案落點與 Git 版控規則

### 不入 Git 版控（過程工作檔，預設於 `.workflow/<task-slug>/`）
- `state.md`：規模分級、階段狀態、回退計數與未完成缺項
- `spec.md` / `plan.md` / `tickets/`：任務過程規格與拆解計畫（若專案無固定規格目錄時）
- `optimize.md`：最佳化 Baseline、瓶頸證據與前後對比
- `assumptions.md`：One-shot 模式下的假設紀錄（決策、依據、`significant` / `trivial` 分級與狀態）
- `handoff.md` / `research/` / `prototype/` / `wayfinder/`：跨對話交接與調查草稿
- `retro.md`：開發復盤紀錄

> 這些檔案專為保留跨階段記憶設計；最終真正需要留給團隊看的**關鍵決策、驗收證據與 Merge Danger**，會濃縮寫進 **PR 描述**。

### 正式入 Git 版控（專案長期資產）
- 程式碼變更與對應測試
- `GLOSSARY.md` 與 `docs/adr/`（當有真實領域詞彙或難逆轉架構取捨時）
- Stage 7 更新的使用者、開發者與維運文件（`README.md`、API docs、runbook 等）
- 若專案本來就有 `docs/specs/` 或外部 Issue Tracker（GitHub / Linear），一律優先沿用專案慣例。

---

## 9. CLI 維運指南（同步、升級、清理、移除）

[scripts/sync.mjs](../scripts/sync.mjs) 支援以下完整維運操作：

### 1. 增量同步（新增平台不洗掉既有平台）
```bash
# 先裝 Codex
node scripts/sync.mjs --target /path/to/proj --platforms codex

# 之後補裝 Antigravity（會自動與 manifest 中的 Codex 合併保留，不會洗掉 Codex）
node scripts/sync.mjs --target /path/to/proj --platforms antigravity
```

### 2. 升級上游 `mattpocock/skills`
```bash
# 直接指向本機最新 git pull 的 mattpocock/skills，自動套用所有 overlays 與新版 LICENSE
node scripts/sync.mjs --target /path/to/proj --upstream /path/to/mattpocock-skills
```

### 3. 清理過期的套件舊檔（安全 `--prune`）
```bash
# 只刪除 .dev-workflow-kit-manifest.json 曾記錄、且本次不再產出的套件 skill/檔案
# 絕對不會刪除目標專案自己寫的其他 skills
node scripts/sync.mjs --target /path/to/proj --prune
```

### 4. 移除本套件（完整或單一平台 `--uninstall`）
```bash
# 移除所有平台（保留專案其他 AGENTS.md/CLAUDE.md 內容、.gitignore 與使用者放在 skill 目錄內的自訂檔）
node scripts/sync.mjs --target /path/to/proj --uninstall

# 先用 --dry-run 確認會移除哪些項目（與實際執行路徑完全一致）
node scripts/sync.mjs --target /path/to/proj --uninstall --dry-run

# 只移除 Codex（若 Antigravity 也在 .agents/skills 中，會自動為 Antigravity 重寫共用目錄與 AGENTS.md）
node scripts/sync.mjs --target /path/to/proj --platforms codex --uninstall
```

> `--uninstall` 不可與 `--prune` 同時使用；若目標 `.gitignore` 已有自訂 `.workflow/` 規則，同步不會破壞原規則（且對 `!.workflow/` 否定規則會保留並印出 warning）。

### 5. 如何客製化自己的團隊規則（不改壞上游）
- **不要直接改 `upstream/mattpocock/`**，保持上游原檔乾淨以便日後升級。
- 想微調工作流門檻：修改 `core/sop.md`、`core/entry-rule.md` 或對應的 `overlays/<skill>.md`。
- 想調整某個平台的獨立審查呼叫方式：修改 `adapters/<platform>/independent-review.md`。
- 改完後執行測試確認零破壞，再重新 `sync.mjs` 同步到專案：
  ```bash
  node --test tests/sync.test.mjs
  ```

---

## 10. 常見問題（FAQ）

**Q1：為什麼 AI 把我的 PR 開成 Draft PR？怎麼轉成 Ready？**  
A：依規則，只要「獨立雙軸 Review 未完成（含環境限制降級為自審）」、「關鍵 Final Verify 有無法驗證項目」、「尚有阻塞待確認」，或「**One-shot 仍有未確認（`open`）的 `significant` 假設**」（或因 Gate 暫停交接而建立的 `## ⏸ Paused` Draft PR），就必須開成 Draft PR 並在 PR 頂部 `Open Gaps`／`Assumptions` 寫明原因。補完缺項（例如補跑獨立 `code-review`、在 staging 補完驗證並更新 Evidence）或確認假設後，即可將 PR 標記為 Ready。

**Q2：為什麼 AI 開完 PR 就停了，沒有幫我 Merge？**  
A：依授權邊界（Q15=A），流程只授權 AI 自主建立 PR；**合併 PR 屬不可逆風險操作**，永遠需要你明確下令（並遵守專案的 CI 與人工審查規則）。

**Q3：如果我的專案已經有 `AGENTS.md` 或 `CLAUDE.md`，同步會覆蓋掉嗎？**  
A：不會。`sync.mjs` 只管理 `<!-- dev-workflow-kit:start -->` 與 `<!-- dev-workflow-kit:end -->` 之間的區塊，檔案其餘所有內容都會原封不動保留。

**Q4：小改動也要走完 9 個階段、寫一堆文件嗎？**  
A：不用。Small 任務會把 1–3 階段合併成對話中的簡短確認，也不會建立任何 `.workflow/` 檔案；只守住最關鍵的三條品質底線：**開發自檢、Code Review、Final Verify**。

**Q5：同步時看到 `.gitignore` warning 說 `.workflow/` 未被忽略怎麼辦？**  
A：代表目標專案的 `.gitignore` 裡有針對 `.workflow` 的否定規則（例如 `!.workflow/`）。為了避免蓋掉你的刻意設定，腳本不會強行覆蓋；請依需求手動確認 `.gitignore` 順序，避免把過程檔 commit 進 PR。
