// Application State
let appState = {
    notes: [],
    lastUpdated: null,
    selectedUpdate: null,
    filterType: 'all',
    searchQuery: '',
    tweetStyle: 'direct'
};

// DOM Elements
const refreshBtn = document.getElementById('refresh-btn');
const spinnerIcon = document.getElementById('spinner-icon');
const lastUpdatedText = document.getElementById('last-updated-text');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const typeFilters = document.getElementById('type-filters');
const notesList = document.getElementById('notes-list');
const feedLoading = document.getElementById('feed-loading');
const feedEmpty = document.getElementById('feed-empty');

// Composer DOM Elements
const composerUnselected = document.getElementById('composer-unselected');
const composerSelected = document.getElementById('composer-selected');
const selectedTypeBadge = document.getElementById('selected-type-badge');
const selectedDateText = document.getElementById('selected-date-text');
const styleSelector = document.getElementById('style-selector');
const tweetTextarea = document.getElementById('tweet-textarea');
const resetTweetBtn = document.getElementById('reset-tweet-btn');
const charProgressCircle = document.getElementById('char-progress-circle');
const charCountText = document.getElementById('char-count-text');
const copyBtn = document.getElementById('copy-btn');
const copyIcon = document.getElementById('copy-icon');
const checkIcon = document.getElementById('check-icon');
const tweetBtn = document.getElementById('tweet-btn');

// Count Badge Elements
const countFeature = document.getElementById('count-feature');
const countAnnouncement = document.getElementById('count-announcement');
const countIssue = document.getElementById('count-issue');
const countDeprecation = document.getElementById('count-deprecation');

// Progress Ring Configuration
const circleRadius = 14;
const circleCircumference = 2 * Math.PI * circleRadius;

// Set up Progress Ring
if (charProgressCircle) {
    charProgressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    charProgressCircle.style.strokeDashoffset = circleCircumference;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    
    // Search
    searchInput.addEventListener('input', (e) => {
        appState.searchQuery = e.target.value.toLowerCase();
        clearSearchBtn.style.display = appState.searchQuery ? 'block' : 'none';
        renderFeed();
    });
    
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        appState.searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderFeed();
    });
    
    // Type Filters
    typeFilters.addEventListener('click', (e) => {
        const target = e.target.closest('.filter-pill');
        if (!target) return;
        
        // Remove active class from siblings
        typeFilters.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        target.classList.add('active');
        
        appState.filterType = target.getAttribute('data-type');
        renderFeed();
    });
    
    // Style Selector
    styleSelector.addEventListener('click', (e) => {
        const btn = e.target.closest('.style-btn');
        if (!btn) return;
        
        styleSelector.querySelectorAll('.style-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        appState.tweetStyle = btn.getAttribute('data-style');
        updateTweetDraft();
    });
    
    // Textarea interaction
    tweetTextarea.addEventListener('input', () => {
        updateCharacterCount();
    });
    
    resetTweetBtn.addEventListener('click', () => {
        updateTweetDraft();
    });
    
    // Copy Clipboard
    copyBtn.addEventListener('click', copyTweetToClipboard);
    
    // Tweet button
    tweetBtn.addEventListener('click', tweetPost);
}

// Fetch Release Notes
async function fetchReleaseNotes(force = false) {
    try {
        setLoading(true);
        const url = `/api/release-notes${force ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
        }
        
        const data = await response.json();
        
        appState.notes = data.notes;
        appState.lastUpdated = new Date(data.last_updated);
        
        updateLastUpdatedText();
        updateFilterBadges();
        renderFeed();
        
    } catch (error) {
        console.error("Error fetching release notes:", error);
        alert(`Failed to fetch release notes: ${error.message}. Please try again later.`);
    } finally {
        setLoading(false);
    }
}

// Set Loading UI State
function setLoading(isLoading) {
    if (isLoading) {
        spinnerIcon.classList.add('spinning');
        refreshBtn.disabled = true;
        feedLoading.style.display = 'flex';
        notesList.style.display = 'none';
        feedEmpty.style.display = 'none';
    } else {
        spinnerIcon.classList.remove('spinning');
        refreshBtn.disabled = false;
        feedLoading.style.display = 'none';
    }
}

// Update Last Updated Text
function updateLastUpdatedText() {
    if (!appState.lastUpdated) return;
    
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true
    });
    
    lastUpdatedText.textContent = `Last updated: ${timeFormatter.format(appState.lastUpdated)}`;
}

// Update Counts next to Filters
function updateFilterBadges() {
    let counts = { Feature: 0, Announcement: 0, Issue: 0, Deprecation: 0 };
    
    appState.notes.forEach(day => {
        day.sections.forEach(sec => {
            if (counts[sec.type] !== undefined) {
                counts[sec.type]++;
            }
        });
    });
    
    countFeature.textContent = counts.Feature;
    countAnnouncement.textContent = counts.Announcement;
    countIssue.textContent = counts.Issue;
    countDeprecation.textContent = counts.Deprecation;
}

// Filter Notes
function getFilteredNotes() {
    let filtered = [];
    
    appState.notes.forEach(day => {
        let matchingSections = day.sections.filter(sec => {
            // Check Type filter
            if (appState.filterType !== 'all' && sec.type !== appState.filterType) {
                return false;
            }
            
            // Check Search query
            if (appState.searchQuery) {
                const textMatch = sec.text.toLowerCase().includes(appState.searchQuery);
                const typeMatch = sec.type.toLowerCase().includes(appState.searchQuery);
                const dateMatch = day.date.toLowerCase().includes(appState.searchQuery);
                return textMatch || typeMatch || dateMatch;
            }
            
            return true;
        });
        
        if (matchingSections.length > 0) {
            filtered.push({
                ...day,
                sections: matchingSections
            });
        }
    });
    
    return filtered;
}

// Render Feed to DOM
function renderFeed() {
    const filteredNotes = getFilteredNotes();
    notesList.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        notesList.style.display = 'none';
        feedEmpty.style.display = 'flex';
        return;
    }
    
    feedEmpty.style.display = 'none';
    notesList.style.display = 'block';
    
    filteredNotes.forEach(day => {
        const dayBlock = document.createElement('div');
        dayBlock.className = 'day-block';
        
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        
        const dateTitle = document.createElement('h2');
        dateTitle.textContent = day.date;
        
        const divider = document.createElement('div');
        divider.className = 'day-divider';
        
        dayHeader.appendChild(dateTitle);
        dayHeader.appendChild(divider);
        dayBlock.appendChild(dayHeader);
        
        day.sections.forEach(sec => {
            const card = document.createElement('div');
            card.className = 'update-card';
            card.setAttribute('data-type', sec.type);
            card.setAttribute('data-id', sec.id);
            
            if (appState.selectedUpdate && appState.selectedUpdate.id === sec.id) {
                card.classList.add('selected');
            }
            
            // Badge type class mapping
            const badgeClass = `badge-${sec.type.toLowerCase()}`;
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-type-group">
                        <span class="badge ${badgeClass}">${sec.type}</span>
                    </div>
                    <span class="card-date">${day.date}</span>
                </div>
                <div class="card-content">
                    ${sec.content_html}
                </div>
                <div class="card-footer">
                    <span class="select-hint">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        <span>Select to draft tweet</span>
                    </span>
                </div>
            `;
            
            // Selection click handler
            card.addEventListener('click', (e) => {
                // Ignore clicks on anchors inside content
                if (e.target.tagName === 'A') return;
                
                selectUpdate(sec, day);
            });
            
            dayBlock.appendChild(card);
        });
        
        notesList.appendChild(dayBlock);
    });
}

// Select Update for tweeting
function selectUpdate(section, day) {
    // Check if toggling off
    if (appState.selectedUpdate && appState.selectedUpdate.id === section.id) {
        appState.selectedUpdate = null;
        composerUnselected.style.display = 'flex';
        composerSelected.style.display = 'none';
        
        // Remove selections in DOM
        document.querySelectorAll('.update-card').forEach(c => c.classList.remove('selected'));
        return;
    }
    
    // Store selected update details
    appState.selectedUpdate = {
        id: section.id,
        type: section.type,
        text: section.text,
        date: day.date,
        link: day.link
    };
    
    // Highlight in DOM
    document.querySelectorAll('.update-card').forEach(c => {
        if (c.getAttribute('data-id') === section.id) {
            c.classList.add('selected');
        } else {
            c.classList.remove('selected');
        }
    });
    
    // Update Composer UI elements
    selectedTypeBadge.className = `badge badge-${section.type.toLowerCase()}`;
    selectedTypeBadge.textContent = section.type;
    selectedDateText.textContent = day.date;
    
    composerUnselected.style.display = 'none';
    composerSelected.style.display = 'flex';
    
    updateTweetDraft();
}

// Build and update Tweet Text Area
function updateTweetDraft() {
    if (!appState.selectedUpdate) return;
    
    const { type, text, date, link } = appState.selectedUpdate;
    let draft = "";
    
    // Helper to trim text to fit character limitations
    // Twitter counts links as 23 characters. So text characters should fit inside:
    // 280 - (link length parsed by Twitter = 23) - (template details)
    const urlPlaceholderOffset = 23;
    
    if (appState.tweetStyle === 'direct') {
        // Template format: "Google Cloud BigQuery Update ({date}) - {type}: {text} {link}"
        const metaLength = `BigQuery Update (${date}) - ${type}:  `.length + urlPlaceholderOffset;
        const maxTextLen = 280 - metaLength;
        const cleanText = text.length > maxTextLen ? text.substring(0, maxTextLen - 3) + "..." : text;
        
        draft = `BigQuery Update (${date}) - ${type}: ${cleanText} ${link}`;
        
    } else if (appState.tweetStyle === 'excited') {
        // Template format: "🚀 New BigQuery update! [{type}]: {text} Details: {link} #GoogleCloud #BigQuery"
        const hashTags = " #GoogleCloud #BigQuery";
        const metaLength = `🚀 New BigQuery update! [${type}]:  Details: ${hashTags}`.length + urlPlaceholderOffset;
        const maxTextLen = 280 - metaLength;
        const cleanText = text.length > maxTextLen ? text.substring(0, maxTextLen - 3) + "..." : text;
        
        draft = `🚀 New BigQuery update! [${type}]: ${cleanText} Details: ${link}${hashTags}`;
        
    } else if (appState.tweetStyle === 'technical') {
        // Template: "BigQuery Release [{date}] type={type} | {text} ref={link}"
        const metaLength = `BigQuery Release [${date}] type=${type} |  ref=`.length + urlPlaceholderOffset;
        const maxTextLen = 280 - metaLength;
        const cleanText = text.length > maxTextLen ? text.substring(0, maxTextLen - 3) + "..." : text;
        
        draft = `BigQuery Release [${date}] type=${type} | ${cleanText} ref=${link}`;
    }
    
    tweetTextarea.value = draft;
    updateCharacterCount();
}

// Calculate Twitter-Specific Character Length & Progress
function updateCharacterCount() {
    const text = tweetTextarea.value;
    
    // Twitter's URL parsing: URLs are wrapped to 23 characters.
    // Let's implement an accurate count.
    const urlRegex = /https?:\/\/[^\s]+/g;
    let actualLength = text.length;
    let urls = text.match(urlRegex) || [];
    
    urls.forEach(url => {
        actualLength = actualLength - url.length + 23;
    });
    
    const maxChars = 280;
    const remaining = maxChars - actualLength;
    
    // Update count text
    charCountText.textContent = remaining;
    
    // Progress coloring
    charCountText.className = '';
    if (remaining <= 20 && remaining >= 0) {
        charCountText.classList.add('warning');
    } else if (remaining < 0) {
        charCountText.classList.add('error');
    }
    
    // Update progress ring
    const percentage = Math.min(100, Math.max(0, (actualLength / maxChars) * 100));
    const dashoffset = circleCircumference - (percentage / 100) * circleCircumference;
    
    charProgressCircle.style.strokeDashoffset = dashoffset;
    
    // Color indicator ring
    if (remaining < 0) {
        charProgressCircle.style.stroke = 'var(--type-deprecation)'; // Red/Pink
    } else if (remaining <= 20) {
        charProgressCircle.style.stroke = 'var(--type-issue)'; // Amber
    } else {
        charProgressCircle.style.stroke = 'var(--color-primary)'; // Blue
    }
    
    // Disable tweet button if empty or if too long
    tweetBtn.disabled = actualLength === 0 || remaining < 0;
}

// Copy Tweet Text
function copyTweetToClipboard() {
    const text = tweetTextarea.value;
    navigator.clipboard.writeText(text).then(() => {
        // Toggle icons for success feedback
        copyIcon.style.display = 'none';
        checkIcon.style.display = 'block';
        
        setTimeout(() => {
            copyIcon.style.display = 'block';
            checkIcon.style.display = 'none';
        }, 2000);
    }).catch(err => {
        console.error("Clipboard copy failed:", err);
    });
}

// Tweet/Post Web Intent Action
function tweetPost() {
    const text = tweetTextarea.value;
    const encodedText = encodeURIComponent(text);
    const xUrl = `https://x.com/intent/tweet?text=${encodedText}`;
    
    // Open Twitter Web Intent in a new tab
    window.open(xUrl, '_blank', 'noopener,noreferrer');
}
