import os
import time
import urllib.parse
from datetime import datetime
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache
cache = {
    "data": None,
    "last_fetched": 0,
    "expiry": 900  # 15 minutes cache
}

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_html_and_extract_sections(content_html, entry_id):
    """
    Parses the entry's HTML content, dividing it by <h3> sections.
    Returns a list of dicts with:
      - id: unique string for the section
      - type: type of update (Feature, Issue, Announcement, etc.)
      - content_html: clean HTML structure
      - text: plain text representation for tweeting
    """
    if not content_html:
        return []

    soup = BeautifulSoup(content_html, "html.parser")
    sections = []
    
    # Check if there are <h3> tags
    h3_tags = soup.find_all("h3")
    
    if not h3_tags:
        # Fallback if no h3 is present
        text_content = soup.get_text().strip()
        sections.append({
            "id": f"{entry_id}-gen",
            "type": "General",
            "content_html": str(soup),
            "text": text_content
        })
        return sections

    # We traverse the elements inside soup to group content under each <h3>
    current_type = "Update"
    current_content = []
    sec_counter = 0

    for child in soup.children:
        # Ignore comments and top-level whitespace
        if child.name is None and not child.strip():
            continue
            
        if child.name == "h3":
            if current_content or current_type != "Update":
                # Save previous section
                html_str = "".join([str(c) for c in current_content])
                text_str = BeautifulSoup(html_str, "html.parser").get_text().strip()
                # Clean multiple spaces/newlines
                text_str = " ".join(text_str.split())
                
                sections.append({
                    "id": f"{entry_id}-{sec_counter}",
                    "type": current_type,
                    "content_html": html_str,
                    "text": text_str
                })
                sec_counter += 1
            current_type = child.get_text().strip()
            current_content = []
        else:
            current_content.append(child)

    # Add the final section
    if current_content or current_type:
        html_str = "".join([str(c) for c in current_content])
        text_str = BeautifulSoup(html_str, "html.parser").get_text().strip()
        text_str = " ".join(text_str.split())
        sections.append({
            "id": f"{entry_id}-{sec_counter}",
            "type": current_type,
            "content_html": html_str,
            "text": text_str
        })

    return sections

def get_release_notes(force_refresh=False):
    now = time.time()
    
    # Return cache if valid and not forced
    if not force_refresh and cache["data"] and (now - cache["last_fetched"] < cache["expiry"]):
        return cache["data"], cache["last_fetched"], False

    try:
        # Parse the Atom feed
        feed = feedparser.parse(FEED_URL)
        
        # Check parsing errors or empty feed
        if not feed.entries and feed.bozo:
            # If there's an exception, raise it
            raise Exception(f"Feed parser exception: {feed.bozo_exception}")

        parsed_entries = []
        for idx, entry in enumerate(feed.entries):
            date_str = entry.get("title", "Unknown Date")
            entry_link = entry.get("link", "")
            raw_id = entry.get("id", f"entry-{idx}")
            
            # Create a simple safe ID from the link or date
            safe_id = raw_id.split("#")[-1] if "#" in raw_id else raw_id
            safe_id = urllib.parse.quote(safe_id).replace("%", "")[:50]
            
            # Content can be in 'content' or 'summary'
            content_html = ""
            if "content" in entry and entry.content:
                content_html = entry.content[0].value
            else:
                content_html = entry.get("summary", "")
                
            sections = clean_html_and_extract_sections(content_html, safe_id)
            
            parsed_entries.append({
                "date": date_str,
                "link": entry_link,
                "id": safe_id,
                "sections": sections
            })
            
        data = {
            "status": "success",
            "notes": parsed_entries
        }
        
        cache["data"] = data
        cache["last_fetched"] = now
        return data, now, True
        
    except Exception as e:
        # If fetch fails but we have cached data, return cached data as fallback with success status
        if cache["data"]:
            return cache["data"], cache["last_fetched"], False
        # Otherwise return error
        return {
            "status": "error",
            "message": str(e)
        }, 0, False

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/release-notes")
def release_notes_api():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    data, last_fetched, did_fetch = get_release_notes(force_refresh=force_refresh)
    
    if data.get("status") == "error":
        return jsonify(data), 500
        
    response_data = {
        "notes": data["notes"],
        "last_updated": datetime.fromtimestamp(last_fetched).isoformat(),
        "from_cache": not did_fetch
    }
    return jsonify(response_data)

if __name__ == "__main__":
    app.run(debug=True, port=5002)
