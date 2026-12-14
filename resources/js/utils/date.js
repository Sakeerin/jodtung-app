const thaiDateFormatter = new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

const thaiDateTimeFormatter = new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

function formatLocalYMD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseLocalCalendarYMD(yearStr, monthStr, dayStr) {
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
        return null;
    }

    const date = new Date(year, month - 1, day);
    if (
        Number.isNaN(date.getTime()) ||
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

/**
 * Returns today's date in local timezone as 'YYYY-MM-DD'.
 * Avoids Date.prototype.toISOString() which shifts dates back by 1 day
 * between 00:00 and 06:59 in Thailand (UTC+7).
 */
export function getTodayLocalISO() {
    return formatLocalYMD(new Date());
}

/**
 * Extracts a 'YYYY-MM-DD' date input value from 'YYYY-MM-DD',
 * Laravel ISO date strings ('2026-12-10T00:00:00.000000Z'), or Date objects.
 * Returns '' if empty or invalid.
 */
export function toDateInputValue(value) {
    if (!value) {
        return '';
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '' : formatLocalYMD(value);
    }

    if (typeof value !== 'string') {
        return '';
    }

    const trimmed = value.trim();
    if (!trimmed) {
        return '';
    }

    const leadingDateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (leadingDateMatch) {
        const localDate = parseLocalCalendarYMD(
            leadingDateMatch[1],
            leadingDateMatch[2],
            leadingDateMatch[3],
        );
        return localDate ? `${leadingDateMatch[1]}-${leadingDateMatch[2]}-${leadingDateMatch[3]}` : '';
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? '' : formatLocalYMD(parsed);
}

/**
 * Formats an ISO date or 'YYYY-MM-DD' string into a localized Thai date
 * (e.g., '10 ธ.ค. 2569') without UTC timezone day-shift bugs.
 * Returns '-' if empty or invalid.
 */
export function formatThaiDate(value) {
    if (!value) {
        return '-';
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '-' : thaiDateFormatter.format(value);
    }

    if (typeof value !== 'string') {
        return '-';
    }

    const trimmed = value.trim();
    if (!trimmed) {
        return '-';
    }

    // Parse 'YYYY-MM-DD' and Laravel date-cast midnight UTC strings ('YYYY-MM-DDT00:00:00.000000Z')
    // as local calendar dates so they never shift across timezones.
    const calendarOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.0+)?Z)?$/);
    if (calendarOnlyMatch) {
        const localDate = parseLocalCalendarYMD(
            calendarOnlyMatch[1],
            calendarOnlyMatch[2],
            calendarOnlyMatch[3],
        );
        return localDate ? thaiDateFormatter.format(localDate) : '-';
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? '-' : thaiDateFormatter.format(parsed);
}

/**
 * Formats an ISO datetime string or Date into a localized Thai date + HH:mm.
 * Returns '-' if empty or invalid.
 */
export function formatThaiDateTime(value) {
    if (!value) {
        return '-';
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '-' : thaiDateTimeFormatter.format(value);
    }

    if (typeof value !== 'string') {
        return '-';
    }

    const trimmed = value.trim();
    if (!trimmed) {
        return '-';
    }

    const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
        const localDate = parseLocalCalendarYMD(dateOnlyMatch[1], dateOnlyMatch[2], dateOnlyMatch[3]);
        return localDate ? thaiDateTimeFormatter.format(localDate) : '-';
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? '-' : thaiDateTimeFormatter.format(parsed);
}
