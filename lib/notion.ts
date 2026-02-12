import { Client } from '@notionhq/client';
import { decrypt } from './crypto';

export function getNotionClient(encryptedToken: string): Client {
  const token = decrypt(encryptedToken);
  return new Client({ auth: token });
}

export async function getDatabases(notion: Client) {
  const response = await notion.search({
    filter: { value: 'database', property: 'object' },
  });
  return response.results;
}

export async function getDatabasePages(notion: Client, databaseId: string) {
  const response = await notion.databases.query({
    database_id: databaseId,
  });
  return response.results;
}

export function hasDateProperty(database: any): boolean {
  if (!database.properties) return false;

  return Object.values(database.properties).some((prop: any) =>
    prop.type === 'date' || prop.type === 'created_time' || prop.type === 'last_edited_time'
  );
}

export function getDateProperties(database: any): { name: string; type: string }[] {
  if (!database.properties) return [];

  return Object.entries(database.properties)
    .filter(([_, prop]: [string, any]) =>
      prop.type === 'date' || prop.type === 'created_time' || prop.type === 'last_edited_time'
    )
    .map(([name, prop]: [string, any]) => ({ name, type: prop.type }));
}

export function getTitleProperty(database: any): string | null {
  if (!database.properties) return null;

  const entry = Object.entries(database.properties).find(([_, prop]: [string, any]) =>
    prop.type === 'title'
  );

  return entry ? entry[0] : null;
}

export function extractDateFromPage(page: any, datePropertyName: string): { start: string; end?: string } | null {
  const prop = page.properties[datePropertyName];
  if (!prop) return null;

  if (prop.type === 'date' && prop.date) {
    return {
      start: prop.date.start,
      end: prop.date.end || undefined,
    };
  }

  if (prop.type === 'created_time' && prop.created_time) {
    return { start: prop.created_time };
  }

  if (prop.type === 'last_edited_time' && prop.last_edited_time) {
    return { start: prop.last_edited_time };
  }

  return null;
}

export function extractTitleFromPage(page: any, titlePropertyName: string): string {
  const prop = page.properties[titlePropertyName];
  if (!prop) return 'Untitled';

  if (prop.type === 'title' && prop.title) {
    return prop.title.map((t: any) => t.plain_text).join('') || 'Untitled';
  }

  return 'Untitled';
}

export function extractDescriptionFromPage(page: any): string {
  // Try to find a rich_text property that might be a description
  const props = Object.values(page.properties) as any[];
  const descProp = props.find(p =>
    p.type === 'rich_text' && p.rich_text && p.rich_text.length > 0
  );

  if (descProp) {
    return descProp.rich_text.map((t: any) => t.plain_text).join('');
  }

  return '';
}
