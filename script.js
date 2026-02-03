// Initialize data from localStorage or JSONBin
let events = [];
let names = JSON.parse(localStorage.getItem('daudisTimerNames')) || [];
let eventTypes = JSON.parse(localStorage.getItem('daudisTimerEventTypes')) || [];

// Access code for security (change this to your desired code)
const ACCESS_CODE = 'brontoserver';

// JSONBin Configuration
const JSONBIN_CONFIG = {
  apiKey: '$2a$10$7tg9BsjhqDrdJVXNfhOrtOE3.g9XnDW8QDXgXKSJIoBn92KsXKLVa', // Your Public Access Key
  binId: '6982202243b1c97be9628214'     // Your Bin ID
};

// DOM Elements
const timerDisplay = document.getElementById('timer');
const lastEventDisplay = document.getElementById('lastEvent');
const logBtn = document.getElementById('logBtn');
const modal = document.getElementById('modal');
const closeBtn = document.querySelector('.close');
const eventForm = document.getElementById('eventForm');
const nameSelect = document.getElementById('name');
const nameInput = document.getElementById('nameInput');
const eventTypeSelect = document.getElementById('eventType');
const eventTypeInput = document.getElementById('eventTypeInput');
const eventsList = document.getElementById('eventsList');
const dropletContainer = document.getElementById('dropletContainer');
const passwordGroup = document.getElementById('passwordGroup');
const passwordInput = document.getElementById('password');
const unlockBtn = document.getElementById('unlockBtn');

// Initialize the app
async function init() {
    await loadEvents();
    populateDropdowns();
    updateTimer();
    renderEventsList();
    
    // Update timer every second
    setInterval(updateTimer, 1000);
}

// Load events from JSONBin or localStorage
async function loadEvents() {
    try {
        // Try to load from JSONBin
        const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_CONFIG.binId}/latest`, {
            headers: {
                'X-Access-Key': JSONBIN_CONFIG.apiKey
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('JSONBin response:', data); // Debug log
            
            // Handle different response formats from JSONBin
            // JSONBin wraps data in different properties depending on API version
            let loadedEvents = [];
            
            if (data.record) {
                // data.record might be the array directly or an object containing 'x'
                if (Array.isArray(data.record)) {
                    loadedEvents = data.record;
                } else if (data.record.x && Array.isArray(data.record.x)) {
                    // Nested structure: {record: {x: []}}
                    loadedEvents = data.record.x;
                } else {
                    console.warn('Unknown record structure:', data.record);
                    loadedEvents = [];
                }
            } else if (data.data) {
                loadedEvents = data.data;
            } else if (data.x) {
                // JSONBin v3 returns data in 'x' property
                loadedEvents = data.x;
            } else if (Array.isArray(data)) {
                loadedEvents = data;
            }
            
            // Ensure we have an array
            if (Array.isArray(loadedEvents)) {
                events = loadedEvents;
                console.log('✅ Loaded events from JSONBin:', events.length, 'events');
            } else {
                console.warn('❌ Events is not an array, got:', typeof loadedEvents, loadedEvents);
                events = [];
            }
        } else {
            throw new Error('JSONBin request failed');
        }
    } catch (error) {
        console.log('JSONBin not available, using localStorage:', error.message);
        const localEvents = localStorage.getItem('daudisTimerEvents');
        events = localEvents ? JSON.parse(localEvents) : [];
    }
}

// Populate dropdowns with saved options
function populateDropdowns() {
    // Clear existing options (except first and "add new")
    while (nameSelect.options.length > 2) {
        nameSelect.remove(1);
    }
    while (eventTypeSelect.options.length > 2) {
        eventTypeSelect.remove(1);
    }
    
    // Add names
    names.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        nameSelect.insertBefore(option, nameSelect.lastElementChild);
    });
    
    // Add event types
    eventTypes.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        eventTypeSelect.insertBefore(option, eventTypeSelect.lastElementChild);
    });
}

// Update timer display
function updateTimer() {
    if (events.length === 0) {
        timerDisplay.textContent = '00:00:00';
        lastEventDisplay.innerHTML = '<p>No events logged yet</p>';
        return;
    }
    
    const lastEvent = events[events.length - 1];
    const lastEventTime = new Date(lastEvent.timestamp);
    const now = new Date();
    const diff = now - lastEventTime;
    
    // Format time difference
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    
    timerDisplay.textContent = 
        String(hours).padStart(2, '0') + ':' +
        String(minutes).padStart(2, '0') + ':' +
        String(seconds).padStart(2, '0');
    
    lastEventDisplay.innerHTML = `
        <p><strong>Last event:</strong> ${lastEvent.name} - ${lastEvent.eventType}</p>
        <p style="font-size: 0.85em; color: #999; margin-top: 5px;">
            ${lastEventTime.toLocaleString()}
        </p>
    `;
}

// Render recent events list
function renderEventsList() {
    if (events.length === 0) {
        eventsList.innerHTML = '<p style="text-align: center; color: #999;">No events yet</p>';
        return;
    }
    
    // Show last 10 events
    const recentEvents = events.slice(-10).reverse();
    
    eventsList.innerHTML = recentEvents.map((event, index) => {
        const eventTime = new Date(event.timestamp);
        let durationHTML = '';
        
        // Add duration info if this isn't the first event
        if (index < recentEvents.length - 1) {
            const nextEvent = recentEvents[index + 1];
            const nextEventTime = new Date(nextEvent.timestamp);
            const duration = eventTime - nextEventTime;
            const hours = Math.floor(duration / 3600000);
            const minutes = Math.floor((duration % 3600000) / 60000);
            const seconds = Math.floor((duration % 60000) / 1000);
            
            durationHTML = `
                <div class="timer-duration">
                    ⏱️ After: ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}
                </div>
            `;
        }
        
        return `
            <div class="event-item">
                <div class="event-time">${eventTime.toLocaleString()}</div>
                <div class="event-details">${event.name} - ${event.eventType}</div>
                ${durationHTML}
            </div>
        `;
    }).join('');
}

// Modal controls
logBtn.addEventListener('click', () => {
    modal.style.display = 'block';
    eventForm.reset();
    nameInput.style.display = 'none';
    eventTypeInput.style.display = 'none';
    nameSelect.style.display = 'block';
    eventTypeSelect.style.display = 'block';
    passwordGroup.style.display = 'block';
    eventForm.style.display = 'none';
    passwordInput.value = '';
});

// Unlock button - check access code
unlockBtn.addEventListener('click', () => {
    if (passwordInput.value === ACCESS_CODE) {
        passwordGroup.style.display = 'none';
        eventForm.style.display = 'block';
    } else {
        alert('Incorrect access code! Please try again.');
        passwordInput.value = '';
    }
});

closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
    }
});

// Handle dropdown changes
nameSelect.addEventListener('change', (e) => {
    if (e.target.value === 'add_new') {
        nameInput.style.display = 'block';
        nameInput.required = true;
    } else {
        nameInput.style.display = 'none';
        nameInput.required = false;
    }
});

eventTypeSelect.addEventListener('change', (e) => {
    if (e.target.value === 'add_new') {
        eventTypeInput.style.display = 'block';
        eventTypeInput.required = true;
    } else {
        eventTypeInput.style.display = 'none';
        eventTypeInput.required = false;
    }
});

// Handle form submission
eventForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    let name, eventType;
    
    // Get name
    if (nameSelect.value === 'add_new') {
        name = nameInput.value.trim();
        if (name && !names.includes(name)) {
            names.push(name);
            localStorage.setItem('daudisTimerNames', JSON.stringify(names));
        }
    } else {
        name = nameSelect.value;
    }
    
    // Get event type
    if (eventTypeSelect.value === 'add_new') {
        eventType = eventTypeInput.value.trim();
        if (eventType && !eventTypes.includes(eventType)) {
            eventTypes.push(eventType);
            localStorage.setItem('daudisTimerEventTypes', JSON.stringify(eventTypes));
        }
    } else {
        eventType = eventTypeSelect.value;
    }
    
    // Create new event
    const newEvent = {
        timestamp: new Date().toISOString(),
        name: name,
        eventType: eventType
    };
    
    events.push(newEvent);
    
    // Save to JSONBin
    try {
        const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_CONFIG.binId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Access-Key': JSONBIN_CONFIG.apiKey
            },
            body: JSON.stringify(events)
        });
        
        if (response.ok) {
            console.log('Event saved to JSONBin');
        } else {
            throw new Error('Failed to save to JSONBin');
        }
    } catch (error) {
        console.log('JSONBin save failed, using localStorage:', error.message);
        localStorage.setItem('daudisTimerEvents', JSON.stringify(events));
    }
    
    // Update UI
    updateTimer();
    renderEventsList();
    populateDropdowns();
    
    // Trigger sweat droplet animation
    createSweatDropletBurst();
    
    // Close modal
    modal.style.display = 'none';
    
    // Provide visual feedback
    logBtn.textContent = '✓ Event Logged!';
    setTimeout(() => {
        logBtn.textContent = 'Log Event';
    }, 1500);
});

// Create sweat droplet burst animation
function createSweatDropletBurst() {
    const dropletCount = 50; // Number of droplets to create
    
    // Center of the screen
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    
    for (let i = 0; i < dropletCount; i++) {
        setTimeout(() => {
            const droplet = document.createElement('div');
            droplet.className = 'droplet';
            droplet.textContent = '💦';
            
            // Start from center
            droplet.style.left = centerX + 'px';
            droplet.style.top = centerY + 'px';
            
            // Random angle and distance for burst effect
            const angle = Math.random() * Math.PI * 2;
            const velocity = 300 + Math.random() * 500; // Distance to travel
            
            const endX = Math.cos(angle) * velocity;
            const endY = Math.sin(angle) * velocity;
            
            // Set custom properties for animation
            droplet.style.setProperty('--end-x', endX + 'px');
            droplet.style.setProperty('--end-y', endY + 'px');
            
            // Random animation duration for variety
            const duration = 0.8 + Math.random() * 0.7;
            droplet.style.animationDuration = duration + 's';
            
            // Random size
            const size = 1.5 + Math.random() * 1.5;
            droplet.style.fontSize = size + 'rem';
            
            dropletContainer.appendChild(droplet);
            
            // Remove droplet after animation completes
            setTimeout(() => {
                droplet.remove();
            }, duration * 1000);
        }, i * 20); // Stagger the droplets for a burst effect
    }
}

// Initialize on page load
init();
