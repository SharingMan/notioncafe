import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getNotionClient, getDatabases, hasDateProperty, getDateProperties, getTitleProperty } from '@/lib/notion';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: (session.user as any).id },
  });

  if (!user?.notionToken) {
    return NextResponse.json({ error: 'Notion not connected' }, { status: 400 });
  }

  try {
    const notion = getNotionClient(user.notionToken);
    const databases = await getDatabases(notion);

    const formattedDatabases = databases
      .filter((db: any) => hasDateProperty(db))
      .map((db: any) => ({
        id: db.id,
        title: db.title?.[0]?.plain_text || 'Untitled',
        dateProperties: getDateProperties(db),
        titleProperty: getTitleProperty(db),
      }));

    return NextResponse.json({ databases: formattedDatabases });
  } catch (error) {
    console.error('Error fetching databases:', error);
    return NextResponse.json({ error: 'Failed to fetch databases' }, { status: 500 });
  }
}
