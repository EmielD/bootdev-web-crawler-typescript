import { crawlSiteAsync } from "./concurrentCrawler.js";
import { printReport, writeJSONReport } from "./report.js";

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error("Usage: crawler <baseURL> [maxConcurrency] [maxPages]");
    process.exit(1);
  }

  const baseURL = args[0];
  const maxConcurrency = Number(args[1]) || 5;
  const maxPages = Number(args[2]) || 50;

  console.log(`Starting crawl: ${baseURL}`);
  console.log(`Concurrency: ${maxConcurrency}`);
  console.log(`Max pages: ${maxPages}`);

  const pages = await crawlSiteAsync(baseURL, maxConcurrency, maxPages);

  printReport(pages, baseURL);
  writeJSONReport(pages, "report.json");
}

main();