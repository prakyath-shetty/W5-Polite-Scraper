const fs = require("fs/promises");
const path = require("path");

const URL = "https://books.toscrape.com/";
const CACHE_FILE = path.join(__dirname, "..", "cache", "catalogue-page-1.html");

async function fetchCataloguePage() {
  try {
    // Use cached HTML if it already exists
    try {
      const cachedHtml = await fs.readFile(CACHE_FILE, "utf8");
      console.log("Using cached catalogue page.");
      return cachedHtml;
    } catch {
      // Cache does not exist, so fetch it
    }

    console.log("Fetching catalogue page...");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(URL, {
        headers: {
          "User-Agent": "W5-Polite-Scraper/1.0 (educational project)",
        },
        signal: controller.signal,
      });

      if (response.status !== 200) {
        throw new Error(`Unexpected HTTP status: ${response.status}`);
      }

      const html = await response.text();

      await fs.mkdir(path.dirname(CACHE_FILE), {
        recursive: true,
      });

      await fs.writeFile(CACHE_FILE, html, "utf8");

      console.log("Catalogue page fetched and cached.");

      return html;
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    console.error("Failed to fetch catalogue page:", error.message);
    process.exitCode = 1;
  }
}

fetchCataloguePage();