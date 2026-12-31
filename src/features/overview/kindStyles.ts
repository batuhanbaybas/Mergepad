import { AtSign, Eye, FilePenLine } from "lucide-react";
import type { Kind } from "./items";

export const kindStyles: Record<
  Kind,
  {
    label: string;
    /** Heading of the filter that counts them. */
    title: string;
    icon: typeof Eye;
    tone: string;
  }
> = {
  reviewRequested: {
    label: "Review requested",
    title: "Reviews to do",
    icon: Eye,
    tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  changesRequested: {
    label: "Changes requested",
    title: "Changes to make",
    icon: FilePenLine,
    tone: "bg-red-500/15 text-red-700 dark:text-red-300",
  },
  mention: {
    label: "Mention",
    title: "Unread mentions",
    icon: AtSign,
    tone: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
};
