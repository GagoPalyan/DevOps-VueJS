import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import utc from 'dayjs/plugin/utc';
import duration from 'dayjs/plugin/duration';
import type { CalendarValue } from '@devops/design-system-v2';

dayjs.extend(relativeTime);
dayjs.extend(utc);

const formatDay = (
	date: string | Date | dayjs.Dayjs,
	currentFormat: string = 'D MMM YYYY',
	requiredFormat: string = 'D MMM',
): string => {
	try {
		return dayjs(date, currentFormat).format(requiredFormat);
	} catch (error) {
		return 'Invalid Date';
	}
};

const formatCalendarDate = (
	date: string | Date | dayjs.Dayjs,
	isEndOfDay: boolean = false,
): string => {
	const base = dayjs(date);

	const adjusted = isEndOfDay ? base.endOf('day') : base.startOf('day');

	return dayjs.utc(adjusted.format('YYYY-MM-DDTHH:mm:ss')).toISOString();
};

const formatRelativeTime = (date: string): string => {
	const now = dayjs();
	const inputDate = dayjs(date);

	const diffInSeconds = now.diff(inputDate, 'second');
	const diffInMinutes = now.diff(inputDate, 'minute');
	const diffInHours = now.diff(inputDate, 'hour');
	const diffInDays = now.diff(inputDate, 'day');
	const diffInWeeks = now.diff(inputDate, 'week');
	const diffInMonths = now.diff(inputDate, 'month');
	const diffInYears = now.diff(inputDate, 'year');

	if (diffInSeconds < 60) return 'just now';
	if (diffInMinutes < 60)
		return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
	if (diffInHours < 24)
		return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
	if (diffInDays === 1) return 'yesterday';
	if (diffInDays < 7)
		return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
	if (diffInWeeks === 1) return 'last week';
	if (diffInWeeks < 4)
		return `${diffInWeeks} week${diffInWeeks > 1 ? 's' : ''} ago`;
	if (diffInMonths === 1) return 'last month';
	if (diffInMonths < 12)
		return `${diffInMonths} month${diffInMonths > 1 ? 's' : ''} ago`;
	if (diffInYears === 1) return 'last year';

	return formatDay(date, '', 'MM/DD/YYYY, h:mm A');
};

const isWithin365Days = (dates: CalendarValue): boolean => {
	const startDate = dayjs(dates.startDate);
	const endDate = dayjs(dates.endDate);
	return Math.abs(startDate.diff(endDate, 'day')) <= 365;
};

const isDateRangeNotInFuture = (dates: CalendarValue): boolean => {
	const today = dayjs().startOf('day');
	const startDate = dayjs(dates.startDate).startOf('day');
	const endDate = dayjs(dates.endDate).startOf('day');

	return !startDate.isAfter(today) && !endDate.isAfter(today);
};

dayjs.extend(duration);

const formatDurationFromString = (durationStr: string): string => {
	const [hours, minutes, seconds] = durationStr.split(':').map(Number);
	const totalSeconds = hours * 3600 + minutes * 60 + seconds;
	const dur = dayjs.duration(totalSeconds, 'seconds');

	const hrs = dur.hours();
	const mins = dur.minutes();
	const secs = dur.seconds();

	const parts: string[] = [];
	if (hrs > 0) {
		parts.push(`${hrs}h`);
	}
	if (mins > 0) {
		parts.push(`${mins}m`);
	}
	if (secs > 0 || parts.length === 0) {
		parts.push(`${secs}s`);
	}

	return parts.join(' ');
};

const buildCalendarValue = (
	startDate: string | undefined,
	endDate: string | undefined,
): CalendarValue | undefined =>
	startDate && endDate
		? { startDate: new Date(startDate), endDate: new Date(endDate) }
		: undefined;

export {
	formatDay,
	formatRelativeTime,
	formatCalendarDate,
	isWithin365Days,
	isDateRangeNotInFuture,
	formatDurationFromString,
	buildCalendarValue,
};
