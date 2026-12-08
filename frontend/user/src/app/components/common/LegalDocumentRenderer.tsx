import React from "react";

interface LegalDocumentRendererProps {
  content: string;
  compact?: boolean;
  showToc?: boolean;
}

interface TocItem {
  id: string;
  title: string;
}

type Block =
  | { type: "h2"; id: string; text: string }
  | { type: "h3"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "callout"; label?: string; text: string }
  | { type: "kv-list"; items: Array<{ label: string; value: string }> }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "hr" };

const HTML_TAG_REGEX = /<\/?(h[1-6]|p|ul|ol|li|div|section|blockquote|table|br)\b/i;

function slugifyHeading(text: string, index: number): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned ? `sec-${index + 1}-${cleaned}` : `sec-${index + 1}`;
}

/**
 * Renders inline formatting cleanly:
 * - **bold** and __bold__
 * - [label](url) markdown links
 * - Auto-linked https:// URLs, email addresses, and +91 phone numbers
 */
function renderInlineText(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|__[^_]+__|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s),]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{10})/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inl-${keyCounter++}`;

    if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={key} className="font-semibold text-[#0F172A]">
          {renderInlineText(inner)}
        </strong>
      );
    } else if (token.startsWith("[") && token.includes("](") && token.endsWith(")")) {
      const splitIdx = token.indexOf("](");
      const label = token.slice(1, splitIdx);
      const href = token.slice(splitIdx + 2, -1);
      nodes.push(
        <a
          key={key}
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
          className="font-medium text-[#4A7B5B] underline decoration-[#4A7B5B]/35 underline-offset-2 hover:text-[#355c43] hover:decoration-[#355c43] transition-colors"
        >
          {label}
        </a>
      );
    } else if (/^https?:\/\//i.test(token)) {
      const cleanUrl = token.replace(/[.,;:]+$/, "");
      const trailing = token.slice(cleanUrl.length);
      nodes.push(
        <React.Fragment key={key}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#4A7B5B] underline decoration-[#4A7B5B]/35 underline-offset-2 hover:text-[#355c43] hover:decoration-[#355c43] break-all transition-colors"
          >
            {cleanUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    } else if (token.includes("@") && !token.startsWith("+")) {
      nodes.push(
        <a
          key={key}
          href={`mailto:${token}`}
          className="font-medium text-[#4A7B5B] underline decoration-[#4A7B5B]/35 underline-offset-2 hover:text-[#355c43] hover:decoration-[#355c43] break-all transition-colors"
        >
          {token}
        </a>
      );
    } else if (token.startsWith("+91")) {
      const telDigits = token.replace(/[^\d+]/g, "");
      nodes.push(
        <a
          key={key}
          href={`tel:${telDigits}`}
          className="font-medium text-[#4A7B5B] hover:underline transition-colors"
        >
          {token}
        </a>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

const KV_LINE_REGEX = /^\*\*([^*]{2,60})\*\*\s*:\s*(.+)$/;
const CALLOUT_PREFIX_REGEX =
  /^(?:\*\*|__)?(Entity Confirmation Note|Important Note|Important|Disclaimer|Advisory Notice|Note)\s*:\s*(?:\*\*|__)?\s*(.+)$/i;
const ADVISORY_NEGATIVE_REGEX = /^(We are \*\*NOT\*\*|We do NOT\b)/;

function isUnorderedBullet(line: string): boolean {
  return /^[-*•]\s+/.test(line);
}

function isOrderedBullet(line: string): boolean {
  return /^\d+[.)]\s+/.test(line);
}

function parseMarkdownBlocks(raw: string): { blocks: Block[]; toc: TocItem[] } {
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  const lines = normalized.split("\n");
  const blocks: Block[] = [];
  const toc: TocItem[] = [];

  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Major heading (## or #)
    if (/^#{1,2}\s+/.test(trimmed)) {
      const headingText = trimmed.replace(/^#{1,2}\s+/, "").trim();
      const id = slugifyHeading(headingText, toc.length);
      toc.push({ id, title: headingText });
      blocks.push({ type: "h2", id, text: headingText });
      i++;
      continue;
    }

    // Subsection heading (### or ####)
    if (/^#{3,6}\s+/.test(trimmed)) {
      const subText = trimmed.replace(/^#{3,6}\s+/, "").trim();
      blocks.push({ type: "h3", text: subText });
      i++;
      continue;
    }

    // Markdown blockquote (> ...) -> Highlighted callout box
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const joined = quoteLines.join(" ").trim();
      const labelMatch = joined.match(CALLOUT_PREFIX_REGEX);
      if (labelMatch) {
        blocks.push({
          type: "callout",
          label: labelMatch[1],
          text: labelMatch[2].trim(),
        });
      } else {
        blocks.push({ type: "callout", text: joined });
      }
      continue;
    }

    // Key-Value metadata group (**Entity Name**: ... across consecutive lines)
    if (KV_LINE_REGEX.test(trimmed)) {
      const kvItems: Array<{ label: string; value: string }> = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        const m = current.match(KV_LINE_REGEX);
        if (!m) break;
        kvItems.push({ label: m[1].trim(), value: m[2].trim() });
        i++;
      }
      blocks.push({ type: "kv-list", items: kvItems });
      continue;
    }

    // Unordered list
    if (isUnorderedBullet(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        if (!current) {
          if (i + 1 < lines.length && isUnorderedBullet(lines[i + 1].trim())) {
            i++;
            continue;
          }
          break;
        }
        if (!isUnorderedBullet(current)) break;
        items.push(current.replace(/^[-*•]\s+/, "").trim());
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (isOrderedBullet(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        if (!current) {
          if (i + 1 < lines.length && isOrderedBullet(lines[i + 1].trim())) {
            i++;
            continue;
          }
          break;
        }
        if (!isOrderedBullet(current)) break;
        items.push(current.replace(/^\d+[.)]\s+/, "").trim());
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph (join soft-wrapped lines until blank line or structural block)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i].trim();
      if (
        !current ||
        /^#{1,6}\s+/.test(current) ||
        current.startsWith(">") ||
        isUnorderedBullet(current) ||
        isOrderedBullet(current) ||
        KV_LINE_REGEX.test(current)
      ) {
        break;
      }
      paraLines.push(current);
      i++;
    }

    const paragraphText = paraLines.join(" ").trim();
    if (!paragraphText) continue;

    const calloutMatch = paragraphText.match(CALLOUT_PREFIX_REGEX);
    if (calloutMatch) {
      blocks.push({
        type: "callout",
        label: calloutMatch[1],
        text: calloutMatch[2].trim(),
      });
    } else if (ADVISORY_NEGATIVE_REGEX.test(paragraphText)) {
      blocks.push({
        type: "callout",
        label: "Important Notice",
        text: paragraphText,
      });
    } else {
      blocks.push({ type: "paragraph", text: paragraphText });
    }
  }

  return { blocks, toc };
}

export default function LegalDocumentRenderer({
  content,
  compact = false,
  showToc = true,
}: LegalDocumentRendererProps) {
  const safeContent = (content || "").trim();
  const isHtml = HTML_TAG_REGEX.test(safeContent);

  if (isHtml) {
    return (
      <div
        className={`legal-document-prose ${compact ? "legal-document-prose--compact" : ""}`}
        dangerouslySetInnerHTML={{ __html: safeContent }}
      />
    );
  }

  const { blocks, toc } = parseMarkdownBlocks(safeContent);

  return (
    <div className={compact ? "text-[14px] leading-[1.7] text-[#334155]" : "text-[15.5px] leading-[1.8] text-[#334155]"}>
      {/* Clean 2-column Table of Contents card */}
      {showToc && toc.length >= 2 && (
        <nav
          aria-label="Document sections"
          className="mb-8 rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-4 sm:p-5"
        >
          <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Quick Section Index
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            {toc.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  const target = document.getElementById(item.id);
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                className="group flex items-baseline gap-2 text-[13.5px] font-medium text-[#334155] hover:text-[#4A7B5B] transition-colors py-0.5"
              >
                <span className="truncate group-hover:underline underline-offset-2">
                  {item.title}
                </span>
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* Structured Legal Sections */}
      <div className="space-y-4">
        {blocks.map((block, idx) => {
          switch (block.type) {
            case "h2":
              return (
                <h2
                  key={idx}
                  id={block.id}
                  className={`${
                    compact ? "mt-7 text-[17px] sm:text-[18px]" : "mt-9 first:mt-0 text-[20px] sm:text-[22px]"
                  } scroll-mt-28 border-b border-slate-200 pb-2.5 mb-4 font-bold tracking-tight text-[#0F172A]`}
                >
                  {block.text}
                </h2>
              );

            case "h3":
              return (
                <h3
                  key={idx}
                  className={`${
                    compact ? "mt-5 text-[15px]" : "mt-6 text-[16.5px] sm:text-[17.5px]"
                  } mb-2 font-bold text-[#1E293B]`}
                >
                  {block.text}
                </h3>
              );

            case "paragraph":
              return (
                <p key={idx} className="text-[#334155]">
                  {renderInlineText(block.text)}
                </p>
              );

            case "callout":
              return (
                <div
                  key={idx}
                  className="my-5 rounded-xl border border-amber-200/90 border-l-4 border-l-amber-500 bg-[#FFFBEB]/85 px-4 sm:px-5 py-3.5 sm:py-4 text-[14px] sm:text-[14.5px] leading-[1.7] text-[#78350F]"
                >
                  {block.label && (
                    <span className="font-bold text-[#78350F]">{block.label}: </span>
                  )}
                  <span>{renderInlineText(block.text)}</span>
                </div>
              );

            case "kv-list":
              return (
                <div
                  key={idx}
                  className="my-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 sm:px-5 py-3.5"
                >
                  {block.items.map((item, kIdx) => (
                    <div key={kIdx} className="text-[14.5px] sm:text-[15px] leading-relaxed text-[#334155]">
                      <span className="font-semibold text-[#0F172A]">{item.label}: </span>
                      <span>{renderInlineText(item.value)}</span>
                    </div>
                  ))}
                </div>
              );

            case "ul":
              return (
                <ul
                  key={idx}
                  className="my-4 list-disc pl-5 sm:pl-6 space-y-2.5 text-[#334155] marker:text-[#4A7B5B]"
                >
                  {block.items.map((item, liIdx) => (
                    <li key={liIdx} className="pl-1">
                      {renderInlineText(item)}
                    </li>
                  ))}
                </ul>
              );

            case "ol":
              return (
                <ol
                  key={idx}
                  className="my-4 list-decimal pl-5 sm:pl-6 space-y-2.5 text-[#334155] marker:font-semibold marker:text-[#0F172A]"
                >
                  {block.items.map((item, liIdx) => (
                    <li key={liIdx} className="pl-1">
                      {renderInlineText(item)}
                    </li>
                  ))}
                </ol>
              );

            case "hr":
              return <hr key={idx} className="my-6 border-slate-200" />;

            default:
              return null;
          }
        })}
      </div>
    </div>
  );
}
