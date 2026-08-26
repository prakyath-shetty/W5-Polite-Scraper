const fs = require("fs/promises");
const path = require("path");
const { z } = require("zod");

const CACHE_DIR = path.join(__dirname, "..", "cache");
const OUTPUT_DIR = path.join(__dirname, "..", "output");

const INPUT_FILE = path.join(CACHE_DIR, "raw-books.json");
const BOOKS_FILE = path.join(OUTPUT_DIR, "books.json");
const ERRORS_FILE = path.join(OUTPUT_DIR, "errors.json");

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

function normalizePrice(priceText) {
  const match = priceText.match(/£\s*([\d.]+)/);

  if (!match) {
    throw new Error(`Invalid price: ${priceText}`);
  }

  return Number(match[1]);
}

function normalizeRecord(raw) {
  return {
    title: raw.title.trim(),
    product_url: raw.product_url.trim(),
    price_text: raw.price_text.trim(),
    price_gbp: normalizePrice(raw.price_text),
    availability_text: raw.availability_text.trim(),
    rating_text: raw.rating_text.trim(),
    description:
      raw.description === null || raw.description === undefined
        ? null
        : raw.description.trim(),
    source_page: raw.source_page.trim(),
    fetched_at: raw.fetched_at
  };
}

async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const rawRecords = JSON.parse(
    await fs.readFile(INPUT_FILE, "utf8")
  );

  const books = [];
  const errors = [];
  const seenUrls = new Set();

  for (const [index, raw] of rawRecords.entries()) {
    try {
      const normalized = normalizeRecord(raw);

      if (seenUrls.has(normalized.product_url)) {
        throw new Error("Duplicate product_url");
      }

      const validated = BookSchema.parse(normalized);

      seenUrls.add(validated.product_url);
      books.push(validated);
    } catch (error) {
      errors.push({
        index,
        product_url: raw.product_url ?? null,
        error: error.message
      });
    }
  }

  await fs.writeFile(
    BOOKS_FILE,
    JSON.stringify(books, null, 2),
    "utf8"
  );

  await fs.writeFile(
    ERRORS_FILE,
    JSON.stringify(errors, null, 2),
    "utf8"
  );

  console.log("--- Stage 4 checkpoint ---");
  console.log(`Raw records: ${rawRecords.length}`);
  console.log(`Valid records: ${books.length}`);
  console.log(`Invalid records: ${errors.length}`);
  console.log(`Unique URLs: ${seenUrls.size}`);

  console.log(`Saved books to ${BOOKS_FILE}`);
  console.log(`Saved errors to ${ERRORS_FILE}`);

  if (books.length !== 60) {
    throw new Error(
      `Expected exactly 60 valid books, but found ${books.length}.`
    );
  }

  if (seenUrls.size !== 60) {
    throw new Error(
      `Expected exactly 60 unique URLs, but found ${seenUrls.size}.`
    );
  }

  console.log("Stage 4 validation passed.");
}

main().catch((error) => {
  console.error("Normalization failed:", error.message);
  process.exitCode = 1;
});