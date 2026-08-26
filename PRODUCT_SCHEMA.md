# DOCFLOW AI V2 — Approved Document Extraction Schema

This document is the approved extraction and validation specification for DOCFLOW AI V2.

It defines what AI must extract, what the application must validate, and how values are represented. It does not define database tables, API routes, or UI.

This product extracts and organizes information from uploaded business documents. It does not invent missing data, correct document arithmetic, or make accounting, tax, or legal decisions.

---

## 1. Supported document types

V2 supports exactly these types:

| `document_type` | Meaning |
| --- | --- |
| `quotation` | Offer / quote to supply goods or services |
| `invoice` | Request for payment |
| `receipt` | Proof of payment |
| `other` | Readable business document that is not one of the types above |

Do not introduce additional document types without explicit approval.

AI classifies `document_type` from the uploaded document only. If the type cannot be determined with sufficient confidence, classify as `other` and mark `document_type` `UNCERTAIN` rather than guessing a commercial type.

---

## 2. Field envelope

Every extracted field uses the same envelope:

```json
{
  "value": null,
  "status": "NOT_PRESENT",
  "confidence": 0
}
```

| Property | Type | Rules |
| --- | --- | --- |
| `value` | type-specific, or `null` | The extracted (possibly normalized) value. `null` when there is no usable value. |
| `status` | string | Must be one of the allowed statuses below. |
| `confidence` | number | Inclusive range `0` to `1`. AI estimate of extraction confidence. |

Do not create new field statuses without explicit approval.

### 2.1 Allowed field statuses

| Status | Who sets it | Meaning |
| --- | --- | --- |
| `FOUND` | AI | The field is present in the document and was read. |
| `NOT_PRESENT` | AI | The field is not present in the document. |
| `UNREADABLE` | AI | The field appears to exist but cannot be read (poor scan, occlusion, handwriting, crop). |
| `UNCERTAIN` | AI | The field can be read, but confidence is low or the value is ambiguous. |
| `INVALID` | Application | The extracted value failed deterministic validation. |

AI must not set `INVALID`. The application may set `INVALID` only on the **validated field view**, never by overwriting the original AI extraction record.

### 2.2 Value representation by status

| Status | `value` | Notes |
| --- | --- | --- |
| `FOUND` | Non-null extracted value | May be normalized (see §10). |
| `UNCERTAIN` | Best-read non-null value | Still stored so a reviewer can confirm or correct it. |
| `NOT_PRESENT` | `null` | Do not invent a value. Do not copy a value from another field or from outside knowledge. |
| `UNREADABLE` | `null` | Do not guess. The existence of the field is recorded by status only. |
| `INVALID` | The original extracted value, unchanged | Application marks the field invalid; it does not replace the value. |

If `status` is `NOT_PRESENT` or `UNREADABLE`, `confidence` should be `0`.

### 2.3 Missing fields

A missing field is represented as:

```json
{
  "value": null,
  "status": "NOT_PRESENT",
  "confidence": 0
}
```

Absence is a first-class result. Omitting the field from the payload is not allowed for fields defined in this schema.

### 2.4 Unreadable fields

An unreadable field is represented as:

```json
{
  "value": null,
  "status": "UNREADABLE",
  "confidence": 0
}
```

Use `UNREADABLE` only when there is evidence the field exists on the document (label, box, or typical placement) but the content cannot be read. If there is no evidence the field exists, use `NOT_PRESENT`.

---

## 3. Canonical extracted document

The AI extraction payload is a single JSON object. All fields listed for the classified type must be present.

```json
{
  "document_type": { "value": "invoice", "status": "FOUND", "confidence": 0.96 },
  "document_number": { "value": "INV-1042", "status": "FOUND", "confidence": 0.91 },
  "document_date": { "value": "2026-03-15", "status": "FOUND", "confidence": 0.88 },
  "seller_name": { "value": "Example Co., Ltd.", "status": "FOUND", "confidence": 0.94 },
  "seller_tax_id": { "value": "0105551234567", "status": "FOUND", "confidence": 0.9 },
  "buyer_name": { "value": "Buyer Ltd.", "status": "FOUND", "confidence": 0.87 },
  "buyer_tax_id": { "value": "0105557654321", "status": "FOUND", "confidence": 0.86 },
  "items": { "value": [], "status": "FOUND", "confidence": 0.8 },
  "subtotal": { "value": "1000.00", "status": "FOUND", "confidence": 0.93 },
  "discount": { "value": "0.00", "status": "FOUND", "confidence": 0.8 },
  "vat": { "value": "70.00", "status": "FOUND", "confidence": 0.92 },
  "total": { "value": "1070.00", "status": "FOUND", "confidence": 0.95 },
  "due_date": { "value": "2026-04-14", "status": "FOUND", "confidence": 0.84 }
}
```

`items.value` is an array of line-item objects (see §6). When items are not present, `items` uses `status: "NOT_PRESENT"` and `value: null` (not an empty array). An empty array is allowed only when the document shows an item table with zero rows.

---

## 4. Fields by document type

### 4.1 Common fields (every document)

Every document type, including `other`, must include these fields:

| Field | Value type | Description |
| --- | --- | --- |
| `document_type` | enum string | One of `quotation`, `invoice`, `receipt`, `other`. |
| `document_number` | string | Document identifier printed on the document. |
| `document_date` | date string `YYYY-MM-DD` | Issue / document date. |
| `seller_name` | string | Issuer / seller / vendor name. |
| `seller_tax_id` | string | Seller tax identifier as printed, digits only after normalization. |
| `buyer_name` | string | Customer / buyer / recipient name. |
| `buyer_tax_id` | string | Buyer tax identifier as printed, digits only after normalization. |
| `items` | array or `null` | Line items (see §6). |
| `subtotal` | decimal string | Amount before discount and VAT, as printed. |
| `discount` | decimal string | Discount amount as printed. `0` if the document shows zero discount. `null` + `NOT_PRESENT` if no discount is shown. |
| `vat` | decimal string | VAT / tax amount as printed. Not a tax rate. |
| `total` | decimal string | Grand total as printed. |

Monetary values are stored as decimal strings (for example `"1070.00"`) to avoid floating-point drift. The application parses them for math. AI must not convert currency or recompute a replacement total.

### 4.2 Quotation-specific

Required in the payload when `document_type.value` is `quotation`:

| Field | Value type | Description |
| --- | --- | --- |
| `valid_until` | date string `YYYY-MM-DD` | Quotation expiry / validity date. |

Do not include `due_date` or `payment_method` on quotations.

### 4.3 Invoice-specific

Required in the payload when `document_type.value` is `invoice`:

| Field | Value type | Description |
| --- | --- | --- |
| `due_date` | date string `YYYY-MM-DD` | Payment due date. |

Do not include `valid_until` or `payment_method` on invoices.

### 4.4 Receipt-specific

Required in the payload when `document_type.value` is `receipt`:

| Field | Value type | Description |
| --- | --- | --- |
| `payment_method` | string | Payment method as printed (for example `cash`, `transfer`, `credit_card`, or the raw printed phrase if it does not match a known method). |

Do not include `valid_until` or `due_date` on receipts.

### 4.5 Other

`other` includes only the common fields in §4.1.

Do not attach quotation, invoice, or receipt specific fields to `other`.

---

## 5. Line items

`items` is a field envelope. When `status` is `FOUND` or `UNCERTAIN`, `value` is an array of line objects.

Each line object contains field envelopes (not bare scalars):

| Field | Value type | Description |
| --- | --- | --- |
| `description` | string | Item or service description as printed. |
| `quantity` | decimal string | Quantity as printed. |
| `unit_price` | decimal string | Unit price as printed. |
| `line_total` | decimal string | Line amount as printed. |

Example:

```json
{
  "value": [
    {
      "description": { "value": "Consulting 8h", "status": "FOUND", "confidence": 0.9 },
      "quantity": { "value": "8", "status": "FOUND", "confidence": 0.92 },
      "unit_price": { "value": "125.00", "status": "FOUND", "confidence": 0.9 },
      "line_total": { "value": "1000.00", "status": "FOUND", "confidence": 0.93 }
    }
  ],
  "status": "FOUND",
  "confidence": 0.88
}
```

Rules:

- Extract only rows that appear on the document.
- Do not add implied items (shipping, VAT) unless they appear as line rows.
- Do not recompute `line_total` to “fix” quantity × unit price. Extract the printed line amount.
- If a row exists but a cell cannot be read, that cell is `UNREADABLE` with `value: null`. Other cells on the same row may still be `FOUND`.
- Line items are not inventory records. SKU, stock, and warehouse data are out of scope.

---

## 6. AI extraction responsibilities

AI is responsible for:

1. **Classification** — set `document_type` from the document.
2. **Extraction** — read the fields defined for that type.
3. **Normalization** — convert dates to `YYYY-MM-DD`, money to decimal strings, tax IDs to digit-only strings, without changing the numeric/date meaning.
4. **Confidence** — set `confidence` per field (and for `items` as a whole).
5. **Gap detection** — set `NOT_PRESENT`, `UNREADABLE`, or `UNCERTAIN` instead of guessing.

AI is not responsible for:

- Final validation decisions
- Automatically correcting document values or arithmetic
- Accounting, tax, or legal decisions
- Filling missing fields from prior documents, user profile, or world knowledge
- Duplicate detection (application responsibility)

AI proposes data. The application validates data. The user reviews exceptions.

Low-confidence threshold: if the model’s confidence for a readable field is below `0.70`, AI must set `status` to `UNCERTAIN` and still provide the best-read `value`.

---

## 7. Application validation responsibilities

The application is responsible for:

1. Rejecting payloads that do not match this schema (unknown types, missing envelopes, illegal statuses).
2. Deterministic field validation (required fields, dates, numbers, tax ID format).
3. Mathematical validation of totals and line items.
4. Duplicate detection against stored documents.
5. Computing **calculated** totals and storing them separately from extracted totals.
6. Setting document-level `PASS` or `REVIEW`.
7. Setting `INVALID` on the validated field view when a rule fails.
8. Never writing AI output as trusted application data until validation has run.

The application must not silently replace an extracted value with a calculated value.

---

## 8. Preservation of original values

Three layers must remain distinct:

| Layer | Source | Mutability |
| --- | --- | --- |
| Original file | Uploaded bytes | Immutable. Never modified. |
| Original extraction | AI JSON as returned (after schema parse) | Immutable. Stored as the source of extracted values. Normalization done by AI is part of this record; see `raw_value` below. |
| Calculated / validated | Application | Separate records. May include calculated totals, field `INVALID` statuses, error codes, and `PASS` / `REVIEW`. |
| User corrections | Reviewer | Stored separately from original extraction when applicable. |

### 8.1 Raw vs normalized extracted value

To preserve what was printed, each field envelope in the **original extraction** may include an optional `raw_value` string: the text as read before normalization.

```json
{
  "value": "2026-03-15",
  "raw_value": "15/03/2026",
  "status": "FOUND",
  "confidence": 0.88
}
```

Rules:

- `value` is the normalized form used for validation and display defaults.
- `raw_value` is the printed form. If normalization was a no-op, `raw_value` may equal `value` or be omitted.
- Calculated totals must never be written into `value` or `raw_value` of extracted amount fields.

### 8.2 Calculated totals (application-owned)

The application stores calculated amounts separately, for example:

| Calculated field | Definition |
| --- | --- |
| `calculated_items_sum` | Sum of line `line_total` values that are numeric and not `null` |
| `calculated_document_total` | `subtotal - discount + vat` using extracted numeric values when present |

These are validation artifacts, not document extractions. If an input to the formula is missing or unreadable, the corresponding calculated field is omitted or set to `null`, and the document is `REVIEW`.

---

## 9. Validation rules

Validation is deterministic. Apply rules in order. A single document may accumulate multiple error codes.

Numeric comparison uses a tolerance of `0.01` in document currency units (two decimal places).

### 9.1 Schema and type

- Payload must contain every field required for the classified type.
- Every field must have `value`, `status`, and `confidence`.
- `status` must be one of `FOUND`, `NOT_PRESENT`, `UNREADABLE`, `UNCERTAIN`, `INVALID` (AI payloads must not use `INVALID`).
- `document_type.value` must be one of the four approved types when status is `FOUND` or `UNCERTAIN`.

### 9.2 Required fields for PASS

A field **blocks PASS** when it is required for that type and its status is not `FOUND`, or its value fails format/math rules.

| Field | `quotation` | `invoice` | `receipt` | `other` |
| --- | --- | --- | --- | --- |
| `document_type` | required | required | required | required |
| `document_number` | required | required | expected | expected |
| `document_date` | required | required | required | expected |
| `seller_name` | required | required | required | expected |
| `seller_tax_id` | expected | expected | expected | optional |
| `buyer_name` | expected | expected | expected | optional |
| `buyer_tax_id` | expected | expected | optional | optional |
| `items` | expected | expected | expected | optional |
| `subtotal` | required | required | expected | optional |
| `discount` | expected | expected | expected | optional |
| `vat` | expected | expected | expected | optional |
| `total` | required | required | required | expected |
| `valid_until` | expected | — | — | — |
| `due_date` | — | expected | — | — |
| `payment_method` | — | — | expected | — |

Meaning:

- **required** — must be `FOUND` with a valid value for `PASS`. Otherwise `REVIEW`.
- **expected** — if `NOT_PRESENT`, `UNREADABLE`, or `UNCERTAIN`, document is `REVIEW`. Absence does not fail schema parse.
- **optional** — does not by itself force `REVIEW`.

`UNCERTAIN` on a required or expected field always yields `REVIEW`.

`INVALID` on any field always yields `REVIEW`.

### 9.3 Date validation

Applies to `document_date`, `valid_until`, `due_date` when `value` is non-null:

- Must match `YYYY-MM-DD`.
- Must be a real calendar date.
- `valid_until` should be on or after `document_date` when both are valid; otherwise `INVALID` + `DATE_ORDER_INVALID`.
- `due_date` should be on or after `document_date` when both are valid; otherwise `INVALID` + `DATE_ORDER_INVALID`.

### 9.4 Number validation

Applies to `subtotal`, `discount`, `vat`, `total`, `quantity`, `unit_price`, `line_total` when `value` is non-null:

- Must parse as a finite decimal.
- `quantity` must be greater than `0`.
- Amount fields (`subtotal`, `vat`, `total`, `unit_price`, `line_total`) must be greater than or equal to `0`.
- `discount` must be greater than or equal to `0` and must not exceed `subtotal` when both are valid numbers.

### 9.5 Tax ID format validation

Applies to `seller_tax_id` and `buyer_tax_id` when `value` is non-null:

- After normalization, `value` must be digits only and length 10–18.
- If the printed ID is present but fails this rule, mark `INVALID` with `TAX_ID_FORMAT_INVALID`. Do not rewrite it to a guessed ID.

V2 does not checksum-validate tax IDs and does not apply country-specific tax-ID algorithms unless a later rule is approved.

### 9.6 Line item math

When `items.status` is `FOUND` or `UNCERTAIN` and a row has numeric `quantity`, `unit_price`, and `line_total`:

- If `quantity × unit_price` differs from `line_total` by more than `0.01`, add `LINE_TOTAL_MISMATCH`. Do not change extracted values.

When at least one `line_total` is numeric and `subtotal` is numeric:

- If `sum(line_total)` differs from `subtotal` by more than `0.01`, add `ITEMS_SUM_MISMATCH`.

### 9.7 Document total math

When `subtotal`, `discount`, `vat`, and `total` are all numeric (status `FOUND`, `UNCERTAIN`, or `INVALID` with a numeric value):

```
subtotal - discount + vat  compared to  total
```

If the absolute difference is greater than `0.01`, add `TOTAL_MISMATCH` and set document state to `REVIEW`.

Do not overwrite `total`, `subtotal`, `discount`, or `vat` with the calculated result.

If any of the four fields is `NOT_PRESENT` or `UNREADABLE`, skip the equation and add `TOTAL_INCOMPLETE` (document `REVIEW`). Do not treat a skipped equation as a pass.

Discount handling:

- If `discount` is `NOT_PRESENT`, treat discount as `0` **only for the comparison formula** if `subtotal`, `vat`, and `total` are numeric, and record that discount was assumed zero in the validation result (`discount_assumed_zero: true`). This assumption is not written into the extracted `discount` field.
- If `vat` is `NOT_PRESENT`, do not assume VAT is zero; use `TOTAL_INCOMPLETE`.

### 9.8 Duplicate detection

The application should flag likely duplicates for `REVIEW` when another stored document shares a high-confidence match on:

- same `document_type`, and
- same `document_number`, and
- same `seller_tax_id` or `seller_name`

Exact duplicate policy (merge vs keep both) is a product decision outside this schema. Detection must not alter extracted values.

---

## 10. Normalization rules (AI)

| Field | Normalization |
| --- | --- |
| Dates | Convert to `YYYY-MM-DD`. Keep `raw_value`. |
| Money and quantities | Strip currency symbols and thousands separators; use `.` as decimal separator; keep two decimal places for amounts when the document shows cents. |
| Tax IDs | Strip spaces and dashes; digits only in `value`. |
| Names | Trim whitespace; do not translate or expand legal entity abbreviations. |
| `payment_method` | Trim whitespace. Lowercase snake_case only when the printed method clearly matches `cash`, `transfer`, `credit_card`, `debit_card`, `cheque`, `e_wallet`. Otherwise keep the printed phrase in `value`. |
| `document_type` | Exact enum; never a free-text label. |

If normalization would require guessing (ambiguous two-digit year, unknown decimal/comma convention), set `UNCERTAIN` and still provide best-effort `value` plus `raw_value`.

---

## 11. Document validation states

After validation, every processed document has exactly one state:

| State | Meaning |
| --- | --- |
| `PASS` | Schema-valid; all required fields `FOUND` and valid; no expected-field gaps; no math, date-order, tax-ID, or duplicate errors. |
| `REVIEW` | Extraction exists, but a reviewer must inspect one or more issues. |

There is no automatic `CORRECTED` state in this schema. User edits are stored separately; re-validation may then yield `PASS` or `REVIEW`.

Processing failures (file unreadable as a whole, AI timeout, schema parse failure) are **errors**, not `REVIEW`. They must be explicit and retryable. They are outside `PASS` / `REVIEW`.

### 11.1 PASS

All of the following:

- No validation error codes.
- Required fields for the type are `FOUND` with valid values.
- Expected fields are `FOUND` with valid values.
- Total equation holds (or discount-assumed-zero comparison holds without other issues).
- Line item checks pass or items are not required to be present for that type under §9.2 without errors.
- Not flagged as duplicate.

### 11.2 REVIEW

Any of the following:

- Required or expected field is `NOT_PRESENT`, `UNREADABLE`, `UNCERTAIN`, or `INVALID`.
- One or more validation error codes are present.
- Total or line-item math fails or is incomplete.
- Duplicate candidate detected.

`REVIEW` is the exception queue. The application must not hide errors or auto-fix values to force `PASS`.

---

## 12. Validation error codes

Use these codes only. Do not add codes without approval.

| Code | Layer | When |
| --- | --- | --- |
| `SCHEMA_INVALID` | Document | Payload does not match this specification. |
| `DOCUMENT_TYPE_INVALID` | `document_type` | Type missing, not in the approved enum, or illegal status. |
| `REQUIRED_FIELD_MISSING` | Field | Required field is `NOT_PRESENT`. |
| `FIELD_UNREADABLE` | Field | Required or expected field is `UNREADABLE`. |
| `FIELD_UNCERTAIN` | Field | Required or expected field is `UNCERTAIN`. |
| `INVALID_DATE` | Field | Date value is not a valid `YYYY-MM-DD` date. |
| `DATE_ORDER_INVALID` | Field | `valid_until` or `due_date` is before `document_date`. |
| `INVALID_NUMBER` | Field | Amount or quantity is not a finite decimal, or violates sign/range rules. |
| `TAX_ID_FORMAT_INVALID` | Field | Tax ID present but not digits-only with length 10–18. |
| `LINE_TOTAL_MISMATCH` | Line | `quantity × unit_price` ≠ `line_total` beyond tolerance. |
| `ITEMS_SUM_MISMATCH` | Document | Sum of line totals ≠ `subtotal` beyond tolerance. |
| `TOTAL_MISMATCH` | Document | `subtotal - discount + vat` ≠ `total` beyond tolerance. |
| `TOTAL_INCOMPLETE` | Document | Total equation cannot be evaluated because a needed amount is missing or unreadable. |
| `DISCOUNT_EXCEEDS_SUBTOTAL` | Field | Discount greater than subtotal. |
| `DUPLICATE_DOCUMENT` | Document | Likely duplicate of an existing stored document. |

Each error object should include:

```json
{
  "code": "TOTAL_MISMATCH",
  "field": "total",
  "message": "subtotal - discount + vat does not equal total"
}
```

`field` may be `null` for document-level issues (`SCHEMA_INVALID`, `DUPLICATE_DOCUMENT`).

---

## 13. Validation result shape (non-database)

This is a logical result, not a table design.

```json
{
  "document_state": "REVIEW",
  "errors": [
    {
      "code": "TOTAL_MISMATCH",
      "field": "total",
      "message": "subtotal - discount + vat does not equal total"
    }
  ],
  "calculated": {
    "calculated_items_sum": "1000.00",
    "calculated_document_total": "1050.00",
    "discount_assumed_zero": false
  },
  "fields": {
    "total": {
      "value": "1070.00",
      "status": "INVALID",
      "confidence": 0.95
    }
  }
}
```

`fields` in the validation result is the **validated view**. Original extraction remains unchanged, including original `status: "FOUND"` on `total`.

---

## 14. Out of scope for this specification

- Database tables, migrations, indexes, or RLS policies
- API routes and storage paths
- UI layout
- Accounting posting, tax filing, inventory, CRM
- Additional document types or field statuses
- Currency conversion
- Guaranteeing that extracted data is legally or fiscally correct

---

## 15. Invoice-specific fields (complete)

This section completes invoice extraction. It does not add fields beyond `due_date`. Common fields in §4.1 still apply.

### 15.1 `due_date`

| Property | Rule |
| --- | --- |
| Payload | Mandatory envelope on every invoice. |
| Value type | `YYYY-MM-DD` or `null`. |
| Source | A calendar due date printed on the invoice. |

Extract `due_date` only from an explicit date, including labels such as due date, payment due, pay by, or equivalent printed wording.

Do not compute `due_date` from payment terms. If the invoice says “net 30” and does not print a due calendar date, set:

```json
{
  "value": null,
  "status": "NOT_PRESENT",
  "confidence": 0
}
```

If a due-date label exists but the date cannot be read, use `UNREADABLE` and `value: null`.

If two different due dates are printed, use `UNCERTAIN` and set `value` to the best-read date, with `raw_value` capturing the printed text.

### 15.2 Invoice payload completeness

An invoice extraction must include:

- every common field in §4.1
- `due_date`

It must not include `valid_until` or `payment_method`.

Invoice example (abridged items):

```json
{
  "document_type": { "value": "invoice", "status": "FOUND", "confidence": 0.97 },
  "document_number": { "value": "INV-1042", "status": "FOUND", "confidence": 0.91 },
  "document_date": { "value": "2026-03-15", "status": "FOUND", "confidence": 0.88 },
  "due_date": { "value": "2026-04-14", "status": "FOUND", "confidence": 0.84 },
  "seller_name": { "value": "Example Co., Ltd.", "status": "FOUND", "confidence": 0.94 },
  "seller_tax_id": { "value": "0105551234567", "status": "FOUND", "confidence": 0.90 },
  "buyer_name": { "value": "Buyer Ltd.", "status": "FOUND", "confidence": 0.87 },
  "buyer_tax_id": { "value": "0105557654321", "status": "FOUND", "confidence": 0.86 },
  "items": { "value": [], "status": "FOUND", "confidence": 0.80 },
  "subtotal": { "value": "1000.00", "status": "FOUND", "confidence": 0.93 },
  "discount": { "value": "0.00", "status": "FOUND", "confidence": 0.80 },
  "vat": { "value": "70.00", "status": "FOUND", "confidence": 0.92 },
  "total": { "value": "1070.00", "status": "FOUND", "confidence": 0.95 }
}
```

`due_date` is **expected** for `PASS` (see §9.2). A valid invoice may still be stored in `REVIEW` when `due_date` is `NOT_PRESENT`.

---

## 16. Receipt-specific fields (complete)

This section completes receipt extraction. It does not add fields beyond `payment_method`. Common fields in §4.1 still apply.

### 16.1 `payment_method`

| Property | Rule |
| --- | --- |
| Payload | Mandatory envelope on every receipt. |
| Value type | string or `null`. |
| Source | Payment method printed on the receipt. |

Known normalized values (only when the print clearly matches):

- `cash`
- `transfer`
- `credit_card`
- `debit_card`
- `cheque`
- `e_wallet`

If the printed method does not clearly match a known value, keep the trimmed printed phrase in `value`. Do not map it through outside knowledge.

If several methods are printed for one receipt, set `UNCERTAIN`. Put the full printed phrase in `raw_value`. Do not split the receipt into multiple documents.

If the document is a receipt but no method is printed, use `NOT_PRESENT`.

### 16.2 Receipt payload completeness

A receipt extraction must include:

- every common field in §4.1
- `payment_method`

It must not include `valid_until` or `due_date`.

Receipt example:

```json
{
  "document_type": { "value": "receipt", "status": "FOUND", "confidence": 0.95 },
  "document_number": { "value": "RC-8891", "status": "FOUND", "confidence": 0.86 },
  "document_date": { "value": "2026-03-15", "status": "FOUND", "confidence": 0.90 },
  "seller_name": { "value": "Example Co., Ltd.", "status": "FOUND", "confidence": 0.93 },
  "seller_tax_id": { "value": "0105551234567", "status": "FOUND", "confidence": 0.88 },
  "buyer_name": { "value": "Buyer Ltd.", "status": "FOUND", "confidence": 0.70 },
  "buyer_tax_id": { "value": null, "status": "NOT_PRESENT", "confidence": 0 },
  "items": { "value": null, "status": "NOT_PRESENT", "confidence": 0 },
  "subtotal": { "value": "1000.00", "status": "FOUND", "confidence": 0.80 },
  "discount": { "value": null, "status": "NOT_PRESENT", "confidence": 0 },
  "vat": { "value": "70.00", "status": "FOUND", "confidence": 0.80 },
  "total": { "value": "1070.00", "status": "FOUND", "confidence": 0.94 },
  "payment_method": { "value": "transfer", "status": "FOUND", "confidence": 0.91 }
}
```

`document_number` and `items` are **expected**, not required, on receipts. `total` and `document_date` remain required for `PASS`.

---

## 17. Other document handling (complete)

Use `other` when the upload is a readable business document that is not a quotation, invoice, or receipt.

Examples that belong in `other` (not an exhaustive product catalog): delivery notes, purchase orders, contracts, letters, statements whose primary type is not one of the three commercial types.

### 17.1 Classification

- If the document clearly is a quotation, invoice, or receipt, do not classify it as `other`.
- If the type is ambiguous, classify as `other` and set `document_type.status` to `UNCERTAIN` with `value: "other"`.
- Do not guess a commercial type to make totals or due dates “fit.”

### 17.2 Payload

`other` includes only common fields (§4.1).

Do not attach `valid_until`, `due_date`, or `payment_method`.

Still extract every common field from the page. If a field is not on the document, mark `NOT_PRESENT`. Do not copy identity or amounts from a related invoice that is not this file.

### 17.3 Validation behavior for `other`

Per §9.2, only `document_type` is required for `PASS` on `other`. `document_date`, `seller_name`, and `total` are expected. Missing expected fields yield `REVIEW`, not a schema error.

If amounts are present, the same calculation and format rules apply. Do not skip total checks because the type is `other`.

---

## 18. Complete line-item schema

This section completes §5. No additional line-item keys are approved.

### 18.1 Row object

Every row in `items.value` must contain exactly these envelopes:

| Key | Value type when present | Required on the row object |
| --- | --- | --- |
| `description` | string | yes |
| `quantity` | decimal string | yes |
| `unit_price` | decimal string | yes |
| `line_total` | decimal string | yes |

Do not add SKU, unit of measure, tax rate, account code, or line number fields.

Array order is the visual order on the document, top to bottom. That order is the line identity. Do not invent a `line_number`.

### 18.2 Envelope on every cell

Each of the four keys is a full field envelope (`value`, `status`, `confidence`, optional `raw_value`).

Partial row example:

```json
{
  "description": { "value": "Widget A", "status": "FOUND", "confidence": 0.92 },
  "quantity": { "value": "2", "status": "FOUND", "confidence": 0.90 },
  "unit_price": { "value": null, "status": "UNREADABLE", "confidence": 0 },
  "line_total": { "value": "500.00", "status": "FOUND", "confidence": 0.85 }
}
```

A row with no readable cells must still be kept if it is a real item row; cells are `UNREADABLE` or `NOT_PRESENT` as appropriate. Do not drop the row to make math pass.

### 18.3 Parent `items` envelope

| `items.status` | `items.value` |
| --- | --- |
| `FOUND` | Non-null array of row objects (may be empty only if a table with zero rows is shown). |
| `UNCERTAIN` | Non-null array of best-read rows. |
| `NOT_PRESENT` | `null` |
| `UNREADABLE` | `null` (item table appears to exist but cannot be read). |
| `INVALID` | Application validated view only; original extraction unchanged. |

`items.confidence` is the AI’s confidence in the item table as a whole, not the average of cells.

### 18.4 What is not a line item

Do not extract as item rows:

- table headers
- subtotal, discount, VAT, or grand-total summary rows
- notes, terms, and bank details
- blank separator rows

Shipping or service charges are line items only when they appear as item rows, not when they appear only in the totals block.

### 18.5 Line-item math (application)

For each row where `quantity`, `unit_price`, and `line_total` are all numeric:

```
quantity × unit_price  compared to  line_total
```

Tolerance: `0.01`. Failure adds `LINE_TOTAL_MISMATCH` and marks `line_total` `INVALID` on the validated view only.

If any of the three is `null`, skip that row’s product check. Do not fill the missing cell with a calculated value.

When `subtotal` is numeric and one or more `line_total` values are numeric:

```
sum(numeric line_total)  compared to  subtotal
```

Unreadable or missing line totals are excluded from the sum. If any item `line_total` is `UNREADABLE` or `NOT_PRESENT` while other lines have amounts, still compare the partial sum; a mismatch adds `ITEMS_SUM_MISMATCH`. A partial sum that happens to match `subtotal` is not treated as proof that unread lines are zero; keep `FIELD_UNREADABLE` / `REQUIRED_FIELD_MISSING` as applicable on those cells. Document state is `REVIEW`.

---

## 19. Validation rules (complete)

The application runs validation after schema parse and before treating data as trusted. Rules are deterministic and additive: every failure is recorded. The first failure does not stop later checks.

### 19.1 Evaluation order

1. Schema shape and approved `document_type` enum.
2. Presence rules (required / expected / optional) for the classified type.
3. Per-field format (date, number, tax ID, payment method string non-empty when `FOUND`).
4. Cross-field date order (`valid_until`, `due_date` vs `document_date`).
5. Line-item product check.
6. Items sum vs `subtotal`.
7. Document total formula (see §20).
8. Duplicate detection.

### 19.2 Who may set `INVALID`

Only the application, and only on the validated field view.

Triggers:

- format or range failure on a non-null `value`
- date order failure
- `LINE_TOTAL_MISMATCH` on that line’s `line_total`
- `TOTAL_MISMATCH` on `total` (extracted amounts stay as extracted; `total` is marked `INVALID` in the validated view)
- `DISCOUNT_EXCEEDS_SUBTOTAL` on `discount`
- `TAX_ID_FORMAT_INVALID` on the tax ID field

Do not set `INVALID` on the original AI extraction.

### 19.3 Presence mapping to error codes

No new error codes are introduced. Expected-field gaps reuse `REQUIRED_FIELD_MISSING` with a message that the field is expected for this type.

| Field status | Required field | Expected field | Optional field |
| --- | --- | --- | --- |
| `FOUND` with valid value | no presence error | no presence error | no presence error |
| `FOUND` with invalid value | format/math code; validated status `INVALID` | same | same |
| `NOT_PRESENT` | `REQUIRED_FIELD_MISSING` | `REQUIRED_FIELD_MISSING` | no error |
| `UNREADABLE` | `FIELD_UNREADABLE` | `FIELD_UNREADABLE` | no presence error; still `REVIEW` only if other rules fail |
| `UNCERTAIN` | `FIELD_UNCERTAIN` | `FIELD_UNCERTAIN` | no presence error; still `REVIEW` |

Optional `UNREADABLE` or `UNCERTAIN` does not by itself block `PASS` unless another rule fails. Optional `NOT_PRESENT` never blocks `PASS`.

### 19.4 `FOUND` with empty value

If `status` is `FOUND` or `UNCERTAIN` and `value` is `null`, empty, or whitespace-only:

- dates → `INVALID_DATE` and validated status `INVALID`
- numbers → `INVALID_NUMBER` and validated status `INVALID`
- tax IDs → `TAX_ID_FORMAT_INVALID` and validated status `INVALID`
- other strings → `REQUIRED_FIELD_MISSING` when the field is required or expected; validated status `INVALID`

Do not convert these to `NOT_PRESENT` on the original extraction.

### 19.5 Wrong type-specific fields

If a payload includes a type-specific field that is not allowed for the classified type (for example `valid_until` on an invoice), validation fails with `SCHEMA_INVALID`. Do not ignore extra keys.

---

## 20. Calculation rules

Calculations are performed only by the application. Results are stored only in the validation/calculated layer (§8.2, §24). Extracted `subtotal`, `discount`, `vat`, `total`, and `line_total` values are never replaced by calculated results.

### 20.1 Decimal arithmetic

- Parse decimal strings to numbers with a scale of 2 decimal places.
- Compare using absolute difference `> 0.01` as a mismatch.
- Store calculated outputs as decimal strings with two places (example `"1070.00"`).
- Do not use binary floating-point as the source of truth.

### 20.2 Which values enter a formula

A field **participates** when `value` parses as a finite decimal, regardless of whether AI status is `FOUND`, `UNCERTAIN`, or (validated) `INVALID`.

A field **does not participate** when `value` is `null` or not numeric (`NOT_PRESENT`, `UNREADABLE`, or invalid format).

### 20.3 Line product

For each participating row:

```
calculated_line_total = quantity × unit_price
```

Compare `calculated_line_total` to extracted `line_total`. Store `calculated_line_total` per row in the calculated layer only when quantity and unit price participate. Never write it onto the row’s extracted `line_total`.

### 20.4 Items sum

```
calculated_items_sum = sum of participating line_total values
```

Compare to extracted `subtotal` when `subtotal` participates. If no line totals participate, do not emit `ITEMS_SUM_MISMATCH`; leave `calculated_items_sum` as `null`.

### 20.5 Document total

Primary formula:

```
calculated_document_total = subtotal - discount + vat
```

Compare to extracted `total` when all four extracted fields participate.

Discount exception (does not mutate extraction):

- If `discount` does not participate and `subtotal`, `vat`, and `total` do, compute `calculated_document_total = subtotal + vat`, set `discount_assumed_zero: true`, and compare to `total`.
- If `vat` does not participate, do not assume VAT is 0. Set `calculated_document_total` to `null` and emit `TOTAL_INCOMPLETE`.
- If `subtotal` or `total` does not participate, set `calculated_document_total` to `null` and emit `TOTAL_INCOMPLETE` when the type requires or expects those amounts under §9.2. For `other`, emit `TOTAL_INCOMPLETE` only when at least one of `subtotal`, `vat`, or `total` participates but the formula cannot be completed.

Worked example (mismatch, do not correct):

| Field | Extracted `value` |
| --- | --- |
| `subtotal` | `"1000.00"` |
| `discount` | `"0.00"` |
| `vat` | `"70.00"` |
| `total` | `"1000.00"` |

`calculated_document_total` is `"1070.00"`. Difference vs `total` is `70.00` → `TOTAL_MISMATCH`. Extracted `total` remains `"1000.00"`.

### 20.6 What calculation must not do

- Must not change original files or original AI extraction.
- Must not fill `NOT_PRESENT` or `UNREADABLE` amounts.
- Must not recompute VAT from a rate.
- Must not convert currency.
- Must not round extracted values before storing them; rounding applies only to calculated outputs and comparisons.

---

## 21. Normalization rules (complete)

AI may normalize as specified here. The printed form belongs in `raw_value` when it differs from `value`.

### 21.1 Dates

Accept common printed forms and output `YYYY-MM-DD`:

- `YYYY-MM-DD`
- `DD/MM/YYYY`, `DD-MM-YYYY`, `DD.MM.YYYY`
- `YYYY/MM/DD`

If day and month are ambiguous (for example `03/04/2026` with no locale cue on the page), set `UNCERTAIN`, keep `raw_value`, and set `value` to the best-read ISO date. Do not use the user’s location or prior documents to resolve the ambiguity.

If the year is not four digits or the calendar date is impossible, do not invent a date: `UNREADABLE` or `UNCERTAIN` with `value: null` when no date can be formed.

Do not convert payment terms into dates.

### 21.2 Money and quantities

- Strip currency symbols and code letters attached to the number (`฿`, `$`, `USD`, `THB`).
- Strip spaces.
- Strip thousands separators.
- Use `.` as the decimal separator in `value`.
- Amounts: two decimal places when cents are shown or when the amount is a money field (`subtotal`, `discount`, `vat`, `total`, `unit_price`, `line_total`).
- Quantities: preserve the printed scale (integer `"8"` or decimal `"1.5"`). Do not force two decimal places on integer quantities.

If both `,` and `.` appear and the decimal mark cannot be determined from the document, set `UNCERTAIN` and keep `raw_value`.

Negative amounts: if a minus sign or accounting parentheses is printed, preserve the numeric sign in `value` (example `"-10.00"`). Application range rules may then mark `INVALID`. Do not drop the sign to force a pass.

### 21.3 Tax IDs

- Strip spaces, dashes, and dots.
- `value` is digits only.
- Keep `raw_value` as printed.

If letters remain after stripping separators, do not delete the letters to force a pass; leave them in `raw_value` and set `UNCERTAIN` or let validation mark `TAX_ID_FORMAT_INVALID`.

### 21.4 Names and document numbers

- Trim leading and trailing whitespace.
- Collapse internal whitespace to single spaces.
- Do not translate.
- Do not expand or invent legal suffixes.
- Preserve printed casing for names and document numbers.

### 21.5 `payment_method`

Trim whitespace. Map to snake_case **only** for the known set in §16.1. Otherwise keep the printed phrase. Do not map “QR” to `e_wallet` unless the document itself names a matching method.

### 21.6 `document_type`

`value` must be exactly `quotation`, `invoice`, `receipt`, or `other`. Printed headings stay in `raw_value` if useful (example `"TAX INVOICE"`).

### 21.7 Forbidden normalization

- Filling a missing tax ID from a company name lookup
- Completing a partial document number
- Recalculating totals, VAT, or line amounts
- Translating descriptions
- Inferring buyer from seller or from filename

---

## 22. Validation error codes (complete)

The approved codes remain those in §12. This section defines attachment, `field` path, and when the validated view becomes `INVALID`.

| Code | `field` path | Validated `INVALID` on | Typical message |
| --- | --- | --- | --- |
| `SCHEMA_INVALID` | `null` | — | Payload does not match the approved schema. |
| `DOCUMENT_TYPE_INVALID` | `document_type` | `document_type` | Document type is missing or not an approved type. |
| `REQUIRED_FIELD_MISSING` | field key | — (status stays `NOT_PRESENT` on original; validated view may stay `NOT_PRESENT`) | Field is required or expected and is not present. |
| `FIELD_UNREADABLE` | field key or `items[i].<cell>` | — | Field exists on the document but cannot be read. |
| `FIELD_UNCERTAIN` | field key or `items[i].<cell>` | — | Field was read with low confidence. |
| `INVALID_DATE` | date field key | that field | Value is not a valid `YYYY-MM-DD` date. |
| `DATE_ORDER_INVALID` | `valid_until` or `due_date` | that field | Date is before `document_date`. |
| `INVALID_NUMBER` | amount or quantity path | that field | Value is not a valid number or is out of range. |
| `TAX_ID_FORMAT_INVALID` | `seller_tax_id` or `buyer_tax_id` | that field | Tax ID is not digits-only with length 10–18. |
| `LINE_TOTAL_MISMATCH` | `items[i].line_total` | `items[i].line_total` | quantity × unit_price does not equal line_total. |
| `ITEMS_SUM_MISMATCH` | `subtotal` | `subtotal` | Sum of line totals does not equal subtotal. |
| `TOTAL_MISMATCH` | `total` | `total` | subtotal - discount + vat does not equal total. |
| `TOTAL_INCOMPLETE` | `total` | — | Total formula cannot be evaluated from extracted amounts. |
| `DISCOUNT_EXCEEDS_SUBTOTAL` | `discount` | `discount` | Discount is greater than subtotal. |
| `DUPLICATE_DOCUMENT` | `null` | — | Document matches an existing stored document. |

Error object shape is unchanged from §12. Line paths use zero-based indexes: `items[0].quantity`.

Multiple codes may attach to the same field. All must be returned.

`FIELD_UNCERTAIN` and `FIELD_UNREADABLE` do not change extracted `value` and do not by themselves rewrite status to `INVALID`.

---

## 23. PASS and REVIEW rules (complete)

Every successfully parsed extraction receives exactly one of `PASS` or `REVIEW`. Processing failures remain errors outside these two states.

### 23.1 Decision

1. If `SCHEMA_INVALID` or `DOCUMENT_TYPE_INVALID` (unusable type): this is a processing/schema failure when the payload cannot be interpreted; if a type value exists but is illegal, document state is `REVIEW` with those codes.
2. Else if any error code from §12 is present: `REVIEW`.
3. Else if any required or expected field is not `FOUND` with a valid value: `REVIEW`.
4. Else: `PASS`.

`PASS` means all of the following:

- Schema matches this specification for the classified type.
- Error list is empty.
- Every required and expected field is `FOUND` with a value that passed format and range checks.
- Line product checks passed or were skipped because a factor was non-participating **and** that skip did not leave an expected item gap (expected `items` with `FOUND` rows whose required cells are valid).
- `calculated_document_total` compared equal to extracted `total` within `0.01`, including the discount-assumed-zero case when it applies.
- `calculated_items_sum` compared equal to `subtotal` when both participate.
- Not a duplicate.

`REVIEW` means any of the following:

- Any §12 error code
- Any required or expected field `NOT_PRESENT`, `UNREADABLE`, `UNCERTAIN`, or `INVALID`
- Total or line math mismatch or incomplete formula
- Duplicate candidate

### 23.2 Examples

**PASS (invoice):** All common fields and `due_date` `FOUND` and valid; items sum equals subtotal; `1000.00 - 0.00 + 70.00 = 1070.00` equals `total`; not duplicate.

**REVIEW (invoice, missing due date):** Same as PASS except `due_date` `NOT_PRESENT` → `REQUIRED_FIELD_MISSING` on `due_date`.

**REVIEW (receipt, unreadable total):** `total` `UNREADABLE` → `FIELD_UNREADABLE`; `TOTAL_INCOMPLETE` if other amounts exist.

**REVIEW (quotation, math):** Extracted total disagrees with `subtotal - discount + vat` → `TOTAL_MISMATCH`. Original amounts unchanged.

**REVIEW (other, uncertain type):** `document_type` `UNCERTAIN` → `FIELD_UNCERTAIN`.

### 23.3 After user correction

User corrections are applied on a separate overlay. Re-run validation on the overlay plus unchanged original extraction. A later `PASS` does not rewrite AI output.

The application must not auto-edit extracted values to obtain `PASS`.

---

## 24. Preservation of original AI extraction (complete)

### 24.1 Immutable original extraction

After the AI payload passes schema parse (or is stored alongside a `SCHEMA_INVALID` error for retry), persist it as `original_extraction`.

That object is immutable:

- no in-place status changes
- no in-place value changes
- no insertion of calculated totals
- no deletion of `NOT_PRESENT` / `UNREADABLE` fields

AI `status` values remain `FOUND`, `NOT_PRESENT`, `UNREADABLE`, or `UNCERTAIN` on this object.

### 24.2 Derived layers

| Layer | Contents | May change after first save |
| --- | --- | --- |
| Original file | Upload bytes | no |
| `original_extraction` | AI JSON (plus optional `raw_value`) | no |
| `validation_result` | `document_state`, `errors`, `calculated`, validated field view | yes, on re-validation |
| `user_corrections` | Reviewer-supplied field values | yes, when the user edits |

The validated field view may show `INVALID` while `original_extraction` still shows `FOUND` for the same field and the same `value`.

### 24.3 Calculated vs extracted amounts

`calculated_items_sum`, `calculated_document_total`, per-row `calculated_line_total`, and `discount_assumed_zero` exist only under `validation_result.calculated`.

If a reviewer needs a corrected total, that corrected total is stored in `user_corrections`, not in `original_extraction` and not as a silent overwrite of extracted `total`.

### 24.4 Display and trust

- Preview of “what the model read” must bind to `original_extraction`.
- Dashboard trusted values may bind to validated view or to user corrections, never by mutating the AI record.
- AI output is not trusted application data until validation has produced `document_state`.

### 24.5 Retry

If processing fails (timeout, unreadable file, schema parse failure), keep the original file, record an explicit error, and allow retry. A retry stores a new `original_extraction`; it must not patch the previous extraction in place. The previous extraction may be kept for audit if the application stores history; replacing it in the current working record is allowed only as a full substitution of the blob, not a partial merge.

---

## 25. Section index (V2 schema document)

| Section | Topic |
| --- | --- |
| 1 | Supported document types |
| 2 | Field envelope, statuses, missing and unreadable representation |
| 3 | Canonical extracted document |
| 4 | Fields by document type |
| 5 | Line items (summary) |
| 6 | AI extraction responsibilities |
| 7 | Application validation responsibilities |
| 8 | Preservation of original values (summary) |
| 9 | Validation rules (summary) |
| 10 | Normalization rules (summary) |
| 11 | PASS and REVIEW (summary) |
| 12 | Validation error codes (summary) |
| 13 | Validation result shape |
| 14 | Out of scope |
| 15 | Invoice-specific fields (complete) |
| 16 | Receipt-specific fields (complete) |
| 17 | Other document handling (complete) |
| 18 | Complete line-item schema |
| 19 | Validation rules (complete) |
| 20 | Calculation rules |
| 21 | Normalization rules (complete) |
| 22 | Validation error codes (complete) |
| 23 | PASS and REVIEW rules (complete) |
| 24 | Preservation of original AI extraction (complete) |
