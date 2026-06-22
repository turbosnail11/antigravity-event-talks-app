// Application State
let appState = {
    notes: [],
    lastUpdated: null,
    selectedUpdate: null,
    filterType: 'all',
    searchQuery: '',
    redditStyle: 'direct'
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
const exportBtn = document.getElementById('export-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');

// Composer DOM Elements
const composerUnselected = document.getElementById('composer-unselected');
const composerSelected = document.getElementById('composer-selected');
const selectedTypeBadge = document.getElementById('selected-type-badge');
const selectedDateText = document.getElementById('selected-date-text');
const styleSelector = document.getElementById('style-selector');
const subredditSelect = document.getElementById('subreddit-select');
const customSubGroup = document.getElementById('custom-sub-group');
const customSubInput = document.getElementById('custom-sub-input');
const postTitle = document.getElementById('post-title');
const postBody = document.getElementById('post-body');
const resetPostBtn = document.getElementById('reset-post-btn');
const charProgressCircle = document.getElementById('char-progress-circle');
const charCountText = document.getElementById('char-count-text');
const copyBtn = document.getElementById('copy-btn');
const copyIcon = document.getElementById('copy-icon');
const checkIcon = document.getElementById('check-icon');
const shareBtn = document.getElementById('share-btn');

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
    initializeTheme();
    fetchReleaseNotes();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    if (exportBtn) exportBtn.addEventListener('click', exportToCSV);
    if (themeToggleBtn) themeToggleBtn.addEventListener('click', toggleTheme);
    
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
        
        appState.redditStyle = btn.getAttribute('data-style');
        updateRedditDraft();
    });
    
    // Subreddit Selector
    subredditSelect.addEventListener('change', () => {
        const isCustom = subredditSelect.value === 'custom';
        customSubGroup.style.display = isCustom ? 'block' : 'none';
        updateRedditDraft();
    });
    
    if (customSubInput) {
        customSubInput.addEventListener('input', () => {
            updateRedditDraft();
        });
    }
    
    // Title interaction
    postTitle.addEventListener('input', () => {
        updateTitleCharacterCount();
    });
    
    // Body interaction
    postBody.addEventListener('input', () => {
        validateForm();
    });
    
    resetPostBtn.addEventListener('click', () => {
        updateRedditDraft();
    });
    
    // Copy Clipboard
    copyBtn.addEventListener('click', copyBodyToClipboard);
    
    // Share button
    shareBtn.addEventListener('click', redditPost);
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
                    <div class="card-header-actions">
                        <span class="card-date">${day.date}</span>
                        <button class="btn-card-copy" title="Copy section text" aria-label="Copy section text">
                            <svg class="copy-card-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            <svg class="check-card-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="var(--type-feature)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: none;">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="card-content">
                    ${sec.content_html}
                </div>
                <div class="card-footer">
                    <span class="select-hint">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        <span>Select to draft Reddit post</span>
                    </span>
                </div>
            `;
            
            // Selection click handler
            card.addEventListener('click', (e) => {
                // Ignore clicks on anchors and copy button inside content
                if (e.target.tagName === 'A' || e.target.closest('.btn-card-copy')) return;
                
                selectUpdate(sec, day);
            });
            
            // Clipboard Copy handler for each card
            const copyCardBtn = card.querySelector('.btn-card-copy');
            if (copyCardBtn) {
                copyCardBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(sec.text).then(() => {
                        const copyIcon = copyCardBtn.querySelector('.copy-card-icon');
                        const checkIcon = copyCardBtn.querySelector('.check-card-icon');
                        if (copyIcon && checkIcon) {
                            copyIcon.style.display = 'none';
                            checkIcon.style.display = 'block';
                            setTimeout(() => {
                                copyIcon.style.display = 'block';
                                checkIcon.style.display = 'none';
                            }, 2000);
                        }
                    }).catch(err => {
                        console.error("Card copy failed:", err);
                    });
                });
            }
            
            dayBlock.appendChild(card);
        });
        
        notesList.appendChild(dayBlock);
    });
}

// Select Update for Reddit post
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
    
    updateRedditDraft();
}

// Build and update Reddit Title and Body
function updateRedditDraft() {
    if (!appState.selectedUpdate) return;
    
    const { type, text, date, link } = appState.selectedUpdate;
    let title = "";
    let body = "";
    
    if (appState.redditStyle === 'direct') {
        title = `BigQuery Update (${date}) - ${type}`;
        body = `### ${type}\n\n${text}\n\n[Official Release Notes](${link})`;
    } else if (appState.redditStyle === 'detailed') {
        title = `Google Cloud BigQuery Release Update (${date}): ${type}`;
        body = `### ${type} Overview\n\n${text}\n\n***\n\n*Source: [BigQuery Release Notes](${link})*`;
    } else if (appState.redditStyle === 'discussion') {
        title = `Thoughts on the new BigQuery update: ${type} (${date})?`;
        body = `Google just released this update for BigQuery:\n\n> ${text}\n\nWhat are your thoughts on this? Is anyone currently using this or planning to adopt it?\n\n[Link to official notes](${link})`;
    }
    
    postTitle.value = title;
    postBody.value = body;
    updateTitleCharacterCount();
}

// Calculate Reddit Title Character Length & Progress
function updateTitleCharacterCount() {
    const text = postTitle.value;
    const maxChars = 300;
    const remaining = maxChars - text.length;
    
    // Update count text
    charCountText.textContent = remaining;
    
    // Progress coloring
    charCountText.className = '';
    if (remaining <= 25 && remaining >= 0) {
        charCountText.classList.add('warning');
    } else if (remaining < 0) {
        charCountText.classList.add('error');
    }
    
    // Update progress ring
    const percentage = Math.min(100, Math.max(0, (text.length / maxChars) * 100));
    const dashoffset = circleCircumference - (percentage / 100) * circleCircumference;
    
    charProgressCircle.style.strokeDashoffset = dashoffset;
    
    // Color indicator ring
    if (remaining < 0) {
        charProgressCircle.style.stroke = 'var(--type-deprecation)';
    } else if (remaining <= 25) {
        charProgressCircle.style.stroke = 'var(--type-issue)';
    } else {
        charProgressCircle.style.stroke = '#ff4500'; // Reddit Orange
    }
    
    validateForm();
}

function validateForm() {
    const titleLen = postTitle.value.trim().length;
    const bodyLen = postBody.value.trim().length;
    
    // Disable share button if title is empty, exceeds 300 chars, or body is empty
    shareBtn.disabled = titleLen === 0 || titleLen > 300 || bodyLen === 0;
}

// Copy Post Body Text
function copyBodyToClipboard() {
    const text = postBody.value;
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

// Reddit Submit Action
function redditPost() {
    const title = postTitle.value;
    const body = postBody.value;
    
    // Get Subreddit name
    let subreddit = subredditSelect.value;
    if (subreddit === 'custom') {
        subreddit = customSubInput.value.trim().replace(/^r\//, '');
    }
    
    // If subreddit is empty, default to general submit
    const subPath = subreddit ? `r/${subreddit}/` : '';
    const redditUrl = `https://www.reddit.com/${subPath}submit?title=${encodeURIComponent(title)}&text=${encodeURIComponent(body)}`;
    
    // Open Reddit Submit page in a new tab
    window.open(redditUrl, '_blank', 'noopener,noreferrer');
}

// Export Filtered Release Notes to CSV
function exportToCSV() {
    const filteredNotes = getFilteredNotes();
    if (filteredNotes.length === 0) {
        alert("No release notes found to export.");
        return;
    }
    
    let csvContent = "Date,Type,Update Text,Link\n";
    
    filteredNotes.forEach(day => {
        const date = day.date;
        const link = day.link;
        day.sections.forEach(sec => {
            const type = sec.type;
            const cleanText = sec.text.replace(/"/g, '""');
            csvContent += `"${date}","${type}","${cleanText}","${link}"\n`;
        });
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", url);
    linkElement.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().split('T')[0]}.csv`);
    linkElement.style.visibility = 'hidden';
    document.body.appendChild(linkElement);
    linkElement.click();
    document.body.removeChild(linkElement);
}

// Initialize Theme from LocalStorage
function initializeTheme() {
    const activeTheme = localStorage.getItem('theme') || 'dark';
    if (activeTheme === 'light') {
        document.body.classList.add('light-theme');
        updateThemeToggleButton(true);
    } else {
        document.body.classList.remove('light-theme');
        updateThemeToggleButton(false);
    }
}

// Toggle Light / Dark Theme Mode
function toggleTheme() {
    const isLightTheme = document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', isLightTheme ? 'light' : 'dark');
    updateThemeToggleButton(isLightTheme);
}

// Toggle theme toggle switch icon visibility
function updateThemeToggleButton(isLight) {
    if (!themeToggleBtn) return;
    const sunIcon = themeToggleBtn.querySelector('.sun-icon');
    const moonIcon = themeToggleBtn.querySelector('.moon-icon');
    if (sunIcon && moonIcon) {
        if (isLight) {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        } else {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        }
    }
}
