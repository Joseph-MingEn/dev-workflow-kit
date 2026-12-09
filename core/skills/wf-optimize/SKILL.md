---
name: wf-optimize
description: >-
  Optimize existing code safely along two tracks: Track A (architecture &
  refactoring using improve-codebase-architecture, codebase-design, and Fowler
  smells) and Track B (performance, memory, query, or bundle optimization with
  reproducible benchmarks, test safety nets, and before/after evidence). Use
  whenever the user asks to optimize, refactor, speed up, or clean up code.
---

# Code Optimization Workflow (`wf-optimize`)

系統化執行「程式最佳化」，確保每一次重構或效能調校都**有明確目標、有測試保護網、有客觀前後證據、且不破壞既有行為**。完整記錄範本見 [optimize-template.md](./references/optimize-template.md)。

## 如何讀取下游 skill（不要只靠 Skill tool）

本專線會編排 `improve-codebase-architecture`、`codebase-design`、`to-tickets`、`tdd`、`diagnosing-bugs`、`code-review`、`wf-verify`、`pr`、`retro` 等下游 skill。其中標了 `disable-model-invocation: true`，或 `agents/openai.yaml` 設 `allow_implicit_invocation: false` 的技能（含 `improve-codebase-architecture`、`to-tickets`、`retro`），在 Claude Code / Codex 無法只靠 Skill tool 被其他 skill 呼叫。

- 不要只呼叫 Skill tool。
- 改用檔案讀取工具直接讀取同層 `../<skill-name>/SKILL.md`，再依該文件執行。

## 執行模式（Interactive / One-shot）
依 SOP 第 4 節 **Gate Policy**（`G-O`、`G2`、`G3`、`G4`、`G5`）處理：
- **Interactive（預設）**：候選挑選、介面取捨、無法建立 Baseline 或高風險改動皆停下向使用者確認。
- **One-shot**（僅當使用者明確寫出「one-shot」或 `state.md` 記錄 `Run Mode: One-shot` 時啟用，不得自行推斷）：
  - **Track A（架構深化）**：自動選擇評級為 `Strong` 且屬可逆範圍的候選（若使用者已指定模組／方向，優先鎖定該範圍）；介面與 seam 取捨優先採可逆設計並寫入 `.workflow/<task-slug>/assumptions.md`（標為 `significant`；Small 留待 PR body）。若無明確 `Strong` 可逆候選、或唯一改法須破壞公開契約／屬 One-way Door → 依 `G-O` / `G3` **暫停交接**，不要硬改。
  - **Track B（效能／資源優化）**：若無法建立**可重現 Baseline**（缺少量測腳本／環境，或 3 次量測波動過大無法判讀）→ 依 `G-O` **立即暫停交接，禁止猜測性優化**。成功建立 Baseline 與保護網後，自主完成小步實驗、取捨紀錄與 Before/After 對照表，直接推進至 Stage 5–9（仍受 `G3`、`G4`、`G5` 與 `significant` 假設強制 Draft PR 約束）。

## 第一步：鎖定最佳化軌道（不可憑感覺亂改）
先確認目標屬於哪一軌（若兩者兼具，建議先做結構清理或拆成兩個獨立 PR，避免混在一起難以驗證）：

### Track A：架構與結構最佳化（可讀性、可測性、模組深度、減債）
1. **探索與視覺化提案**：優先呼叫 `improve-codebase-architecture`（搭配 `codebase-design` 詞彙：module、interface、depth、seam、adapter、leverage、locality 與 deletion test），優先鎖定近期頻繁修改的熱點模組，產出候選清單與視覺對比。
2. **鎖定保護網**：動手重構前，先以 `tdd` 原則確認現有 seam 測試覆蓋；若目標區域無測試，**先補寫行為鎖定測試（characterization tests）並跑綠**，再開始改結構。
3. **小步重構策略**：
   - 局部重構（單模組深化、消除 `code-review` 中的 Fowler 12 Code Smells）：小步改動、每步跑測試保持綠燈。
   - 寬重構（跨多檔改型別、改介面、改欄位）：依 `to-tickets` 的 **Expand–Contract** 模式拆成「擴充 → 分批遷移 → 移除舊介面」，避免一次炸掉大量呼叫端。

### Track B：效能與資源最佳化（延遲、吞吐量、記憶體、查詢、Bundle 大小）
1. **禁止猜測性優化（No Guessing）**：沒有量測數據前不改程式碼。
2. **建立可重現 Baseline**：
   - 定義單一或少數明確指標（例如 p95 latency、req/s、peak RSS、SQL query count、bundle gzip KB、build time）與量測指令/腳本。
   - 固定環境與資料集，連續量測多次（至少 3 次取中位數）記錄 **Before Baseline**。
3. **定位真正瓶頸**：
   - 用 profiler、flamegraph、`EXPLAIN ANALYZE`、bundle analyzer 或搭配 `diagnosing-bugs` 的「假設 → 插樁驗證」迴圈，找出佔比最大的瓶頸點。
4. **先鎖行為再優化**：
   - 確認功能正確性測試齊備（包含邊界條件與快取失效/併發一致性情境）。
   - 每次只套用一個高槓桿最佳化假設，立即重跑**正確性測試 + 同一套 Benchmark**，記錄 **After** 數據；若無顯著改善或複雜度不成比例，果斷回退該實驗。

## 必須遵守的防線
- **Git Pre-flight**：動手前確認不在主分支且工作區乾淨；若屬日常功能開發中順便發現的大範圍最佳化機會，**不要塞進功能 PR**，改記錄後另開獨立 `wf-optimize` 任務。
- **不以犧牲正確性換速度**：所有既有測試與新增邊界測試必須全過。
- **可讀性門檻**：若某項微優化大幅傷害可讀性卻只換來微不足道的提升，應拒絕或加上清楚註解與 benchmark 依據。
- **風險確認**：涉及資料結構/快取一致性變更、公開介面破壞、或新增依賴時，依 SOP 第 4 節 **Gate Policy** 處理（Interactive 停下確認；One-shot 可逆取捨記 `significant` 假設後續跑，不可逆或破壞公開契約則依 `G-O` / `G3` 暫停交接）。

## 完成條件與收尾（接回標準工作流 Stage 5–9）
1. 把 Baseline、瓶頸證據與 Before/After 寫入 `.workflow/<task-slug>/optimize.md`（或對話，若為 Small）。本專線可跳過 Stage 1–3；**沒有獨立 Spec 時，Stage 6 改以 `optimize.md` 的目標指標與對照表為驗收來源**，不可假裝有 AC。
2. 整理 **Before vs. After 對照表**（Track B 附可重現 benchmark 指令與原始數據；Track A 附模組/依賴簡化前後對比與測試改善）。
3. 依序走完：
   - **Stage 5**：`code-review`（確認無新增 smell、無破壞契約、無過度設計）
   - **Stage 6**：`wf-verify`（確認功能零回歸＋最佳化目標達標；無 Spec 則核對 `optimize.md`）
   - **Stage 7**：`document-checklist`（視需要更新架構/效能文件或 ADR）
   - **Stage 8**：`pr`（把 Before/After 數據或架構對比放進 `## Evidence`）
   - **Stage 9**：`retro`（回顧是否應新增效能 benchmark / linter 防護避免未來退化）
