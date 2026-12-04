# GreenSkill report: {{project}}

- **Date:** {{date}} · **Scope:** `{{path}}` · **Languages:** {{languages}}
- **Scan:** {{files}} files in {{scan_ms}} ms, {{raw}} candidates → {{confirmed}} confirmed, {{false_pos}} false positives
- **Machine:** {{machine}}

## Summary
| Metric | Before | After | Gain |
|---|---|---|---|
| {{metric}} | {{before}} | {{after}} | {{gain}} |

(Only measured values. "not measured" otherwise.)

## Findings
| ID | Where | Resource | Frequency | Status | Fix |
|---|---|---|---|---|---|
| GS-XX-NN | `file:line` | CPU / GPU / RAM / I/O / network | per frame / per request / once | CONFIRMED / FALSE POSITIVE / NOT FIXED | one line |

## Details
### GS-XX-NN: {{title}} (`file:line`)
**Why it wastes:** …
**Fix:**
```diff
- before
+ after
```
**Gain:** {{measured number, or "not measured"}}
**Good practice:** {{Green IT / RGESN reference from the pattern sheet}}

## False positives
| ID | Where | Why it is fine |
|---|---|---|

## Not fixed (and why)
| ID | Where | Reason (risk, cold code, needs a product decision) |
|---|---|---|

## Cost of the audit vs gain
| | Tokens (estimated, 4 characters per token) |
|---|---|
| Instructions read (SKILL.md + pattern sheets) | {{tokens_skill}} |
| Code read (±30 lines per candidate + scan output) | {{tokens_context}} |
| Written (diffs + this report) | {{tokens_written}} |
| **Audit total** | {{tokens_total}} (vs {{tokens_source}} to read every file) |

The audit is paid once; the gain repeats every time the code runs. State how often the fixed code runs (per frame, per request, per export) and the measured gain per run, then when the audit pays back.

## How this audit stayed frugal
The scanner (Python standard library, no dependencies) read {{files}} files in {{scan_ms}} ms. Claude read only the ±30 lines around each candidate, about {{lines_read}} lines instead of the {{total_lines}} lines of the project.
