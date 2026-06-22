/**
 * Convert markdown to plain, speakable text. Used before sending an assistant
 * reply to text-to-speech so the voice doesn't literally read out syntax like
 * "asterisk asterisk event name asterisk asterisk".
 *
 * This is intentionally lightweight (no parser dependency) — it strips the
 * markdown the assistant actually produces: bold/italic, inline code, code
 * fences, headings, list markers, blockquotes, links and images.
 */
export function stripMarkdown(input) {
  if (!input || typeof input !== "string") return ""

  let text = input

  // Fenced code blocks ```...``` -> keep the inner text only.
  text = text.replace(/```[a-zA-Z0-9]*\n?([\s\S]*?)```/g, "$1")

  // Images ![alt](url) -> alt
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
  // Links [text](url) -> text
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")

  // Bold/italic/strikethrough: **x** __x__ *x* _x_ ~~x~~ -> x
  text = text.replace(/(\*\*\*|\*\*|\*|___|__|_|~~)(.*?)\1/g, "$2")

  // Inline code `x` -> x
  text = text.replace(/`([^`]+)`/g, "$1")

  // Process line-level syntax.
  text = text
    .split("\n")
    .map((line) =>
      line
        // Headings: "## Title" -> "Title"
        .replace(/^\s{0,3}#{1,6}\s+/, "")
        // Blockquotes: "> quote" -> "quote"
        .replace(/^\s{0,3}>\s?/, "")
        // Bullet list markers: "- item" / "* item" / "+ item" -> "item"
        .replace(/^\s*[-*+]\s+/, "")
        // Numbered list markers: "1. item" -> "item"
        .replace(/^\s*\d+\.\s+/, "")
    )
    .join("\n")

  // Collapse 3+ newlines and trailing spaces for cleaner speech pacing.
  text = text.replace(/\n{3,}/g, "\n\n").replace(/[ \t]+\n/g, "\n")

  return text.trim()
}
