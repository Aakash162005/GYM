# Validation & Error Handling

## Purpose

Standardize API and UI validation, failure reporting, and recovery behavior.

## Scope

Input validation and operational errors for public, member, admin, payment, and messaging workflows. Provider-specific outages and logging details are included where they affect user recovery.

## Functional requirements

- Validate every untrusted path, query, and body value on the server.
- Return actionable field errors without revealing internal stack traces.
- Preserve user-entered non-sensitive values after recoverable failures.
- Distinguish invalid input, unauthorized access, not-found, conflict, rate-limit, and service-unavailable conditions.
- Never silently treat provider failure as success.

## Validation rules

| Field | Rule |
|---|---|
| `planId` | Valid ObjectId and currently selectable published plan |
| `joiningDate` | Exact `YYYY-MM-DD`; not earlier than gym-local today; future dates allowed |
| `paymentPreference` | `online` or `offline` (`offline` means pay at gym) |
| `email` | Trim, normalize lowercase, validate syntax; uniqueness policy |
| `phone` | Normalize to E.164 where possible; confirm uniqueness/business requirements |
| `fullName` | Trimmed, non-empty, length bounded |
| `password` | Enforce documented minimum/maximum and breached-password policy if selected |
| `amountPaise` | Positive integer for payment transaction; derived from server policy, not trusted input |
| Pagination | Positive integer page; limit clamped to 1–100 |

## Error contract

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request is invalid",
    "details": [{"field": "joiningDate", "message": "Must be today or later"}],
    "requestId": "req_..."
  }
}
```

| HTTP | Example code | Meaning |
|---:|---|---|
| 400 | `BAD_REQUEST` | Malformed JSON or invalid request shape |
| 401 | `UNAUTHENTICATED` | Missing/expired credentials |
| 403 | `FORBIDDEN` | Authenticated but not permitted |
| 404 | `NOT_FOUND` | Resource not found or intentionally concealed |
| 409 | `CONFLICT` | Duplicate decision or incompatible lifecycle state |
| 422 | `VALIDATION_ERROR` | Well-formed request violates field/business validation |
| 429 | `RATE_LIMITED` | Request throttled |
| 500 | `INTERNAL_ERROR` | Unexpected failure, no internals exposed |
| 503 | `DEPENDENCY_UNAVAILABLE` | Temporary provider/database dependency issue |

## Workflows and examples

If a joining date becomes invalid because gym-local today advances between form render and submission, the server returns a field error and asks for a new date. If Razorpay is unavailable, the UI shows that order creation failed and offers retry; it must not show payment complete. If an approval has already occurred, repeat request returns the current result or `409`, but never creates a second membership.

## Technical requirements

Centralize Express error middleware; map known domain errors to safe status/code; attach request IDs; sanitize provider exceptions. Log detailed diagnostics server-side with PII redaction. Include timeout, retry, and idempotency policies for integrations.

## Dependencies

This contract is shared by all routes in [API Documentation](API-DOCUMENTATION.md) and frontend forms described in [Frontend Structure](FRONTEND-STRUCTURE.md).

## Implementation considerations

Avoid broad exception catches that return success-shaped data. Do not expose stack traces, database errors, token values, or raw provider payloads. Validate server-side even when a client schema exists. Make retry buttons safe for non-idempotent operations.

## Acceptance criteria

- Errors follow the shared envelope and provide a request ID.
- Invalid/past dates and invalid transitions are rejected consistently.
- Provider failure is visible, logged safely, and does not mutate success states.
- Automated tests cover malformed input, conflicts, auth failures, and retry behavior.
