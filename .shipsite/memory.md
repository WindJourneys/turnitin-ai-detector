# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-12 · 本站采用“荧光笔审稿台”：深青首屏、白色工具框、荧光黄只标记真实句子，结果先给句子理由而非制造确定 verdict。 — why: 学生的核心任务是提交前找出并修改模板化句子；该方向把本地预检的差异点落在句级解释，同时保持单一主路径。 (from run_fff9ab3c-b37)

## Open issues
_(none yet)_

## Lessons
- 2026-12-15 · Preview D1 rate_limits rows persist across verify_live runs for 24h when keyed by runner IP; QA real-use steps + Chromium/WebKit verify scripts share that IP. — why: A 5-per-24h contact rate limit caused WebKit verify_live to fail with 429 after earlier passes; keep form rate limits at >=20/hour on preview and clear or account for shipsite_rate_limits when debugging. (from run_173c9649-7e7)
