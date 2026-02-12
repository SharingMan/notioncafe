import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateToken } from '@/lib/crypto';

// Get user's calendars
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const calendars = await prisma.calendar.findMany({
      where: { userId: (session.user as any).id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ calendars });
  } catch (error) {
    console.error('Error fetching calendars:', error);
    return NextResponse.json({ error: 'Failed to fetch calendars' }, { status: 500 });
  }
}

// Create a new calendar
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { notionDatabaseId, databaseName, datePropertyName, titlePropertyName } = body;

    if (!notionDatabaseId || !databaseName || !datePropertyName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const icsToken = generateToken();

    const calendar = await prisma.calendar.create({
      data: {
        userId: (session.user as any).id,
        notionDatabaseId,
        databaseName,
        icsToken,
        datePropertyName,
        titlePropertyName: titlePropertyName || 'Name',
      },
    });

    return NextResponse.json({ calendar });
  } catch (error) {
    console.error('Error creating calendar:', error);
    return NextResponse.json({ error: 'Failed to create calendar' }, { status: 500 });
  }
}

// Delete a calendar
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing calendar id' }, { status: 400 });
    }

    await prisma.calendar.deleteMany({
      where: { id, userId: (session.user as any).id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting calendar:', error);
    return NextResponse.json({ error: 'Failed to delete calendar' }, { status: 500 });
  }
}
