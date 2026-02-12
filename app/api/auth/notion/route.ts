import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

const NOTION_AUTH_URL = 'https://api.notion.com/v1/oauth/authorize';
const CLIENT_ID = process.env.NOTION_CLIENT_ID!;
const REDIRECT_URI = process.env.NOTION_REDIRECT_URI!;

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Generate state parameter to prevent CSRF
  const state = Buffer.from(JSON.stringify({
    userId: (session.user as any).id,
    timestamp: Date.now(),
  })).toString('base64');

  const authUrl = new URL(NOTION_AUTH_URL);
  authUrl.searchParams.set('client_id', CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('owner', 'user');
  authUrl.searchParams.set('state', state);

  return NextResponse.redirect(authUrl.toString());
}
