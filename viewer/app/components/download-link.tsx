import { useState } from "react";

export function DownloadLink({
  href,
  filename,
  className,
  children,
}: {
  href: string;
  filename: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(false);

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch(href);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  }

  return (
    <a
      href={href}
      download={filename}
      onClick={onClick}
      className={className}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <span
          role="status"
          aria-label="loading"
          className="inline-block w-3 h-3 border-[1.5px] border-current border-t-transparent rounded-full animate-spin align-[-1px]"
        />
      ) : (
        children
      )}
    </a>
  );
}
