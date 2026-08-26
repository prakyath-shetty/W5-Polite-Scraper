const fs = require("fs/promises");
const path = require("path");
const cheerio = require("cheerio");

const BASE_URL = "https://books.toscrape.com/";
const CACHE_DIR = path.join(__dirname, "..", "cache");
const PAGE1_CACHE = path.join(CACHE_DIR, "catalogue-page-1.html");
const OUTPUT_FILE = path.join(CACHE_DIR, "catalogue-pages.json");

const USER_AGENT = "W5-Polite-Scraper/1.0 (educational project)";
const TIMEOUT_MS = 10000;

async function fetchWithTimeout(url) {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
      },
      signal: controller.signal,
    });

    if (response.status !== 200) {
      throw new Error(
        `Unexpected HTTP status ${response.status} for ${url}`
      );
    }

    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

async function getPage(pageNumber) {
  const cacheFile = path.join(
    CACHE_DIR,
    `catalogue-page-${pageNumber}.html`
  );

  if (pageNumber === 1) {
    return fs.readFile(PAGE1_CACHE, "utf8");
  }

  try {
    const cached = await fs.readFile(cacheFile, "utf8");
    console.log(`Using cached catalogue page ${pageNumber}.`);
    return cached;
  } catch {
    // Cache does not exist, so fetch it.
  }

  const url = new URL(
    `catalogue/page-${pageNumber}.html`,
    BASE_URL
  );

  console.log(`Fetching catalogue page ${pageNumber}...`);

  const html = await fetchWithTimeout(url.href);

  await fs.writeFile(cacheFile, html, "utf8");

  console.log(
    `Catalogue page ${pageNumber} fetched and cached.`
  );

  return html;
}

function extractBookUrls(html, pageNumber) {
  const $ = cheerio.load(html);
  const urls = [];

  const pageUrl =
    pageNumber === 1
      ? BASE_URL
      : new URL(
          `catalogue/page-${pageNumber}.html`,
          BASE_URL
        ).href;

  $("article.product_pod h3 a").each((_, element) => {
    const href = $(element).attr("href");

    if (href) {
      const absoluteUrl = new URL(href, pageUrl).href;
      urls.push(absoluteUrl);
    }
  });

  return urls;
}

async function main() {
  await fs.mkdir(CACHE_DIR, { recursive: true });

  const allUrls = [];

  for (let page = 1; page <= 3; page++) {
    const html = await getPage(page);

    const urls = extractBookUrls(html, page);

    console.log(
      `Page ${page}: found ${urls.length} book URLs.`
    );

    allUrls.push(...urls);
  }

  const uniqueUrls = [...new Set(allUrls)];

  console.log(`Total discovered URLs: ${allUrls.length}`);
  console.log(`Unique URLs: ${uniqueUrls.length}`);

  if (uniqueUrls.length !== 60) {
    throw new Error(
      `Expected exactly 60 unique book URLs, but found ${uniqueUrls.length}.`
    );
  }

  await fs.writeFile(
    OUTPUT_FILE,
    JSON.stringify(uniqueUrls, null, 2),
    "utf8"
  );

  console.log(
    `Saved ${uniqueUrls.length} URLs to ${OUTPUT_FILE}`
  );
}

main().catch((error) => {
  console.error("Discovery failed:", error.message);
  process.exitCode = 1;
});