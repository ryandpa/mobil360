export function stripTags(input: string): string {
  if (!input) return "";
  return input.replace(/<\/?[^>]+(>|$)/g, "").trim();
}
