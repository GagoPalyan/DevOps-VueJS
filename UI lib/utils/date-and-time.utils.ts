import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import utc from "dayjs/plugin/utc";

dayjs.extend(relativeTime);
dayjs.extend(utc);

const formatDay = (
  date: string | Date | dayjs.Dayjs,
  currentFormat: string = "D MMM YYYY",
  requiredFormat: string = "D MMM",
): string => {
  try {
    return dayjs(date, currentFormat).format(requiredFormat);
  } catch (error) {
    return "Invalid Date";
  }
};

const formatRelativeTime = (date: string): string => {
  const now = dayjs();
  const inputDate = dayjs(date);

  const diffInSeconds = now.diff(inputDate, "second");
  const diffInMinutes = now.diff(inputDate, "minute");
  const diffInHours = now.diff(inputDate, "hour");
  const diffInDays = now.diff(inputDate, "day");
  const diffInWeeks = now.diff(inputDate, "week");
  const diffInMonths = now.diff(inputDate, "month");
  const diffInYears = now.diff(inputDate, "year");

  if (diffInSeconds < 60) return "just now";
  if (diffInMinutes < 60)
    return `${diffInMinutes} minute${diffInMinutes > 1 ? "s" : ""} ago`;
  if (diffInHours < 24)
    return `${diffInHours} hour${diffInHours > 1 ? "s" : ""} ago`;
  if (diffInDays === 1) return "yesterday";
  if (diffInDays < 7)
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  if (diffInWeeks === 1) return "last week";
  if (diffInWeeks < 4)
    return `${diffInWeeks} week${diffInWeeks > 1 ? "s" : ""} ago`;
  if (diffInMonths === 1) return "last month";
  if (diffInMonths < 12)
    return `${diffInMonths} month${diffInMonths > 1 ? "s" : ""} ago`;
  if (diffInYears === 1) return "last year";

  return formatDay(date, "", "MM/DD/YYYY, h:mm A");
};

const formatRange = (dates: Date[] | undefined): string => {
  if (dates?.length !== 2) {
    return "";
  }

  const [start, end] = dates;
  const startDay = dayjs(start);

  if (!end) {
    return startDay.format("MMM D");
  }

  const endDay = dayjs(end);

  if (startDay.year() !== endDay.year()) {
    return `${startDay.format("MMM D, YYYY")} - ${endDay.format("MMM D, YYYY")}`;
  }

  if (startDay.month() !== endDay.month()) {
    return `${startDay.format("MMM D")} - ${endDay.format("MMM D, YYYY")}`;
  }

  return `${startDay.format("MMM D")} - ${endDay.format("D, YYYY")}`;
};

export { formatDay, formatRelativeTime, formatRange };
