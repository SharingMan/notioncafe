import { createEvents, EventAttributes } from 'ics';
import { getNotionClient, getDatabasePages, extractDateFromPage, extractTitleFromPage, extractDescriptionFromPage } from './notion';
import { decrypt } from './crypto';

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end?: Date;
  description?: string;
  location?: string;
  url?: string;
}

function parseDate(dateStr: string): Date {
  // Handle both date-only (2024-01-15) and datetime (2024-01-15T10:30:00.000Z)
  if (dateStr.includes('T')) {
    return new Date(dateStr);
  }
  // For date-only, create date in local timezone
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dateToArray(date: Date): [number, number, number, number, number] {
  return [
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
  ];
}

export async function generateICS(
  encryptedToken: string,
  databaseId: string,
  datePropertyName: string,
  titlePropertyName: string
): Promise<string> {
  const notion = getNotionClient(encryptedToken);
  const pages = await getDatabasePages(notion, databaseId);

  const events: EventAttributes[] = [];

  for (const page of pages) {
    const dateInfo = extractDateFromPage(page, datePropertyName);
    if (!dateInfo) continue;

    const title = extractTitleFromPage(page, titlePropertyName);
    const description = extractDescriptionFromPage(page);

    const startDate = parseDate(dateInfo.start);
    const endDate = dateInfo.end ? parseDate(dateInfo.end) : undefined;

    // Check if it's an all-day event (no time component)
    const isAllDay = !dateInfo.start.includes('T');

    const event: EventAttributes = {
      uid: `${page.id}@notioncal.sync`,
      title,
      description,
      start: isAllDay
        ? [startDate.getFullYear(), startDate.getMonth() + 1, startDate.getDate()]
        : dateToArray(startDate),
      url: page.url,
      productId: 'NotionCal Sync',
    };

    if (endDate) {
      if (isAllDay) {
        // For all-day events, ICS end date is exclusive, so add one day
        const exclusiveEnd = new Date(endDate);
        exclusiveEnd.setDate(exclusiveEnd.getDate() + 1);
        event.end = [exclusiveEnd.getFullYear(), exclusiveEnd.getMonth() + 1, exclusiveEnd.getDate()];
      } else {
        event.end = dateToArray(endDate);
      }
    }

    // Add transparency for all-day events
    if (isAllDay) {
      event.transp = 'TRANSPARENT';
    }

    events.push(event);
  }

  return new Promise((resolve, reject) => {
    createEvents(events, (error, value) => {
      if (error) {
        reject(error);
      } else {
        resolve(value);
      }
    });
  });
}
