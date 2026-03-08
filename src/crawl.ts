import { JSDOM } from "jsdom";

export type ExtractedPageData = {
  url: string;
  heading: string;
  first_paragraph: string;
  outgoing_links: string[];
  images: string[];
};

export function normalizeURL(url: string): string {
  const u = new URL(url);

  let normalized = `${u.hostname}${u.pathname}`;

  if (normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }

  return normalized;
}

export function getURLsFromHTML(html: string, baseURL: string): string[] {
  const urls: string[] = [];

  const dom = new JSDOM(html);
  const anchors = dom.window.document.querySelectorAll("a");

  for (const a of anchors) {
    const href = a.getAttribute("href");

    if (!href) continue;

    try {
      const url = new URL(href, baseURL);
      urls.push(url.href);
    } catch {
      console.error(`Invalid URL: ${href}`);
    }
  }

  return urls;
}

function getHeadingFromHTML(html: string): string {
  const dom = new JSDOM(html);
  const h1 = dom.window.document.querySelector("h1");
  return h1?.textContent?.trim() ?? "";
}

function getFirstParagraphFromHTML(html: string): string {
  const dom = new JSDOM(html);
  const p = dom.window.document.querySelector("p");
  return p?.textContent?.trim() ?? "";
}

function getImagesFromHTML(html: string, baseURL: string): string[] {
  const dom = new JSDOM(html);
  const images = dom.window.document.querySelectorAll("img");

  const results: string[] = [];

  for (const img of images) {
    const src = img.getAttribute("src");
    if (!src) continue;

    try {
      const url = new URL(src, baseURL);
      results.push(url.href);
    } catch {
      console.error(`Invalid image URL: ${src}`);
    }
  }

  return results;
}

export function extractPageData(
  html: string,
  pageURL: string
): ExtractedPageData {
  return {
    url: pageURL,
    heading: getHeadingFromHTML(html),
    first_paragraph: getFirstParagraphFromHTML(html),
    outgoing_links: getURLsFromHTML(html, pageURL),
    images: getImagesFromHTML(html, pageURL),
  };
}