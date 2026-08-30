import type {
    DocumentItem,
    ExtractedDocument,
    Field,
  } from "./document-types";
  
  export type ValidationResult = {
    status: "PASS" | "REVIEW";
    errors: string[];
    warnings: string[];
  };
  
  function hasUsableValue<T>(field: Field<T>): boolean {
    return (
      field.value !== null &&
      field.status === "FOUND" &&
      field.confidence >= 0.7
    );
  }
  
  function toNumber(value: string | null): number | null {
    if (value === null) return null;
  
    const number = Number(value.replace(/,/g, ""));
  
    return Number.isFinite(number) ? number : null;
  }
  
  function validateField(
    field: Field<unknown>,
    name: string,
    errors: string[],
    warnings: string[],
  ) {
    if (field.status === "INVALID") {
      errors.push(`${name} is invalid.`);
    }
  
    if (
      field.status === "UNCERTAIN" ||
      field.confidence < 0.7
    ) {
      warnings.push(`${name} has low confidence.`);
    }
  }
  
  function validateItems(
    items: Field<DocumentItem[]>,
    errors: string[],
    warnings: string[],
  ) {
    if (items.status === "NOT_PRESENT") {
      return;
    }
  
    if (!items.value) {
      errors.push("Items are missing.");
      return;
    }
  
    items.value.forEach((item, index) => {
      validateField(
        item.description,
        `Item ${index + 1} description`,
        errors,
        warnings,
      );
  
      validateField(
        item.quantity,
        `Item ${index + 1} quantity`,
        errors,
        warnings,
      );
  
      validateField(
        item.unit_price,
        `Item ${index + 1} unit price`,
        errors,
        warnings,
      );
  
      validateField(
        item.amount,
        `Item ${index + 1} amount`,
        errors,
        warnings,
      );
    });
  }
  
  export function validateDocument(
    document: ExtractedDocument,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
  
    validateField(
      document.document_type,
      "Document type",
      errors,
      warnings,
    );
  
    validateField(
      document.document_number,
      "Document number",
      errors,
      warnings,
    );
  
    validateField(
      document.document_date,
      "Document date",
      errors,
      warnings,
    );
  
    validateField(
      document.vendor_name,
      "Vendor name",
      errors,
      warnings,
    );
  
    validateField(
      document.customer_name,
      "Customer name",
      errors,
      warnings,
    );
  
    validateField(
      document.subtotal,
      "Subtotal",
      errors,
      warnings,
    );
  
    validateField(
      document.vat,
      "VAT",
      errors,
      warnings,
    );
  
    validateField(
      document.total,
      "Total",
      errors,
      warnings,
    );
  
    validateItems(document.items, errors, warnings);
  
    const subtotal = hasUsableValue(document.subtotal)
      ? toNumber(document.subtotal.value)
      : null;
  
    const vat = hasUsableValue(document.vat)
      ? toNumber(document.vat.value)
      : null;
  
    const total = hasUsableValue(document.total)
      ? toNumber(document.total.value)
      : null;
  
    if (subtotal === null && document.subtotal.status === "FOUND") {
      errors.push("Subtotal is not a valid number.");
    }
  
    if (vat === null && document.vat.status === "FOUND") {
      errors.push("VAT is not a valid number.");
    }
  
    if (total === null && document.total.status === "FOUND") {
      errors.push("Total is not a valid number.");
    }
  
    if (
      subtotal !== null &&
      vat !== null &&
      total !== null
    ) {
      const calculatedTotal = subtotal + vat;
  
      if (Math.abs(calculatedTotal - total) > 0.01) {
        errors.push(
          "Total does not match subtotal plus VAT.",
        );
      }
    }
  
    return {
      status: errors.length > 0 || warnings.length > 0
        ? "REVIEW"
        : "PASS",
      errors,
      warnings,
    };
  }