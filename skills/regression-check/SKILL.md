---
name: regression-check
description: Turn a reproduced bug into a focused regression test during a bug fix. Skip undiagnosed symptoms and fixes that cannot be exercised safely.
---

# Regression check

1. Reproduce the failure using the smallest disposable fixture and record the observable symptom.
2. Express the expected behavior as an assertion on output or state. Avoid coupling it to the proposed implementation.
3. Run the check against the original behavior and verify it fails for the intended reason. Apply the fix and run it again.
4. Exercise one adjacent case that should stay unchanged. Report the before and after evidence, or name the step you could not verify.
