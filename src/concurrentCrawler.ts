import pLimit from "p-limit";
import { getURLsFromHTML, normalizeURL, extractPageData, ExtractedPageData } from "./crawl.js";

export class ConcurrentCrawler {
  baseURL: string;
  pages: Record<string, ExtractedPageData>;
  limit: ReturnType<typeof pLimit>;

  maxPages: number;
  shouldStop: boolean;
  allTasks: Set<Promise<void>>;

  constructor(baseURL: string, maxConcurrency: number, maxPages: number) {
    this.baseURL = baseURL;
    this.pages = {};
    this.limit = pLimit(maxConcurrency);

    this.maxPages = maxPages;
    this.shouldStop = false;
    this.allTasks = new Set();
  }

  private addPageVisit(normalizedURL: string): boolean {
    if (this.shouldStop) return false;

    if (this.pages[normalizedURL]) {
      return false;
    }

    if (Object.keys(this.pages).length >= this.maxPages) {
      this.shouldStop = true;
      console.log("Reached maximum number of pages to crawl.");
      return false;
    }

    // reserve the page immediately to prevent duplicate crawls
    this.pages[normalizedURL] = {} as ExtractedPageData;

    return true;
  }

private async crawlPage(currentURL: string): Promise<void> {
  if (this.shouldStop) return;

  const base = new URL(this.baseURL);
  const current = new URL(currentURL);

  if (base.hostname !== current.hostname) return;

  const normalizedURL = normalizeURL(currentURL);

  if (!this.addPageVisit(normalizedURL)) return;

  const html = await this.getHTML(currentURL);
  if (!html) return;

  const data = extractPageData(html, currentURL);

  // store page data
  this.pages[normalizedURL] = data;

  const crawlPromises: Promise<void>[] = [];

  for (const nextURL of data.outgoing_links) {
    const absoluteURL = new URL(nextURL, currentURL).href;

    const task = this.crawlPage(absoluteURL);

    this.allTasks.add(task);
    crawlPromises.push(task);

    task.finally(() => {
      this.allTasks.delete(task);
    });
  }

  await Promise.all(crawlPromises);
}

  async crawl(): Promise<Record<string, ExtractedPageData>> {
    const firstTask = this.limit(() => this.crawlPage(this.baseURL));

    this.allTasks.add(firstTask);

    firstTask.finally(() => {
      this.allTasks.delete(firstTask);
    });

    while (this.allTasks.size > 0) {
      await Promise.all(Array.from(this.allTasks));
    }

    return this.pages;
  }

  private async getHTML(currentURL: string): Promise<string> {
    return await this.limit(async () => {
      try {
        const res = await fetch(currentURL, {
          headers: {
            "User-Agent": "BootCrawler/1.0",
          },
        });

        if (res.status >= 400) {
          console.error(`Error: status ${res.status} for ${currentURL}`);
          return "";
        }

        const contentType = res.headers.get("content-type");

        if (!contentType || !contentType.includes("text/html")) {
          console.error(`Error: non-html response for ${currentURL}`);
          return "";
        }

        return await res.text();
      } catch (err) {
        console.error(`Fetch error for ${currentURL}`, err);
        return "";
      }
    });
  }
}

export async function crawlSiteAsync(
  baseURL: string,
  maxConcurrency: number,
  maxPages: number
): Promise<Record<string, ExtractedPageData>> {
  const crawler = new ConcurrentCrawler(baseURL, maxConcurrency, maxPages);
  return await crawler.crawl();
}