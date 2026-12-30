import { timeAgo } from "./timeAgo";

/** "3 hours ago", with the exact moment on hover. */
export function RelativeTime({ value }: { value: string }) {
  return (
    <time dateTime={value} title={new Date(value).toLocaleString()}>
      {timeAgo(value)}
    </time>
  );
}
