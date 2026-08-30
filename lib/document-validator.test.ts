import assert from "node:assert/strict";

import type { ExtractedDocument } from "./document-types";
import { validateDocument } from "./document-validator";

const found = <T>(value: T, confidence = 1) => ({
  value,
  status: "FOUND" as const,
  confidence,
});

const validDocument: ExtractedDocument = {
  document_type: found("invoice"),
  document_number: found("INV-001"),
  document_date: found("2026-08-28"),
  vendor_name: found("ABC Company"),
  customer_name: found("DOCFLOW"),
  subtotal: found("1000.00"),
  vat: found("70.00"),
  total: found("1070.00"),
  items: {
    value: null,
    status: "NOT_PRESENT",
    confidence: 1,
  },
};

// 1. Valid document → PASS
{
  const result = validateDocument(validDocument);

  assert.equal(result.status, "PASS");
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
}

// 2. Incorrect total → REVIEW
{
  const document = {
    ...validDocument,
    total: found("999.00"),
  };

  const result = validateDocument(document);

  assert.equal(result.status, "REVIEW");
  assert.ok(
    result.errors.some((error) =>
      error.includes("Total does not match"),
    ),
  );
}

// 3. Low confidence → REVIEW
{
  const document = {
    ...validDocument,
    vendor_name: found("ABC Company", 0.69),
  };

  const result = validateDocument(document);

  assert.equal(result.status, "REVIEW");
  assert.ok(
    result.warnings.some((warning) =>
      warning.includes("Vendor name"),
    ),
  );
}

// 4. INVALID field → REVIEW
{
  const document = {
    ...validDocument,
    document_number: {
      value: null,
      status: "INVALID" as const,
      confidence: 1,
    },
  };

  const result = validateDocument(document);

  assert.equal(result.status, "REVIEW");
  assert.ok(
    result.errors.some((error) =>
      error.includes("Document number is invalid"),
    ),
  );
}

// 5. Items NOT_PRESENT → should not fail
{
  const result = validateDocument(validDocument);

  assert.equal(result.status, "PASS");
}

console.log("All document validation tests passed.");