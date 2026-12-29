import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { openExternal } from "@/infrastructure/tauri/openExternal";

/**
 * Renders untrusted text. Raw HTML is not rendered, images are not fetched
 * (they can track the reader), and links never navigate the app window.
 */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown text-sm break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ href, children }) => (
            <button
              type="button"
              title={href}
              className="underline underline-offset-2"
              onClick={() => void openExternal(href ?? "")}
            >
              {children}
            </button>
          ),
          img: ({ alt, src }) => (
            <button
              type="button"
              title={String(src)}
              className="underline underline-offset-2"
              onClick={() => void openExternal(String(src ?? ""))}
            >
              Image: {alt || "open in browser"}
            </button>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
