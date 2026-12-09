# Optimization Report: <Task Title>

- **Track**: Track A (Architecture / Refactoring) | Track B (Performance / Resource)
- **Run Mode**: Interactive | One-shot（One-shot 假設紀錄見 `.workflow/<task-slug>/assumptions.md`）
- **Target Scope**: <目標模組、熱點路徑或資源瓶頸>
- **Non-goals**: <本次不調整的範圍>

## 1. Safety Net（行為保護網）
- **既有測試指令**：`<command>`
- **補齊的鎖定測試（若有）**：<說明新增了哪些行為/邊界測試>

## 2. Baseline & Bottleneck Evidence（動手前證據）
- **量測環境與指令**：`<reproducible benchmark or analysis command>`
- **瓶頸定位結果**：<Profiling / EXPLAIN / 淺模組與 Smell 診斷摘要>

## 3. Changes Applied
1. <小步變更 1 — 假設與做法>
2. <小步變更 2 — 假設與做法>

## 4. Before vs. After Comparison

| Metric / Dimension | Before | After | Delta | Verification Command |
|---|---|---|---|---|
| <e.g. p95 latency / bundle size / shallow modules> | | | | `<command>` |
| Correctness tests | PASS | PASS | 0 regressions | `<test command>` |

## 5. Trade-offs & Follow-ups
- **取捨與風險**：<例如記憶體換時間、快取失效邊界、或確認無副作用>
- **建議防退化機制（交給 Retro）**：<是否建議加入 CI benchmark / lint guardrail>
