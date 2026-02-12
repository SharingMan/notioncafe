import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { encrypt } from '@/lib/crypto';

const NOTION_TOKEN_URL = 'https://api.notion.com/v1/oauth/token';
const CLIENT_ID = process.env.NOTION_CLIENT_ID!;
const CLIENT_SECRET = process.env.NOTION_CLIENT_SECRET!;
const REDIRECT_URI = process.env.NOTION_REDIRECT_URI!;

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  if (error) {
    return NextResponse.redirect(new URL('/login?error=notion_denied', req.url));
  }

  if (!code || !state) {
    return NextResponse.redirect(new URL('/login?error=invalid_request', req.url));
  }

  try {
    // Decode state
    const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
    const { userId } = stateData;

    // Exchange code for access token
    const tokenResponse = await fetch(NOTION_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error('Failed to exchange code for token');
    }

    const tokenData = await tokenResponse.json();

    // Encrypt and save token
    const encryptedToken = encrypt(tokenData.access_token);

    await prisma.user.update({
      where: { id: userId },
      data: {
        notionToken: encryptedToken,
        notionWorkspaceId: tokenData.workspace_id || tokenData.workspace?.id,
      },
    });

    return NextResponse.redirect(new URL('/setup', req.url));
  } catch (error) {
    console.error('Notion OAuth callback error:', error);
    return NextResponse.redirect(new URL('/login?error=oauth_failed', req.url));
  }
}
