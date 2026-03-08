import * as fs from "fs";
import * as path from "path";

import { ExtractedPageData } from "./crawl.js";

export function printReport(pages: Record<string, any>, baseURL: string) {
  console.log("=============================");
  console.log(`REPORT for ${baseURL}`);
  console.log("=============================");

  const urls = Object.keys(pages);

  if (urls.length === 0) {
    console.log("No pages crawled.");
    return;
  }

  console.log(`First page record: ${pages[urls[0]].url}`);
  console.log("");

  for (const url of urls) {
    const page = pages[url];

    console.log(`URL: ${page.url}`);
    console.log(`Heading: ${page.heading}`);
    console.log(`First paragraph: ${page.first_paragraph}`);
    console.log(`Outgoing links: ${page.outgoing_links.length}`);
    console.log(`Images: ${page.images.length}`);
    console.log("");
  }
}

export function writeJSONReport(
  pageData: Record<string, ExtractedPageData>,
  filename = "report.json",
): void {
  // convert object -> array and sort by url
  const sorted = Object.values(pageData).sort((a, b) =>
    a.url.localeCompare(b.url)
  );

  // serialize with pretty formatting
  const json = JSON.stringify(sorted, null, 2);

  // resolve file path
  const filePath = path.resolve(process.cwd(), filename);

  // write file
  fs.writeFileSync(filePath, json);

  console.log(`JSON report written to ${filePath}`);
}