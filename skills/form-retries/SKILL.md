---
name: form-retries
description: Check form submissions for duplicate actions and broken retries when implementing a save or checkout flow. Use local fixtures with no real transactions.
---

# Form retries

1. Use a disposable fixture and a stubbed request. Trigger a double click and an Enter key submit while the first request is pending.
2. Verify a single logical action completes. Confirm the UI displays progress and prevents accidental repeats.
3. Simulate a failure. Confirm the input survives and a deliberate retry can succeed.
4. Report the requests observed and any untested path. Skip live payments, real customer records and irreversible operations.
