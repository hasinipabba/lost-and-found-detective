interface ListingText {
  title: string;
  brand: string;
  color: string;
  public_description: string;
}

export function redactClueText(value: string, clues: readonly string[]): string {
  return clues.reduce((result, clue) => {
    if (typeof clue !== "string") return result;
    const phrase = clue.trim();
    if (phrase.length < 3 || phrase.length > 500) return result;
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return result.replace(new RegExp(escaped, "giu"), "[private detail removed]");
  }, value);
}

export function redactPrivateClues(text: ListingText, clues: readonly string[]): ListingText {
  return {
    title: redactClueText(text.title, clues),
    brand: redactClueText(text.brand, clues),
    color: redactClueText(text.color, clues),
    public_description: redactClueText(text.public_description, clues),
  };
}

