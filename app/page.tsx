"use client";

import Link from "next/link";
import { ChangeEvent, useRef, useState } from "react";

type DocumentStatus = "Processing" | "Validated" | "Review";

type Document = {
  id: number;
  name: string;
  type: string;
  status: DocumentStatus;
  date: string;
};

const initialDocuments: Document[] = [
  {
    id: 1,
    name: "invoice-001.pdf",
    type: "Invoice",
    status: "Processing",
    date: "Today",
  },
  {
    id: 2,
    name: "receipt-002.jpg",
    type: "Receipt",
    status: "Validated",
    date: "Yesterday",
  },
  {
    id: 3,
    name: "quotation-003.pdf",
    type: "Quotation",
    status: "Review",
    date: "Aug 27",
  },
];

const ACCEPTED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [error, setError] = useState("");

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Unsupported file type. Please upload PDF, JPG, or PNG.");
      return;
    }

    const newDocument: Document = {
      id: Date.now(),
      name: file.name,
      type: "Other",
      status: "Processing",
      date: "Just now",
    };

    setDocuments((current) => [newDocument, ...current]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  return (
    <main className="dashboard">
      <header className="header">
        <div>
          <h1>DOCFLOW AI</h1>
          <p>Business document intelligence</p>
        </div>

        <button className="uploadButton" onClick={openFilePicker}>
          + Upload document
        </button>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={handleFileChange}
        hidden
      />

      <section className="stats">
        <div className="card">
          <span>Total documents</span>
          <strong>{documents.length}</strong>
        </div>

        <div className="card">
          <span>Processing</span>
          <strong>
            {documents.filter((doc) => doc.status === "Processing").length}
          </strong>
        </div>

        <div className="card">
          <span>Needs review</span>
          <strong>
            {documents.filter((doc) => doc.status === "Review").length}
          </strong>
        </div>

        <div className="card">
          <span>Validated</span>
          <strong>
            {documents.filter((doc) => doc.status === "Validated").length}
          </strong>
        </div>
      </section>

      <section className="documents">
        <div className="sectionHeader">
          <div>
            <h2>Documents</h2>
            <p>Manage and review your business documents</p>
          </div>

          <button className="secondaryButton" onClick={openFilePicker}>
            Upload
          </button>
        </div>

        {error && <div className="errorMessage">{error}</div>}

        <div className="documentTable">
          <div className="tableHeader">
            <span>Filename</span>
            <span>Type</span>
            <span>Status</span>
            <span>Date</span>
            <span></span>
          </div>

          {documents.map((document) => (
            <div className="documentRow" key={document.id}>
              <strong>{document.name}</strong>

              <span>{document.type}</span>

              <span>
                <span
                  className={`statusBadge status-${document.status.toLowerCase()}`}
                >
                  {document.status}
                </span>
              </span>

              <span>{document.date}</span>

              <Link href={`/documents/${document.id}`} className="viewButton">
  View
</Link>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
