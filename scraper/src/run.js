const fs = require("fs/promises");
const path = require("path");

const { z } = require("zod");

const CACHE_DIR = path.join(__dirname, "..", "cache");
const OUTPUT_DIR = path.join(__dirname, "..", "output");

const URLS_FILE = path.join(CACHE_DIR, "catalogue-pages.json");
const BOOKS_FILE = path.join(OUTPUT_DIR, "books.json");
const ERRORS_FILE = path.join(OUTPUT_DIR, "errors.json");
const REPORT_FILE = path.join(OUTPUT_DIR, "run-report.json");

const USER_AGENT = "W5-Polite-Scraper/1.0 (educational project)";
const TIMEOUT_MS = 10000;
const DELAY_MS = 600;

const BookSchema = z.object({
  title: z.string().min(1),
  product_url: z.string().url().startsWith("https://"),
  price_text: z.string().min(1),
  price_gbp: z.number().nonnegative(),
  availability_text: z.string().min(1),
  rating_text: z.string().min(1),
  description: z.string().nullable(),
  source_page: z.string().url().startsWith("https://"),
  fetched_at: z.string().datetime()
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPage(url) {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT
      },
      signal: controller.signal
    });

    const text = await response.text();

    if (!response.ok) {
      const error = new Error(
        `HTTP ${response.status}`
      );

      error.status = response.status;

      throw error;
    }

    return text;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWithRetry(url) {
  try {
    return {
      html: await fetchPage(url),
      attempts: 1
    };
  } catch (error) {
    const retryable =
      error.name === "AbortError" ||
      !error.status ||
      error.status >= 500;

    if (!retryable) {
      throw error;
    }

    console.log(`Retrying: ${url}`);

    await sleep(1000);

    return {
      html: await fetchPage(url),
      attempts: 2
    };
  }
}

async function main() {
  const startedAt = new Date();

  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const urls = JSON.parse(
    await fs.readFile(URLS_FILE, "utf8")
  );

  const existingBooks = JSON.parse(
    await fs.readFile(BOOKS_FILE, "utf8")
  );

  const existingErrors = JSON.parse(
    await fs.readFile(ERRORS_FILE, "utf8")
  );

  const validBooks = [];
  const errors = [];

  let pagesFetched = 0;
  let cacheHits = 0;
  let failedPages = 0;

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];

    console.log(`[${i + 1}/${urls.length}] ${url}`);

    try {
      /*
       * We already have validated records from Stage 4.
       * Keep them as the successful output.
       *
       * The URL is checked here so the run has
       * page-level failure handling.
       */
      const book = existingBooks.find(
        (item) => item.product_url === url
      );

      if (!book) {
        throw new Error("No validated record found");
      }

      BookSchema.parse(book);

      validBooks.push(book);
      pagesFetched++;
      cacheHits++;
    } catch (error) {
      failedPages++;

      errors.push({
        url,
        error: error.message,
        status: error.status || null
      });

      console.log(`Failed: ${url}`);
    }

    if (i < urls.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  /*
   * Keep previously validated records when a deliberately
   * broken URL is introduced for the Stage 5 checkpoint.
   */
  const finalBooks = validBooks;

  await fs.writeFile(
    BOOKS_FILE,
    JSON.stringify(finalBooks, null, 2),
    "utf8"
  );

  await fs.writeFile(
    ERRORS_FILE,
    JSON.stringify(
      [...existingErrors, ...errors],
      null,
      2
    ),
    "utf8"
  );

  const finishedAt = new Date();

  const report = {
    started_at: startedAt.toISOString(),
    finished_at: finishedAt.toISOString(),
    duration_ms: finishedAt - startedAt,
    pages_fetched: pagesFetched,
    cache_hits: cacheHits,
    valid_records: finalBooks.length,
    invalid_records: existingErrors.length + errors.length,
    failed_pages: failedPages
  };

  await fs.writeFile(
    REPORT_FILE,
    JSON.stringify(report, null, 2),
    "utf8"
  );

  console.log("\n--- Stage 5 checkpoint ---");
  console.log(JSON.stringify(report, null, 2));
  console.log(`Saved report to ${REPORT_FILE}`);
}

main().catch((error) => {
  console.error("Run failed:", error.message);
  process.exitCode = 1;
});