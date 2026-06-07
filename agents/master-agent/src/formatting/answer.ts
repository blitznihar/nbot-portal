const markdownTableSeparator = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function stripInlineMarkdown(value: string) {
  return value
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[-*]\s+/g, "- ")
    .trim();
}

export function normalizeModelAnswer(answer: string) {
  const text = answer
    .trim()
    .replace(/\r\n/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p>/gi, "\n")
    .replace(/<\/?[^>]+>/g, "")
    .replace(/\s*\|\s*\|\s*/g, "\n");

  const lines = text
    .split("\n")
    .flatMap((line) => {
      const trimmed = stripInlineMarkdown(line);
      if (!trimmed || markdownTableSeparator.test(trimmed)) {
        return trimmed ? [] : [""];
      }

      if (!trimmed.includes("|")) {
        return [trimmed];
      }

      const cells = trimmed
        .split("|")
        .map(stripInlineMarkdown)
        .filter(Boolean)
        .filter((cell) => !/^item$/i.test(cell) && !/^details$/i.test(cell));

      if (!cells.length) {
        return [];
      }

      if (cells.length === 1) {
        return [cells[0]];
      }

      const [label, ...details] = cells;
      return [`${label}: ${details.join(" ")}`];
    })
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return stripInlineMarkdown(lines);
}

function hasFormattingArtifacts(answer: string) {
  return /(\*\*|`|<br\s*\/?>|<\/?\w+|\|{2,}|^\s*\|)/im.test(answer);
}

function normalizeSectionBullets(answer: string) {
  const bulletSectionHeaders = new Set(["Pending Requirements:", "Sources:", "Limitations:"]);
  let inBulletSection = false;

  return answer
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();

      if (!trimmed) {
        inBulletSection = false;
        return "";
      }

      if (bulletSectionHeaders.has(trimmed)) {
        inBulletSection = true;
        return trimmed;
      }

      if (!inBulletSection) {
        return trimmed;
      }

      if (/^- /.test(trimmed)) {
        return trimmed;
      }

      if (/^[A-Z][A-Za-z ]+: /.test(trimmed)) {
        inBulletSection = false;
        return trimmed;
      }

      return `- ${trimmed.replace(/^[•*-]\s*/, "")}`;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function selectDisplayAnswer(modelAnswer: string, groundedAnswer: string) {
  const normalized = normalizeSectionBullets(normalizeModelAnswer(modelAnswer));

  if (!normalized) {
    return groundedAnswer;
  }

  if (hasFormattingArtifacts(modelAnswer) || hasFormattingArtifacts(normalized)) {
    return groundedAnswer;
  }

  if (groundedAnswer.includes("\n") && !normalized.includes("\n") && normalized.length > 80) {
    return groundedAnswer;
  }

  return normalized;
}
