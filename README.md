# BigQuery Release Hub

A premium, interactive web application built with Python Flask and plain vanilla HTML, JavaScript, and CSS. The application fetches the official Google BigQuery Release Notes RSS/Atom feed, structures them into categories, and provides an integrated, Twitter-compatible composer for sharing specific updates.

## Features

- **Interactive Feed UI**: Clean, high-tech dark theme layout inspired by Google Cloud.
- **Auto-Segmentation**: Parses feed HTML into categorized items (Features, Announcements, Issues, Deprecations) using BeautifulSoup.
- **Dynamic Filters**: Instant search and toggle tabs to filter updates by type.
- **Tweet Composer**: pre-filled social share drafting with three custom styling templates (Direct, Excited, Technical).
- **Accurate Twitter Counter**: Accounts for standard links (23 characters constraint) dynamically, with interactive circular SVG loader feedback.
- **In-memory Cache**: Back-end caching of feed XML to optimize performance and reduce request load.

## Setup Instructions

1. Ensure Python 3.10+ is installed.
2. Initialize virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install flask feedparser beautifulsoup4 requests
   ```
4. Run the development server:
   ```bash
   python app.py
   ```
5. Open the app in your browser at `http://127.0.0.1:5002`.
