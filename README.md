# BigQuery Release Hub 🚀

A premium, interactive web application built with **Python Flask** and plain vanilla **HTML, JavaScript (ES6), and CSS**. The application fetches the official Google BigQuery Release Notes RSS/Atom feed, parses and groups feed logs into structured categories, and provides an integrated, Twitter/X-compatible tweet composer for instantly sharing updates.

---

## 🛠️ Architecture & Technology Stack

The application uses a lightweight Single Page Application (SPA) architecture combined with a Flask back-end proxy.

*   **Backend**: Python, Flask, BeautifulSoup4, Feedparser, Requests.
*   **Frontend**: Vanilla HTML5, Modern CSS (Design Tokens/CSS custom properties), Vanilla JS (ES6).
*   **Theme**: Clean, high-tech Google Cloud-inspired dark theme.

```
├── app.py              # Flask web server, caching, and RSS BeautifulSoup parser
├── static/
│   ├── app.js          # SPA state manager, UI interactions, and Twitter URL length parser
│   └── style.css       # Design tokens, variables, responsive layout, animations
└── templates/
    └── index.html      # Main user interface markup and skeleton loaders
```

---

## ✨ Key Features

*   **📰 Interactive Feed UI**: Sleek dashboard using modern CSS transitions, customizable skeleton loaders, and responsive dual-column layout.
*   **🧩 Automated Daily Segmenter**: Google Cloud packs daily updates under one XML feed entry. The server automatically segments them using `<h3>` header boundaries into separate cards.
*   **🔍 Live Search & Filtering**: Instant fuzzy text matching across update titles, dates, or content, alongside count-badges matching category types (Features, Announcements, Issues, Deprecations).
*   **🔴 Reddit Composer Panel**:
    *   **Three templates**: Direct, Detailed, or Discussion formatting styles.
    *   **Smart Title Counter**: Tracks title length (300 character limit) dynamically with an interactive circular SVG loader.
    *   **SVG Gauge Indicator**: Circular visual indicator changing from blue (safe) to amber (warning, < 20 chars left) and red (error, exceeded limit).
*   **⚡ In-Memory Cache**: 15-minute back-end caching to minimize external dependencies and reduce load latency.

---

## 🚀 Getting Started

### Prerequisites

*   Python 3.10 or higher.
*   `pip` (Python package installer).

### Installation & Setup

1.  **Clone or navigate to the repository directory**:
    ```bash
    cd /Users/vito/github/agy-test
    ```

2.  **Initialize the Python virtual environment**:
    ```bash
    python3 -m venv venv
    ```

3.  **Activate the virtual environment**:
    *   On macOS / Linux:
        ```bash
        source venv/bin/activate
        ```
    *   On Windows:
        ```cmd
        venv\Scripts\activate
        ```

4.  **Install the required dependencies**:
    ```bash
    pip install flask feedparser beautifulsoup4 requests
    ```

5.  **Run the Flask application server**:
    ```bash
    python app.py
    ```

6.  **Access the application**:
    Open your web browser and navigate to:
    http://127.0.0.1:5002

---

## 📈 Request/Response Flow

```
[Browser Client] ──(1. GET /api/release-notes)──> [Flask Server]
                                                       │
                                        (Expired / forced refresh?)
                                                       │
       [Google Atom Feed] <──(2. Fetch XML Feed)───────┼── (Yes)
               │                                       │
               └───(3. Raw Feed XML Payload)──────────>│
                                                       │
                                        (Segment HTML & Cache JSON)
                                                       │
[Browser Client] <──(4. Structured JSON Payload)───────┘
```

For a detailed walkthrough of the server functions, state architecture, and sequence charts, consult the [project_overview.md](file:///Users/vito/.gemini/antigravity-cli/brain/0f96fe61-6024-4576-85a0-a7b6e33c0a13/project_overview.md) artifact.
