export type DocumentType =
  | "quotation"
  | "invoice"
  | "receipt"
  | "other";

export type FieldStatus =
  | "FOUND"
  | "NOT_PRESENT"
  | "UNREADABLE"
  | "UNCERTAIN"
  | "INVALID";

export type Field<T> = {
  value: T | null;
  status: FieldStatus;
  confidence: number;
};

export type MonetaryValue = string;

export type DocumentItem = {
  description: Field<string>;
  quantity: Field<string>;
  unit_price: Field<MonetaryValue>;
  amount: Field<MonetaryValue>;
};

export type DocumentItems = Field<DocumentItem[]>;

export type ExtractedDocument = {
  document_type: Field<DocumentType>;

  document_number: Field<string>;
  document_date: Field<string>;

  vendor_name: Field<string>;
  customer_name: Field<string>;

  subtotal: Field<MonetaryValue>;
  vat: Field<MonetaryValue>;
  total: Field<MonetaryValue>;

  items: DocumentItems;
};

export type DocumentRecord = {
  id: string;
  filename: string;
  mime_type: string;
  document_type: DocumentType;
  status: "PROCESSING" | "VALIDATED" | "REVIEW";
  uploaded_at: string;

  extraction: ExtractedDocument | null;
};