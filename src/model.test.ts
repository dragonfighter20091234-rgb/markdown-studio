// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { exportHtml, renderMarkdown, wordCount } from "./model";

describe("Markdown rendering and export", () => {
  it("renders GitHub-style tables and headings", () => {
    expect(renderMarkdown("# Notes\n\n| Name | State |\n| --- | --- |\n| Draft | Ready |"))
      .toContain("<table>");
  });

  it("sanitizes active HTML from source text", () => {
    const html = renderMarkdown('<img src="x" onerror="alert(1)">\n\n<script>alert(1)</script>');
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<script>");
  });

  it("exports a complete standalone document with an escaped title", () => {
    const html = exportHtml({ id: "1", title: "Notes <draft>", markdown: "# Hello", updatedAt: "2026-01-01" });
    expect(html).toContain("<title>Notes &lt;draft&gt;</title>");
    expect(html).toContain("<h1>Hello</h1>");
  });
});

describe("word count", () => {
  it("counts whitespace-separated words and handles empty input", () => {
    expect(wordCount("  One   small\nstep ")).toBe(3);
    expect(wordCount(" \n ")).toBe(0);
  });
});
