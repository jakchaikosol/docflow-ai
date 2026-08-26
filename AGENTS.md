# DOCFLOW AI — Project Rules

## 1. Project Purpose

DOCFLOW AI is an AI-powered business document management and intelligence platform.

Core workflow:

Upload documents

→ AI reads documents

→ Classify document type

→ Extract structured data

→ Detect missing/unreadable/uncertain fields

→ Validate extracted data

→ Calculate document totals

→ Detect duplicates

→ Store documents

→ Display dashboard

→ Search / preview / download / print documents

The product is a document management and intelligence tool.

It is NOT:

- Accounting software

- Tax filing software

- CRM

- Inventory management

- Cashflow forecasting

- Business consulting

- Sales forecasting

- A system that guarantees business growth or profit

---

## 2. Core Product Principle

AI must extract information from the uploaded document.

AI must NOT invent information.

AI must NOT modify original document values.

AI must NOT fill missing information using outside knowledge.

If information is not present in the document, mark it as NOT_PRESENT.

If information exists but cannot be read, mark it as UNREADABLE.

If information can be read but confidence is low, mark it as UNCERTAIN.

If extracted information fails validation, mark it as INVALID.

---

## 3. Field Status

Allowed field statuses:

- FOUND

- NOT_PRESENT

- UNREADABLE

- UNCERTAIN

- INVALID

Do not create new statuses without explicit approval.

---

## 4. AI Responsibility

AI is responsible for:

- Document classification

- Information extraction

- Normalization

- Confidence estimation

AI is NOT responsible for:

- Final validation decisions

- Automatically correcting document values

- Accounting decisions

- Legal decisions

- Tax decisions

Architecture principle:

AI proposes data.

Application validates data.

User reviews exceptions.

---

## 5. Validation Principle

Validation must be deterministic whenever possible.

Examples:

- Required field validation

- Date validation

- Number validation

- Tax ID format validation

- Mathematical validation

- Duplicate detection

If:

subtotal - discount + vat != total

the application must flag the document for review.

Never silently modify the original extracted value.

---

## 6. Supported Document Types — V1

The initial supported document types are:

- quotation

- invoice

- receipt

- other

Do not introduce additional document types without explicit approval.

---

## 7. Data Integrity

Original uploaded files must never be modified.

Original extracted values must be preserved.

Calculated values must be stored separately from source values.

User corrections must be stored separately from the original AI extraction when applicable.

---

## 8. Security

Never expose secrets.

Never hardcode:

- API keys

- Database passwords

- Service role keys

- Authentication secrets

Secrets must use environment variables.

Never commit `.env` files containing secrets.

Never expose server-side API keys to client-side code.

---

## 9. Technology Rules

The planned stack is:

- Next.js

- TypeScript

- Supabase

- PostgreSQL

- OpenAI API

- Vercel

- GitHub

Use TypeScript.

Avoid unnecessary dependencies.

Prefer simple solutions over unnecessary abstraction.

---

## 10. Architecture Rules

Do not change the project architecture without explicit approval.

Do not introduce a new database provider.

Do not introduce a new authentication provider.

Do not introduce a new AI provider into the production architecture without approval.

Do not create additional services unless there is a clear technical requirement.

Do not add features outside the approved product scope.

---

## 11. Database Rules

Do not modify the database schema without explicit approval.

Do not delete existing tables, columns, indexes, or policies without explicit approval.

Use migrations for database changes.

Do not store sensitive secrets in the database unless explicitly required.

---

## 12. Coding Rules

Write readable, maintainable TypeScript.

Prefer small components and functions.

Avoid duplicated logic.

Use clear naming.

Do not create unnecessary abstractions.

Do not optimize prematurely.

Do not add libraries when the existing stack can solve the problem.

---

## 13. Error Handling

Errors must be explicit.

Never silently ignore processing failures.

Document processing failures should be represented in a way that allows the user to retry or review the document.

---

## 14. AI Processing

AI output must be validated before being written as trusted application data.

Never assume AI output is correct.

Use structured JSON output.

Validate AI output against the approved schema.

---

## 15. Scope Control

Do not:

- Add features because they seem useful

- Redesign the product without approval

- Change pricing

- Add billing systems

- Add analytics

- Add notifications

- Add integrations

- Add accounting features

unless explicitly requested.

When requirements are ambiguous, stop and ask for clarification instead of inventing requirements.

---

## 16. Development Workflow

Before making significant changes:

1. Understand the existing code.

2. Identify affected files.

3. Explain the proposed change.

4. Make the smallest appropriate change.

5. Run relevant tests/checks.

6. Report what changed.

Do not rewrite unrelated code.

---

## 17. Product Quality Principle

Prioritize:

1. Data accuracy

2. Data integrity

3. Security

4. Reliability

5. Simplicity

6. User experience

7. Performance

Do not sacrifice data accuracy for convenience.

---

## 18. Current Development Stage

The project is currently in the architecture and MVP development stage.

Do not assume production requirements unless explicitly specified.

The current priority is to build a small, reliable MVP before adding advanced features.