import { describe, it, expect } from "vitest";
import { extractPageData, getFirstParagraphFromHTML, getImagesFromHTML, getURLsFromHTML, normalizeURL } from "./crawl.js";

describe("normalizeURL", () => {
  it("removes https protocol", () => {
    const input = "https://example.com";
    const actual = normalizeURL(input);
    const expected = "example.com";

    expect(actual).toBe(expected);
  });

  it("removes http protocol", () => {
    const input = "http://example.com";
    const actual = normalizeURL(input);
    const expected = "example.com";

    expect(actual).toBe(expected);
  });

  it("removes trailing slash", () => {
    const input = "https://example.com/";
    const actual = normalizeURL(input);
    const expected = "example.com";

    expect(actual).toBe(expected);
  });

  it("keeps path but removes trailing slash", () => {
    const input = "https://example.com/path/";
    const actual = normalizeURL(input);
    const expected = "example.com/path";

    expect(actual).toBe(expected);
  });

  it("normalizes uppercase domains", () => {
    const input = "https://EXAMPLE.com/Path/";
    const actual = normalizeURL(input);
    const expected = "example.com/Path";

    expect(actual).toBe(expected);
  });
});

describe("getFirstParagraphFromHTML", () => {
  it("returns the text of a single paragraph", () => {
    const html = "<p>Hello world</p>";
    const result = getFirstParagraphFromHTML(html);
    expect(result).toBe("Hello world");
  });

  it("returns the first paragraph when multiple exist", () => {
    const html = `
      <p>First paragraph</p>
      <p>Second paragraph</p>
    `;
    const result = getFirstParagraphFromHTML(html);
    expect(result).toBe("First paragraph");
  });

  it("returns empty string if no paragraph exists", () => {
    const html = "<div>No paragraph here</div>";
    const result = getFirstParagraphFromHTML(html);
    expect(result).toBe("");
  });

  it("works when paragraph is inside nested elements", () => {
    const html = `
      <div>
        <section>
          <p>Nested paragraph</p>
        </section>
      </div>
    `;
    const result = getFirstParagraphFromHTML(html);
    expect(result).toBe("Nested paragraph");
  });

  it("ignores HTML tags inside the paragraph", () => {
    const html = "<p>Hello <strong>world</strong></p>";
    const result = getFirstParagraphFromHTML(html);
    expect(result).toBe("Hello world");
  });
});

describe("getURLsFromHTML", () => {
  it("extracts absolute URLs", () => {
    const html = `<a href="https://example.com/page">Link</a>`;
    const urls = getURLsFromHTML(html, "https://base.com");
    expect(urls).toEqual(["https://example.com/page"]);
  });

  it("converts relative URLs to absolute using baseURL", () => {
    const html = `<a href="/about">About</a>`;
    const urls = getURLsFromHTML(html, "https://example.com");
    expect(urls).toEqual(["https://example.com/about"]);
  });

  it("handles multiple links", () => {
    const html = `
      <a href="/one">One</a>
      <a href="/two">Two</a>
    `;
    const urls = getURLsFromHTML(html, "https://example.com");
    expect(urls).toEqual([
      "https://example.com/one",
      "https://example.com/two",
    ]);
  });

  it("ignores anchor tags without href", () => {
    const html = `
      <a>Missing href</a>
      <a href="/valid">Valid</a>
    `;
    const urls = getURLsFromHTML(html, "https://example.com");
    expect(urls).toEqual(["https://example.com/valid"]);
  });

  it("returns empty array if no links exist", () => {
    const html = `<div>No links here</div>`;
    const urls = getURLsFromHTML(html, "https://example.com");
    expect(urls).toEqual([]);
  });
});

describe("getImagesFromHTML", () => {
  it("extracts absolute image URLs", () => {
    const html = `<img src="https://example.com/image.png" />`;
    const result = getImagesFromHTML(html, "https://base.com");

    expect(result).toEqual(["https://example.com/image.png"]);
  });

  it("converts relative image URLs using baseURL", () => {
    const html = `<img src="/images/pic.jpg" />`;
    const result = getImagesFromHTML(html, "https://example.com");

    expect(result).toEqual(["https://example.com/images/pic.jpg"]);
  });

  it("handles multiple images", () => {
    const html = `
      <img src="/one.png" />
      <img src="/two.png" />
    `;
    const result = getImagesFromHTML(html, "https://example.com");

    expect(result).toEqual([
      "https://example.com/one.png",
      "https://example.com/two.png",
    ]);
  });

  it("ignores img tags without src", () => {
    const html = `
      <img />
      <img src="/valid.png" />
    `;
    const result = getImagesFromHTML(html, "https://example.com");

    expect(result).toEqual(["https://example.com/valid.png"]);
  });

  it("returns empty array if no images exist", () => {
    const html = `<div>No images here</div>`;
    const result = getImagesFromHTML(html, "https://example.com");

    expect(result).toEqual([]);
  });
});

describe("extractPageData", () => {
  it("extracts first paragraph, links, and images", () => {
    const html = `
      <p>Hello world</p>
      <a href="/about">About</a>
      <img src="/logo.png" />
    `;

    const result = extractPageData(html, "https://example.com");

    expect(result).toEqual({
      url: "https://example.com",
      firstParagraph: "Hello world",
      links: ["https://example.com/about"],
      images: ["https://example.com/logo.png"],
    });
  });

  it("handles multiple links and images", () => {
    const html = `
      <p>Start</p>
      <a href="/one">One</a>
      <a href="/two">Two</a>
      <img src="/a.png" />
      <img src="/b.png" />
    `;

    const result = extractPageData(html, "https://example.com");

    expect(result.links).toEqual([
      "https://example.com/one",
      "https://example.com/two",
    ]);

    expect(result.images).toEqual([
      "https://example.com/a.png",
      "https://example.com/b.png",
    ]);
  });

  it("uses the first paragraph when multiple exist", () => {
    const html = `
      <p>First</p>
      <p>Second</p>
    `;

    const result = extractPageData(html, "https://example.com");

    expect(result.firstParagraph).toBe("First");
  });

  it("returns empty arrays when no links or images exist", () => {
    const html = `<p>Only text</p>`;

    const result = extractPageData(html, "https://example.com");

    expect(result.links).toEqual([]);
    expect(result.images).toEqual([]);
  });

  it("returns empty paragraph if none exists", () => {
    const html = `
      <div>No paragraph</div>
      <a href="/test">Test</a>
    `;

    const result = extractPageData(html, "https://example.com");

    expect(result.firstParagraph).toBe("");
    expect(result.links).toEqual(["https://example.com/test"]);
  });
});

