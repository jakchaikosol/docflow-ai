import Link from "next/link";

const documents = {
  "1": {
    name: "invoice-001.pdf",
    type: "Invoice",
    status: "Processing",
    date: "Today",
    fields: [
      { name: "Invoice Number", value: "INV-2026-001", confidence: "98%" },
      { name: "Vendor", value: "ABC Company Co., Ltd.", confidence: "96%" },
      { name: "Invoice Date", value: "28/08/2026", confidence: "99%" },
      { name: "Subtotal", value: "1,000.00", confidence: "94%" },
      { name: "VAT", value: "70.00", confidence: "97%" },
      { name: "Total", value: "1,070.00", confidence: "99%" },
    ],
  },

  "2": {
    name: "receipt-002.jpg",
    type: "Receipt",
    status: "Validated",
    date: "Yesterday",
    fields: [
      { name: "Receipt Number", value: "REC-2026-002", confidence: "97%" },
      { name: "Vendor", value: "XYZ Store Co., Ltd.", confidence: "95%" },
      { name: "Receipt Date", value: "27/08/2026", confidence: "98%" },
      { name: "Subtotal", value: "500.00", confidence: "96%" },
      { name: "VAT", value: "35.00", confidence: "97%" },
      { name: "Total", value: "535.00", confidence: "99%" },
    ],
  },

  "3": {
    name: "quotation-003.pdf",
    type: "Quotation",
    status: "Review",
    date: "Aug 27",
    fields: [
      { name: "Quotation Number", value: "QT-2026-003", confidence: "91%" },
      { name: "Vendor", value: "Demo Supplier Co., Ltd.", confidence: "88%" },
      { name: "Quotation Date", value: "27/08/2026", confidence: "94%" },
      { name: "Subtotal", value: "2,000.00", confidence: "89%" },
      { name: "VAT", value: "140.00", confidence: "92%" },
      { name: "Total", value: "2,140.00", confidence: "93%" },
    ],
  },
} as const;

type DocumentId = keyof typeof documents;

export default async function DocumentDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const documentData = documents[id as DocumentId];

  if (!documentData) {
    return (
      <main className="dashboard">
        <Link href="/" className="backLink">
          ← Back to Documents
        </Link>

        <h1>Document not found</h1>
        <p>The requested document does not exist.</p>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <header className="header">
        <div>
          <Link href="/" className="backLink">
            ← Back to Documents
          </Link>

          <h1>{documentData.name}</h1>
          <p>Document details and extracted information</p>
        </div>

        <span
          className={`statusBadge status-${documentData.status.toLowerCase()}`}
        >
          {documentData.status}
        </span>
      </header>

      <section className="detailGrid">
        <div className="previewCard">
          <div className="cardHeader">
            <div>
              <h2>Document Preview</h2>
              <p>Original document</p>
            </div>
          </div>

          <div className="documentPreview">
            <div className="previewPage">
              <div className="fakeLogo">
                {documentData.type.toUpperCase()}
              </div>

              <h3>{documentData.type.toUpperCase()}</h3>

              <div className="fakeLines">
                <span />
                <span />
                <span />
                <span />
              </div>

              <div className="fakeTable">
                <div />
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>

              <div className="fakeTotal">
                TOTAL: ฿{documentData.fields[5].value}
              </div>
            </div>
          </div>
        </div>

        <div className="infoCard">
          <div className="cardHeader">
            <div>
              <h2>Extracted Data</h2>
              <p>AI-extracted document fields</p>
            </div>
          </div>

          <div className="fieldList">
            {documentData.fields.map((field) => (
              <div className="fieldRow" key={field.name}>
                <div>
                  <span className="fieldName">{field.name}</span>
                  <strong>{field.value}</strong>
                </div>

                <span className="confidence">
                  {field.confidence}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="metadataCard">
        <h2>Document Information</h2>

        <div className="metadataGrid">
          <div>
            <span>File name</span>
            <strong>{documentData.name}</strong>
          </div>

          <div>
            <span>Document type</span>
            <strong>{documentData.type}</strong>
          </div>

          <div>
            <span>Status</span>
            <strong>{documentData.status}</strong>
          </div>

          <div>
            <span>Uploaded</span>
            <strong>{documentData.date}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}