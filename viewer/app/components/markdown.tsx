import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function childrenToText(children: ReactNode): string {
  if (children == null || typeof children === "boolean") return "";
  if (typeof children === "string" || typeof children === "number")
    return String(children);
  if (Array.isArray(children)) return children.map(childrenToText).join("");
  if (typeof children === "object" && "props" in children) {
    return childrenToText(
      (children as { props: { children?: ReactNode } }).props.children,
    );
  }
  return "";
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

export function Markdown({ children }: { children: string }) {
  return (
    <article className="prose prose-gray dark:prose-invert max-w-none prose-headings:font-serif prose-headings:font-normal prose-headings:text-ink dark:prose-headings:text-gray-50 prose-a:text-accent dark:prose-a:text-gray-50 prose-a:no-underline hover:prose-a:italic">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children, ...props }) => {
            const id = slugifyHeading(childrenToText(children));
            return (
              <h2 id={id} {...props}>
                {children}
              </h2>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </article>
  );
}
