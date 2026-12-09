# 完整開發工作流 SOP（Single Source of Truth）

這份文件定義從需求釐清、實作驗證到程式最佳化與復盤的完整開發流程，整合 **Matt Pocock Skills** 的工程方法（Design-tree Grilling、Domain Modeling、Tracer-bullet Slices、TDD、Deep Modules、Two-axis Code Review、Visual PR、Agent-environment Retro）與跨平台治理規範，同時支援**個人**與**團隊**協作，跨 Claude Code、Codex、Antigravity、Cursor 使用。

---

## 1. 總覽流程

### 標準開發流（Feature / Bug Fix / Refactor）
```text
1. Grill-me        (grilling / grill-with-docs + domain-modeling)
2. Spec            (to-spec)
3. Plan            (to-tickets / wayfinder / 輕量 plan.md)
4. Implement       (Git Pre-flight + tdd / implement / implement-spec + 開發自檢)
5. Code Review     (code-review 雙軸獨立審查 + 平台適配與降級規則)
6. Final Verify    (wf-verify 對照 Spec 逐項驗收與證據表)
7. Document        (document-checklist + GLOSSARY.md / ADR / 使用者與維運文件)
8. PR              (pr 視覺化摘要 + Evidence + Merge Danger + Draft/Ready 門檻)
9. Retro           (retro 兩段式回顧 + Agent 環境改善建議)
```

### 程式最佳化專線（Optimization Track：`wf-optimize`）
針對架構整理、程式碼重構或效能調校，透過 `wf-optimize` 進入兩條軌道之一，完成後同樣接回 **5. Code Review → 6. Final Verify → 7. Document → 8. PR → 9. Retro**：
- **Track A：架構與結構最佳化** → `improve-codebase-architecture`（掃描熱點與淺模組、產出互動 HTML 視覺報告）＋ `codebase-design`（Deep Modules、Seam、Deletion Test）＋ `to-tickets`（寬重構使用 Expand–Contract）。
- **Track B：效能與資源最佳化** → 先鎖測試保護網 → 建立可重現 Baseline Benchmark → 用 `diagnosing-bugs` / Profiling 找真實瓶頸（禁止猜測性優化）→ 小步最佳化 → 產出前後數據對比證據。

### 回退與停止規則
- **階段 5（Review）或階段 6（Verify）失敗**：
  - 實作缺陷 → 回到 **4. Implement** 修正。
  - 方案缺陷 → 回到 **3. Plan** 調整後再實作。
  - 需求矛盾或規格遺漏 → 回到 **2. Spec**（必要時回到 **1. Grill-me**）。
- **重檢原則**：Implement 修正後重跑受影響的開發自檢；若修正涉及 Blocker 或超出極小微調，必須補做受影響範圍的 Review 與 Verify。
- **停止與升級上限（最多 3 輪／需求回退 1 次）**：
  - Review 或 Verify 若連續 **3 輪**仍未通過，或實作者與獨立 reviewer 存在設計分歧，**強制停下**（One-shot 依 `G4` 暫停交接），彙整現況、分歧點與選項交由使用者裁決。
  - **One-shot 需求層級回退上限（`Spec Rollback: 0/1`）**：若在 Stage 4–6 發現需求或 Spec 本身有誤須退回 Stage 1–2，One-shot 允許 AI **自主回退修正一次**（Medium / Large 更新 `state.md` 與 `assumptions.md` 將原假設改標為 `overturned` 並補記修正依據；**Small 不建檔，改在對話明確寫出 `Spec Rollback: 1/1` 與被推翻假設，並帶入 PR body 或暫停交接摘要**）；**第 2 次**再觸發需求層級回退時，依 Gate Policy（`G4`）**強制暫停交接**，避免在錯誤需求上空轉。

---

## 2. 任務規模分級（S / M / L）

AI 啟動流程時必須依**變更範圍、風險程度、需求明確度**主動判定任務規模並說明理由；使用者可隨時調整分級。

| 規模 | 判定特徵 | 階段與對應 Skill 組合 | 產出存放位置 |
|---|---|---|---|
| **Small (S)** | 單點修正、低風險、需求明確 | 合併 1–3 為簡短確認 → 4（Git pre-flight + 實作 + 開發自檢）→ 5（`code-review` 或明示降級）→ 6（`wf-verify` 精簡驗收）→ 7（確認無需改文件）→ 8（`pr`）→ 9（數行回顧） | 保留在對話中，不建立額外過程檔 |
| **Medium (M)** | 跨多檔案功能或行為變更、中等風險、有介面或設計取捨 | 1（`grill-with-docs` / `grill-me`）→ 2（`to-spec`）→ 3（輕量 `plan.md` 或 `to-tickets`）→ 4（`implement` + `tdd`）→ 5（`code-review`）→ 6（`wf-verify`）→ 7（`document-checklist`）→ 8（`pr`）→ 9（`retro`） | 寫入專案工作目錄（見第 5 節） |
| **Large (L)** | 跨模組/架構變更、高風險、或跨多輪 session | 先以 `wayfinder` 繪製決策地圖（若超出單次 session）→ 1（`grill-with-docs`）→ 2（`to-spec`）→ 3（`to-tickets` 垂直切片 task graph）→ 4（`implement-spec` + `tdd`，跨 session 用 `handoff`）→ 5–9 完整執行 | 寫入專案工作目錄或專案既有 Issue Tracker |

> **不可省略底線**：即使是 Small 任務，仍不可跳過「開發自檢」、「Code Review（或明示降級原因）」與「對照需求的 Final Verify」。
>
> **上游正文衝突**：同步後的 skill 在 frontmatter 之後插入 governance overlay。若上游指示（例如 `/setup-matt-pocock-skills`、`.scratch/`、實作完立刻 Ready PR）與 overlay 衝突，**以 overlay 為準**。
>
> **可選技能**：`research` / `prototype` 由 `wayfinder` 或使用者單獨呼叫，不插入 1–9 主鏈。`wf-optimize` 可跳過 1–3；無獨立 Spec 時 Stage 6 以 `.workflow/<slug>/optimize.md` 為驗收來源。

### 執行模式（Run Mode：Interactive / One-shot）

執行模式與任務規模是**兩個獨立維度**：規模決定產出哪些過程檔，模式只決定「遇到確認點時停不停」（見第 4 節 Gate Policy）。

| 模式 | 啟用方式 | 行為 |
|---|---|---|
| **Interactive**（預設） | 未明示時一律採用 | 依 Gate Policy 在確認點停下詢問使用者 |
| **One-shot** | 使用者在提示詞中**明確**寫出「one-shot」，或 `state.md` 已記錄 `Run Mode: One-shot`；**AI 不得自行推斷啟用** | 確認點改為「自答＋寫入假設紀錄」或「暫停交接」，一次跑到開 PR |

- **適用範圍**：
  - **Small / Medium**：一次跑完 Stage 1–9。
  - **Large**：自動跑完 Stage 1–3 後**固定暫停一次**（`G-L` checkpoint）讓使用者確認 spec 與 tickets，回覆後再自動跑完 Stage 4–9。
  - **`wayfinder`**：屬跨多 session 的探索式 HITL 決策地圖，**不適用 One-shot**；若 Large 任務需先用 `wayfinder` 繪製地圖，先以 Interactive 完成決策地圖，再對具體定案的 spec 使用 One-shot。
  - **`wf-optimize`**：支援 One-shot（Track A 自動挑選 `Strong` 且可逆之候選深化並記 `assumptions.md`；Track B 必須先量出可重現 Baseline，若量不出或涉及破壞公開契約則依 `G-O` 暫停交接，禁止猜測性優化）。
- **假設紀錄（Assumptions Ledger）**：One-shot 中所有代替使用者做的決策都要記錄，每筆附程式碼證據並分級：
  - `significant`：原本在 Interactive 會停下確認的決策（核心行為解讀、公開介面、資料模型、模組 Seam、外部依賴、使用者可見行為的取捨）。
  - `trivial`：命名、內部實作細節等可隨時改的決策。
  - Medium / Large 寫入 `.workflow/<task-slug>/assumptions.md`（範本見 `dev-workflow/references/assumptions-template.md`）；Small 直接列在 PR body。
- **恢復執行**：暫停後使用者回覆（例如 `continue` 或對卡點的裁決），Medium / Large 任務讀 `state.md` 與 `assumptions.md` 從暫停處續跑；**Small 任務無 `state.md`，改讀對話中的暫停交接摘要（與既有的 Draft PR 說明，若有），並沿用已消耗的 `Spec Rollback` 額度與假設狀態**。使用者裁決過的假設改標為 `confirmed`。

---

## 3. 個人模式 vs. 團隊模式

| 面向 | 個人模式（Solo） | 團隊模式（Team） |
|---|---|---|
| **前置判定** | 無團隊 PR 規則、個人 repo 或使用者指定 | 專案有 `CODEOWNERS` / PR template / 分支保護，或多人協作 repo |
| **獨立 Review** | 預設由獨立 AI agent 執行雙軸 `code-review`；高風險改動請使用者確認 | 預設雙軸獨立 AI `code-review`；重要變更（架構、API、資安、DB schema、核心邏輯）須在 PR 指定人工 reviewer |
| **文件歸檔** | 過程檔放本地 `.workflow/`，重點與視覺化證據進 PR body | 優先沿用專案既有 tracker / RFC / ADR / `GLOSSARY.md` 慣例；過程檔不汙染 commit 歷史 |
| **合併授權** | AI 可自主建 PR；**合併須使用者另外授權** | AI 可自主建 PR；遵守分支保護、CI 與人工 approve 規則，**合併須另外授權** |

---

## 4. 人工確認點（Gate Policy）

**本表是「何時停下」的唯一依據。** 各 skill 的 governance overlay 與上游正文若要求詢問、等待或確認使用者，一律依本表與 `state.md` 的 `Run Mode` 處理；一般可逆工作在兩種模式下都自主推進。

| Gate | 觸發情境 | Interactive | One-shot |
|---|---|---|---|
| **G1 需求歧義** | 不同解讀會改變核心行為（含 `grilling` 逐輪提問與最終共識確認） | 停下詢問 | 查程式碼/文件找證據 → 採推薦答案 → 記 `significant` 假設；**無合理預設**（需求互相矛盾、缺關鍵領域資訊且查不到）→ 暫停交接 |
| **G2 設計取捨** | 架構方向、模組 Seam、資料模型、公開介面、外部依賴、`to-tickets` 粒度確認 | 停下確認 | **優先選可逆方案**（Expand–Contract、feature flag、內部介面）→ 記 `significant` 假設；唯一可行方案屬 One-way Door → 依 G3 |
| **G3 One-way Door** | 資料庫破壞性遷移、刪除資源、安全/權限、發布、對外不可撤回操作 | 停下確認 | **暫停交接（不放寬）** |
| **G4 上限 / 分歧** | Review 或 Verify 連續 3 輪未通過、與 reviewer 設計分歧（`Needs User Decision`），或 One-shot 需求層級回退達上限（第 2 次退回 Stage 1–2） | 停下裁決 | 暫停交接 |
| **G5 合併 PR** | 任何合併動作 | 須另外授權 | **須另外授權（不放寬）** |
| **G6 修改共用流程** | Retro 建議修改共用 SOP、入口規則或 skills | 先提案確認 | 先提案確認（列入 PR 與回顧，不自行修改） |
| **G-L Large 計畫確認** | Large 任務完成 Stage 3 | （本來就逐步確認） | 固定暫停一次，確認 spec 與 tickets 後續跑 |
| **G-O 最佳化前置煞車** | `wf-optimize` Track A 無 `Strong` 可逆候選或須破壞公開契約；Track B 無法量出可重現 Baseline 數據 | 停下確認候選／量測方式 | **暫停交接（禁止猜測性優化）** |

### 暫停交接（Pause & Handoff，One-shot 專用）
One-shot 遇到需要暫停的 Gate 時，**不在中途發問等待**，改為：
1. 若已有程式變更：在功能分支 commit 目前進度（不含 `.workflow/`、不直推主分支、不 force push），推送並建立或更新 **Draft PR**，頂部加 `## ⏸ Paused` 區塊：觸發的 Gate、卡點、可選方案與推薦方案。尚無程式變更（例如停在 Stage 1–3）時不開 PR，改在對話回報同樣內容。
2. 更新 `state.md`：`Run Status: paused (<Gate>)` 與目前階段；Small 任務改在對話回報中寫明。
3. 結束本輪，回報 PR 連結（若有）與卡點摘要。使用者回覆後依第 2 節「恢復執行」續跑。

---

## 5. 文件存放與版控策略

1. **優先沿用專案慣例**：若專案已設定外部 Issue Tracker（GitHub / Linear 等）或規格目錄（`docs/specs/`、`docs/adr/`、`GLOSSARY.md`），優先沿用。
2. **無慣例時的預設目錄**：中大型任務寫入 `.workflow/<task-slug>/`：
   - `state.md`：分級理由、階段進度、缺項與回退計數
   - `spec.md`：規格、Seam 決策與驗收條件
   - `plan.md`（或 `tickets/`）：實作步驟、風險與驗證策略
   - `optimize.md`（最佳化任務時）：Baseline 數據、瓶頸證據與前後對比
   - `assumptions.md`（One-shot 時）：代替使用者做的決策、依據與 `significant` / `trivial` 分級
   - `retro.md`：兩段式回顧與改善行動
3. **版控原則**：
   - `.workflow/` **預設不入 Git 版控**（加入 `.gitignore`），避免過程檔汙染歷史。
   - 關鍵規格決策、Before/After 證據、Merge Danger 與未完成缺項必須寫入 **PR body**。
   - `GLOSSARY.md`、`docs/adr/` 與受影響的使用者/開發/維運文件則屬正式專案資產，於對應階段或 Stage 7 正常 commit。

---

## 6. 九階段完成條件一覽

| 階段 | 核心技能 | 完成條件（Gate） |
|---|---|---|
| **1. Grill-me** | `grill-with-docs` / `grill-me` / `grilling` | 設計樹 frontier 清空；重大歧義已解決（One-shot：已自答並寫入假設紀錄）；重要術語同步 `GLOSSARY.md` |
| **2. Spec** | `to-spec` | 範圍、非目標、Testing Seams 與可驗證 AC 明確；重大決策已確認 |
| **3. Plan** | `to-tickets` / `wayfinder` / `plan.md` | 步驟或垂直切片 task graph 可執行，驗證策略與回滾方案齊備 |
| **4. Implement** | `implement-checklist` + `tdd` / `implement` / `implement-spec` | Git pre-flight 通過、變更完成、開發期基礎檢查（build/lint/tests）全過 |
| **5. Code Review** | `code-review`（雙軸＋平台適配） | Standards 與 Spec 雙軸審查完成、Blocker 全修並重檢（上限 3 輪）；無法獨立 review 時已自審並標記缺項 |
| **6. Final Verify** | `wf-verify` | 最終程式碼逐條對照 Spec AC 驗收並附客觀證據；無法驗證項目記錄原因與影響 |
| **7. Document** | `document-checklist` + `domain-modeling` | 受影響文件已更新並與程式碼一致，或明示無需更新之原因 |
| **8. PR** | `pr`（視覺化摘要＋門檻） | PR 已建立；含 Summary、Before/After Evidence、Merge Danger；若 Review 或 Verify 缺項、或 One-shot 有未確認的 `significant` 假設，則**強制 Draft PR** |
| **9. Retro** | `retro`（兩段式＋環境改善） | 開 PR 時完成簡短回顧，合併後視需要補充（One-shot 納入 `significant` 假設準確率統計：`confirmed` vs. `overturned`）；低風險改善可直接執行，改共用流程/skills 先提案確認 |
