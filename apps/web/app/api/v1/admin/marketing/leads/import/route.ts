import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

interface CsvLeadRow {
  fullName?: string;
  email?: string;
  phone?: string;
  businessName?: string;
  leadSource?: string;
  campaignName?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s-]{6,18}$/;

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:leads:create' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;

  try {
    const body = await req.json();
    const rows: CsvLeadRow[] = Array.isArray(body?.rows) ? body.rows : [];
    const dryRun = Boolean(body?.dryRun);
    const skipDuplicates = body?.skipDuplicates !== false;

    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'No CSV rows provided.' }, { status: 400 });
    }
    if (rows.length > 500) {
      return NextResponse.json({ success: false, error: 'Maximum 500 rows per import batch.' }, { status: 400 });
    }

    const defaultStatus = await prisma.leadStatus.findFirst({ orderBy: { displayOrder: 'asc' } });
    if (!defaultStatus) {
      return NextResponse.json({ success: false, error: 'No LeadStatus configured.' }, { status: 500 });
    }

    const emails = rows.map((r) => String(r.email || '').trim().toLowerCase()).filter(Boolean);
    const phones = rows.map((r) => String(r.phone || '').trim()).filter(Boolean);

    const existingLeads = await prisma.enquiry.findMany({
      where: {
        isDeleted: false,
        OR: [
          emails.length ? { email: { in: emails } } : undefined,
          phones.length ? { phone: { in: phones } } : undefined
        ].filter(Boolean) as any
      },
      select: { email: true, phone: true }
    });

    const existingEmailSet = new Set(existingLeads.map((l) => l.email.toLowerCase()));
    const existingPhoneSet = new Set(existingLeads.map((l) => l.phone));

    const validRows: CsvLeadRow[] = [];
    const duplicateRows: Array<{ row: number; email: string; phone: string }> = [];
    const failedRows: Array<{ row: number; reason: string }> = [];

    rows.forEach((raw, idx) => {
      const rowNum = idx + 1;
      const fullName = String(raw.fullName || '').trim();
      const email = String(raw.email || '').trim().toLowerCase();
      const phone = String(raw.phone || '').trim();

      if (!fullName || !email || !phone) {
        failedRows.push({ row: rowNum, reason: 'Missing required fullName, email, or phone.' });
        return;
      }
      if (!EMAIL_RE.test(email)) {
        failedRows.push({ row: rowNum, reason: `Invalid email: ${email}` });
        return;
      }
      if (!PHONE_RE.test(phone)) {
        failedRows.push({ row: rowNum, reason: `Invalid phone: ${phone}` });
        return;
      }

      if (existingEmailSet.has(email) || existingPhoneSet.has(phone)) {
        duplicateRows.push({ row: rowNum, email, phone });
        if (skipDuplicates) return;
      }

      existingEmailSet.add(email);
      existingPhoneSet.add(phone);
      validRows.push({ ...raw, fullName, email, phone });
    });

    if (dryRun) {
      return NextResponse.json({
        success: true,
        data: {
          preview: true,
          total: rows.length,
          validCount: validRows.length,
          duplicateCount: duplicateRows.length,
          failedCount: failedRows.length,
          duplicates: duplicateRows,
          errors: failedRows
        }
      });
    }

    let importedCount = 0;
    await prisma.$transaction(async (tx) => {
      for (const r of validRows) {
        await tx.enquiry.create({
          data: {
            referenceNumber: `LEAD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            customerType: r.businessName ? 'B2B' : 'B2C',
            fullName: r.fullName!,
            email: r.email!,
            phone: r.phone!,
            businessName: r.businessName?.trim() || null,
            leadSource: r.leadSource?.trim() || 'Facebook Ads',
            campaignName: r.campaignName?.trim() || null,
            utmSource: r.utmSource?.trim() || null,
            utmMedium: r.utmMedium?.trim() || null,
            utmCampaign: r.utmCampaign?.trim() || null,
            message: 'Imported via Marketing CSV',
            statusId: defaultStatus.id,
            consentGiven: false
          }
        });
        importedCount++;
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'IMPORT_MARKETING_LEADS',
          module: 'marketing',
          recordId: session.userId,
          details: JSON.stringify({
            total: rows.length,
            imported: importedCount,
            skippedDuplicates: duplicateRows.length,
            failed: failedRows.length
          })
        }
      });
    });

    return NextResponse.json({
      success: true,
      message: `Imported ${importedCount} leads (${duplicateRows.length} duplicates skipped, ${failedRows.length} failed).`,
      data: {
        imported: importedCount,
        skipped: duplicateRows.length,
        failed: failedRows.length,
        errors: failedRows
      }
    });
  } catch (error: any) {
    console.error('CSV import error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to import CSV leads.' }, { status: 500 });
  }
}
