import { useState } from "react";

interface Props {
  name: string;
  url: string | null;
}

/** The provider's picture, or the initial when there is none to show. */
export function Avatar({ name, url }: Props) {
  const [failed, setFailed] = useState(false);
  const shape = "size-7 shrink-0 rounded-full border";

  if (url?.startsWith("https://") && !failed) {
    return (
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        className={shape}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${shape} flex items-center justify-center bg-muted text-xs font-semibold uppercase`}
    >
      {name.charAt(0)}
    </span>
  );
}
