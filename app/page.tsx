export default function Home() {
  return (
    <main className="dashboard">
      <header className="header">
        <div>
          <h1>DOCFLOW AI</h1>
          <p>Business document intelligence</p>
        </div>
        <button className="uploadButton">+ Upload document</button>
      </header>

      <section className="stats">
        <div className="card">
          <span>Total documents</span>
          <strong>0</strong>
        </div>
        <div className="card">
          <span>Processing</span>
          <strong>0</strong>
        </div>
        <div className="card">
          <span>Needs review</span>
          <strong>0</strong>
        </div>
        <div className="card">
          <span>Validated</span>
          <strong>0</strong>
        </div>
      </section>

      <section className="documents">
        <div className="sectionHeader">
          <div>
            <h2>Documents</h2>
            <p>Manage and review your business documents</p>
          </div>
          <button className="secondaryButton">View all</button>
        </div>

        <div className="emptyState">
          <div className="emptyIcon">↑</div>
          <h3>No documents yet</h3>
          <p>Upload your first business document to get started.</p>
          <button className="uploadButton">Upload document</button>
        </div>
      </section>
    </main>
  );
}
