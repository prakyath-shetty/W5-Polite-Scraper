const fs = require("fs/promises");
const path = require("path");
const cheerio = require("cheerio");

const BASE_URL = "https://books.toscrape.com/";
const CACHE_DIR = path.join(__dirname, "..", "cache");
const URLS_FILE = path.join(CACHE_DIR, "catalogue-pages.json");
const RAW_OUTPUT = path.join(CACHE_DIR, "raw-books.json");

const USER_AGENT = "W5-Polite-Scraper/1.0 (educational project)";
const TIMEOUT_MS = 10000;
const DELAY_MS = 600;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
      throw new Error(`Unexpected HTTP status ${response.status}`);
    }

    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

function getCacheFile(index) {
  return path.join(
    CACHE_DIR,
    `detail-page-${String(index + 1).padStart(3, "0")}.html`
  );
}

function extractRecord(html, productUrl, sourcePage) {
  const $ = cheerio.load(html);

  const productMain = $(".product_main");

  const title = productMain.find("h1").first().text().trim();

  const priceText = productMain
    .find(".price_color")
    .first()
    .text()
    .trim();

  const availabilityText = productMain
    .find(".availability")
    .first()
    .text()
    .replace(/\s+/g, " ")
    .trim();

  const ratingElement = productMain.find(".star-rating").first();

  const ratingClass = ratingElement.attr("class") || "";

  const ratingText =
    ratingClass
      .split(/\s+/)
      .find((className) =>
        ["One", "Two", "Three", "Four", "Five"].includes(className)
      ) || null;

  const descriptionElement = $("#product_description")
    .next("p")
    .first();

  const description = descriptionElement.length
    ? descriptionElement.text().trim() || null
    : null;

  return {
    title,
    product_url: productUrl,
    price_text: priceText,
    availability_text: availabilityText,
    rating_text: ratingText,
    description,
    source_page: sourcePage,
    fetched_at: new Date().toISOString(),
  };
}

async function main() {
  await fs.mkdir(CACHE_DIR, { recursive: true });

  const productUrls = JSON.parse(
    await fs.readFile(URLS_FILE, "utf8")
  );

  if (productUrls.length !== 60) {
    throw new Error(
      `Expected 60 product URLs, found ${productUrls.length}`
    );
  }

  const records = [];
  let detailPages = 0;
  let cacheHits = 0;
  let realRequests = 0;

  for (let i = 0; i < productUrls.length; i++) {
    const productUrl = productUrls[i];

    const pageNumber = Math.floor(i / 20) + 1;

    const sourcePage = new URL(
      `catalogue/page-${pageNumber}.html`,
      BASE_URL
    ).href;

    const cacheFile = getCacheFile(i);

    let html;

    try {
      html = await fs.readFile(cacheFile, "utf8");
      cacheHits++;

      console.log(
        `[${i + 1}/60] Cache hit`
      );
    } catch {
      if (realRequests > 0) {
        await sleep(DELAY_MS);
      }

      console.log(
        `[${i + 1}/60] Fetching ${productUrl}`
      );

      html = await fetchWithTimeout(productUrl);

      await fs.writeFile(cacheFile, html, "utf8");

      realRequests++;
    }

    const record = extractRecord(
      html,
      productUrl,
      sourcePage
    );

    records.push(record);

    detailPages++;
  }

  await fs.writeFile(
    RAW_OUTPUT,
    JSON.stringify(records, null, 2),
    "utf8"
  );

  console.log("\n--- Stage 3 checkpoint ---");

  console.log("First raw record:");
  console.log(JSON.stringify(records[0], null, 2));

  console.log(`detail_pages=${detailPages}`);
  console.log(`cache_hits=${cacheHits}`);
  console.log(`real_requests=${realRequests}`);

  console.log(`\nSaved raw records to ${RAW_OUTPUT}`);
}

main().catch((error) => {
  console.error("Extraction failed:", error.message);
  process.exitCode = 1;
});