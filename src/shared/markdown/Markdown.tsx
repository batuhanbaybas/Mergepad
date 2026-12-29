import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders untrusted text. Raw HTML is not rendered, images are not fetched
 * (they can track the reader), and links are shown but never followed.
 */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown text-sm break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ href, children }) => (
            <span title={href} className="underline underline-offset-2">
              {children}
            </span>
          ),
          img: ({ alt }) => (
            <span className="text-muted-foreground">
              [Image not loaded{alt ? `: ${alt}` : ""}]
            </span>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
