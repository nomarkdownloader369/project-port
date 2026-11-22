import { describe, expect, it } from "vitest";
import { parseEmbed } from "@/lib/embed";
describe("embed parsing", () => {
  it("extracts only the player source and decodes query strings", () => {
    expect(parseEmbed('<iframe src="https://player.example.com/embed/123?a=1&amp;b=2" sandbox="allow-scripts" onload="alert(1)"></iframe>').url).toBe("https://player.example.com/embed/123?a=1&b=2");
  });
  it("accepts a public HTTPS URL", () => expect(parseEmbed("https://player.example.com/embed/123").error).toBe(""));
  it.each(["javascript:alert(1)", "http://player.example.com", "https://user:pass@example.com", "https://127.0.0.1", "https://localhost", '<script>alert(1)</script>', '<iframe src="javascript:alert(1)"></iframe>', '<iframe src="https://example.com"></iframe><iframe src="https://example.com"></iframe>'])("rejects unsafe input %s", input => expect(parseEmbed(input).url).toBe(""));
});