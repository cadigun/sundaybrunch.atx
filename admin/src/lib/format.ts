export const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

export const getEventStatus = (
  startTime?: string | null,
  endTime?: string | null,
) => {
  const now = Date.now();
  const end = endTime ? Date.parse(endTime) : NaN;
  if (!Number.isNaN(end) && end <= now) return "Closed";

  const start = startTime ? Date.parse(startTime) : NaN;
  if (!Number.isNaN(start) && start > now) return "Scheduled";
  return "Open";
};

export const promptTemplate = (prompt: string | { template: string }) =>
  typeof prompt === "string" ? prompt : prompt.template;
