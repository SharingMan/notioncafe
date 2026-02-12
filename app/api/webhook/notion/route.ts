import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

const WEBHOOK_SECRET = process.env.NOTION_WEBHOOK_SECRET;

function verifySignature(body: string, signature: string): boolean {
  if (!WEBHOOK_SECRET) return true; // Skip verification if no secret set

  const expected = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(body)
    .digest('base64');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get('x-notion-signature') || '';

    if (!verifySignature(body, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);

    // Handle different event types
    if (event.type === 'page.created' || event.type === 'page.updated' || event.type === 'page.deleted') {
      const pageId = event.entity?.id;
      const databaseId = event.entity?.parent_database_id;

      if (!databaseId) {
        return NextResponse.json({ success: true }); // Not a database page
      }

      // Find all calendars that sync this database
      const calendars = await prisma.calendar.findMany({
        where: { notionDatabaseId: databaseId },
      });

      // Create sync logs for affected calendars
      for (const calendar of calendars) {
        await prisma.syncLog.create({
          data: {
            calendarId: calendar.id,
            eventType: event.type.replace('page.', ''),
            notionPageId: pageId,
          },
        });

        // Update last synced time
        await prisma.calendar.update({
          where: { id: calendar.id },
          data: { lastSyncedAt: new Date() },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  // For webhook verification
  return NextResponse.json({ success: true });
}
