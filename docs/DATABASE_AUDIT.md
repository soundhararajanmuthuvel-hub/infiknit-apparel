# InfiKnit Apparels — Database & Data Integrity Audit

- **Database Engine**: MySQL (`localhost:3306/infiknit_apparel`) via Prisma ORM (`@infiknit/database`).
- **Core Models Verified**: `User`, `Role`, `UserRole`, `Business`, `Enquiry`, `ContactInquiry`, `Quotation`, `QuotationItem`, `Order`, `OrderItem`, `Invoice`, `Payment`, `AuditLog`.
- **Financial & Snapshot Integrity**: `Invoice` stores immutable UPI QR snapshots (`snapshotPayeeName`, `snapshotUpiId`, `snapshotInstructions`, `snapshotAdvancePercentage`, `snapshotBalancePercentage`) and `Decimal(12, 2)` monetary fields.
- **Audit Logging**: `AuditLog` records `userId`, `action`, `module`, `recordId`, and `details` for sensitive operations (`GENERATE_INVOICE`, `PROFORMA_EMAIL_SENT`, `PROFORMA_EMAIL_FAILED`).
- **Cleanup**: No destructive resets or schema modifications were performed; all disposable QA test records (`Enquiry`, `ContactInquiry`, `Invoice`, `Order`, `Business`, `AuditLog`) were deleted after testing.
