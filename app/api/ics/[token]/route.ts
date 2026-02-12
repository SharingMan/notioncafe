import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateICS } from '@/lib/ics';

export async function GET(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const { token } = await params;

    const calendar = await prisma.calendar.findUnique({
      where: { icsToken: token },
      include: { user: true },
    });

    if (!calendar) {
      return new NextResponse('Calendar not found', { status: 404 });
    }

    if (!calendar.syncEnabled) {
      return new NextResponse('Calendar sync is disabled', { status: 403 });
    }

    if (!calendar.user.notionToken) {
      return new NextResponse('Notion not connected', { status: 403 });
    }

    const icsContent = await generateICS(
      calendar.user.notionToken,
      calendar.notionDatabaseId,
      calendar.datePropertyName,
      calendar.titlePropertyName
    );

    // Update last synced time
    await prisma.calendar.update({
      where: { id: calendar.id },
      data: { lastSyncedAt: new Date() },
    });

    return new NextResponse(icsContent, {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="${calendar.databaseName}.ics"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    console.error('Error generating ICS:', error);
    return new NextResponse('Failed to generate calendar', { status: 500 });
  }
}
