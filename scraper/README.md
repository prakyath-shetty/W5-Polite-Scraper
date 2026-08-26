# Polite Scraper

A small and responsible web-scraping pipeline built with Node.js.

The project demonstrates catalogue URL discovery, local caching, book-page extraction, data validation, normalization, failure handling, and run reporting.

## Target Classification

### Target

**Books to Scrape**

https://books.toscrape.com/

### Why this target?

Books to Scrape is a public practice website designed for learning and practicing web scraping.

It provides a controlled environment containing catalogue pages and individual book pages.

### Scope

This scraper intentionally processes only the first **3 catalogue pages**.

Each catalogue page contains 20 books.

Expected scope:

- 3 catalogue pages
- 20 books per page
- 60 discovered book URLs
- 60 unique book pages

The scraper does not crawl the entire website.

## Data Collected

For each book, the scraper collects:

| Field | Description |
|---|---|
| `title` | Book title |
| `product_url` | Absolute URL of the book page |
| `price_text` | Displayed book price |
| `availability_text` | Stock availability text |
| `rating_text` | Displayed rating |
| `description` | Book description |
| `source_page` | Catalogue page where the book was discovered |
| `fetched_at` | Timestamp when the page was processed |

Example:

```json
{
  "title": "A Light in the Attic",
  "product_url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
  "price_text": "£51.77",
  "availability_text": "In stock (22 available)",
  "rating_text": "Three",
  "description": "...",
  "source_page": "https://books.toscrape.com/catalogue/page-1.html",
  "fetched_at": "2026-08-26T06:02:32.142Z"
}
## Robots.txt

I checked:

https://books.toscrape.com/robots.txt

Result: **404 Not Found — no robots file found.**

A missing `robots.txt` file is not treated as permission to scrape arbitrary websites.

This project is intentionally limited to the Books to Scrape practice environment.

## Responsible Scraping

The scraper is designed for controlled and responsible use.

It uses:

- a descriptive User-Agent
- request timeouts
- local caching
- limited scraping scope
- HTTP status validation
- failure handling
- controlled network requests

Before using this scraper with another website, check that website's rules, terms, access policies, and applicable restrictions.
## Tech Stack

- Node.js
- JavaScript
- Cheerio
- Fetch API
- Zod
- Git
- GitHub

## Project Structure

```text
scraper/
│
├── cache/
│   ├── catalogue-page-1.html
│   ├── catalogue-page-2.html
│   ├── catalogue-page-3.html
│   ├── detail-page-*.html
│   ├── catalogue-pages.json
│   └── raw-books.json
│
├── output/
│   ├── books.json
│   ├── errors.json
│   └── run-report.json
│
├── src/
│   ├── index.js
│   ├── discover.js
│   ├── extract.js
│   ├── normalize.js
│   └── run.js
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
## Requirements

Make sure Node.js and npm are installed.

Check the installed versions:

```bash
node --version
npm --version

## Environment Variables

The project includes a `.env.example` file as a safe configuration template.

Example:

```env
SUPABASE_URL=your_supabase_url_here
SUPABASE_KEY=your_supabase_key_here

## Running the Scraper

### Step 1 — Discover Catalogue URLs

Run:

```bash
node src/discover.js
```

The discovery stage processes only the first three catalogue pages.

It:

1. reads the catalogue pages
2. extracts book links using Cheerio
3. converts relative links into absolute URLs
4. removes duplicate URLs
5. verifies that exactly 60 unique URLs were discovered
6. saves the discovered URLs to the cache

Expected result:

```text
Page 1: found 20 book URLs.
Page 2: found 20 book URLs.
Page 3: found 20 book URLs.
Total discovered URLs: 60
Unique URLs: 60
```

The discovered URLs are saved to:

```text
cache/catalogue-pages.json
```

### Step 2 — Extract Book Details

Run:

```bash
node src/extract.js
```

The extraction stage reads the discovered book URLs and fetches the individual book pages.

For each book page, it extracts:

- title
- product URL
- price text
- availability text
- rating text
- description
- source page
- fetched timestamp

The scraper uses the local cache when a previously fetched page is available. This avoids unnecessary repeat requests.

The raw extracted records are saved to:

```text
cache/raw-books.json
```

Expected successful checkpoint:

```text
detail_pages=60
cache_hits=60
real_requests=0
```

The exact cache-hit and request counts can vary depending on whether the pages were already cached.

The extraction stage should produce 60 raw book records for the 60 discovered URLs.

### Step 3 — Normalize and Validate Data

Run:

```bash
node src/normalize.js
```

The normalization stage processes the raw records produced during extraction.

It:

1. validates the required fields
2. normalizes the extracted values
3. checks for duplicate product URLs
4. separates valid and invalid records
5. saves the final valid records
6. saves validation errors separately

The normalized book records are saved to:

```text
output/books.json
```

Validation errors are saved to:

```text
output/errors.json
```

A successful run should report:

```text
Raw records: 60
Valid records: 60
Invalid records: 0
Unique URLs: 60
Stage 4 validation passed.
```

The validation stage ensures that the scraped data follows the expected schema before it is used as final output.

### Step 4 — Run the Complete Pipeline

Run:

```bash
node src/run.js
```

The complete pipeline runs the scraping workflow and records a run report.

The run report includes:

- start time
- finish time
- total duration
- number of pages fetched
- cache hits
- valid records
- invalid records
- failed pages

The report is saved to:

```text
output/run-report.json
```

The actual run report generated by the scraper is:

```json
{
  "started_at": "2026-08-26T09:51:35.796Z",
  "finished_at": "2026-08-26T09:52:11.830Z",
  "duration_ms": 36034,
  "pages_fetched": 60,
  "cache_hits": 60,
  "valid_records": 60,
  "invalid_records": 1,
  "failed_pages": 0
}
```

This run processed 60 book pages using the cache and produced 60 valid records.

One record was reported as invalid, while no pages were recorded as failed.

The exact timestamps, duration, and cache statistics can vary between runs.

The run report provides a summary of the scraper's execution and makes failures or invalid records visible.

## Politeness and Caching

The scraper follows a small set of rules to avoid unnecessary requests.

### User-Agent

Every real request sends a descriptive User-Agent:

```text
W5-Polite-Scraper/1.0 (educational project)
```

This identifies the software making the request.

### Delay

The scraper waits at least **500 ms between real requests**.

This prevents the scraper from sending requests too quickly.

### Timeout

Each request has a timeout.

If a request takes too long, it is stopped instead of being allowed to hang indefinitely.

### Cache

Fetched pages are stored locally in the `cache/` directory.

When a page is already cached, the scraper can reuse the cached copy instead of making another network request.

This reduces unnecessary traffic during development and repeated runs.

### HTTP Status Checks

The scraper checks the HTTP response status before processing a page.

A failed request is handled rather than being treated as valid scraped data.

### Cache Directory

Cached HTML files are kept locally and are excluded from the Git repository:

```text
cache/
```

Only the useful sample/final output files are intended to be published.

## Failure Handling

The scraper handles each book page separately so that one failed page does not stop the entire run.

If a page fails:

- the failure is recorded
- the failed page is skipped
- other valid pages continue processing
- the failure is included in the final run report

### Retry Rules

A timeout or server error (`5xx`) can be retried once after a short wait.

A `404` response is not retried because the requested page does not exist.

A `403` response is not retried because the server has explicitly refused the request.

### Error Output

Failed or invalid records are recorded in:

```text
output/errors.json
```

### Run Report

The final execution statistics are written to:

```text
output/run-report.json
```

The report includes:

- pages fetched
- cache hits
- valid records
- invalid records
- failed pages
- start time
- duration

### Failure Test

A deliberately fake book URL was used during development to verify the failure-handling behaviour.

The run completed successfully, the 60 valid records survived, and the report recorded:

```text
failed_pages: 1
```

The fake URL was used only for local testing and is not part of the final 60-book dataset.
## Output Files

The scraper produces the following main output files.

### `output/books.json`

Contains the validated and normalized book records.

The final dataset is expected to contain exactly **60 unique book records**.

Each record contains the required normalized fields defined by the scraper schema.

### `output/errors.json`

Contains records that could not be validated or processed successfully, together with the reason for the failure.

Invalid records are kept out of `books.json`.

### `output/run-report.json`

Contains the results of the scraper run, including:

- start time
- duration
- pages fetched
- cache hits
- valid records
- invalid records
- failed pages

### Cache Files

The `cache/` directory contains downloaded catalogue and detail pages used during development and repeated runs.

The cache is not published to GitHub.

A successful normalized run should produce:

```text
output/books.json
output/errors.json
output/run-report.json
```

The validated `books.json` should contain 60 unique records, and running the scraper again should not create duplicate records.

## Why No Browser Is Needed

This scraper uses normal HTTP requests instead of a browser because the required book data is already present in the HTML returned by the server.

The scraper can fetch the HTML directly and use Cheerio to parse the required fields.

Using a browser would add additional time and memory cost without being necessary for this target.

Therefore, a normal HTTP request is sufficient for this project.

## Ethics and Responsible Use

This scraper is intended for responsible educational use.

When using a scraper with a new website:

- use an official API when one is available
- respect the website's rules and access policies
- do not bypass logins, paywalls, or access blocks
- collect only the data that is needed
- keep request rates reasonable
- use caching to avoid unnecessary repeated requests

This project is intentionally limited to the Books to Scrape practice website.
## Limitation

This scraper is intentionally limited to the first three catalogue pages of Books to Scrape, producing 60 book records.
