# Polite Scraper

A small web-scraping pipeline built for the FlyRank Week 5 Backend Track assignment.

## Target Classification

### Target

Books to Scrape:

https://books.toscrape.com/

### Why this target?

Books to Scrape is a public practice sandbox designed for learning and practicing web scraping.

### Scope

This scraper will collect data from only the **first 3 catalogue pages** and discover the books listed on those pages.

The expected scope is:

- 3 catalogue pages
- 60 unique book pages

### Data collected

For each book, the scraper will collect:

- title
- product URL
- price text
- availability text
- rating text
- description
- source page
- fetched timestamp

### Robots.txt

I checked:

https://books.toscrape.com/robots.txt

Result: **404 Not Found — no robots file found.**

A missing robots file is not treated as permission to scrape other websites.

### Responsible scraping

Books to Scrape is specifically provided as a practice sandbox for scraping.

I will use a clear user-agent, a timeout, caching, and a delay between real requests.

**I will not reuse this code on another site without checking its rules and terms first.**