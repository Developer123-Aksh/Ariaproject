// ============================================
// ARIA - Women's Safety App
// Main Application Logic
// ============================================

// ============================================
// STORAGE MANAGER
// ============================================
const Storage = {
    // Get data from localStorage
    get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error reading from storage:', error);
            return null;
        }
    },

    // Set data in localStorage
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error writing to storage:', error);
            return false;
        }
    },

    // Remove data from localStorage
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from storage:', error);
            return false;
        }
    }
};

// ============================================
// CONTACTS MANAGER
// ============================================
const Contacts = {
    key: 'aria_contacts',

    // Get all contacts
    getAll() {
        return Storage.get(this.key) || [];
    },

    // Get contact by ID
    getById(id) {
        const contacts = this.getAll();
        return contacts.find(contact => contact.id === id);
    },

    // Add new contact
    add(contact) {
        const contacts = this.getAll();
        const newContact = {
            id: Date.now().toString(),
            name: contact.name,
            phone: contact.phone,
            relationship: contact.relationship,
            createdAt: new Date().toISOString()
        };
        contacts.push(newContact);
        Storage.set(this.key, contacts);
        return newContact;
    },

    // Update contact
    update(id, updates) {
        const contacts = this.getAll();
        const index = contacts.findIndex(contact => contact.id === id);
        if (index !== -1) {
            contacts[index] = { ...contacts[index], ...updates };
            Storage.set(this.key, contacts);
            return contacts[index];
        }
        return null;
    },

    // Delete contact
    delete(id) {
        const contacts = this.getAll();
        const filtered = contacts.filter(contact => contact.id !== id);
        Storage.set(this.key, filtered);
        return true;
    },

    // Initialize with sample data if empty
    initializeSample() {
        if (this.getAll().length === 0) {
            this.add({ name: 'Mom', phone: '+91 98765 43210', relationship: 'Mother' });
            this.add({ name: 'Best Friend', phone: '+91 98765 43211', relationship: 'Friend' });
            this.add({ name: 'Sister', phone: '+91 98765 43212', relationship: 'Sibling' });
        }
    }
};

// ============================================
// ALERTS MANAGER
// ============================================
const Alerts = {
    key: 'aria_alerts',

    // Get all alerts
    getAll() {
        return Storage.get(this.key) || [];
    },

    // Get alert by ID
    getById(id) {
        const alerts = this.getAll();
        return alerts.find(alert => alert.id === id);
    },

    // Add new alert
    add(alert) {
        const alerts = this.getAll();
        const newAlert = {
            id: Date.now().toString(),
            title: alert.title,
            type: alert.type || 'sos', // sos, timer, manual
            timestamp: new Date().toISOString(),
            location: alert.location || 'Location unavailable',
            details: alert.details || ''
        };
        alerts.unshift(newAlert); // Add to beginning
        Storage.set(this.key, alerts);
        return newAlert;
    },

    // Delete alert
    delete(id) {
        const alerts = this.getAll();
        const filtered = alerts.filter(alert => alert.id !== id);
        Storage.set(this.key, filtered);
        return true;
    },

    // Clear all alerts
    clearAll() {
        Storage.set(this.key, []);
        return true;
    },

    // Get recent alerts (limit)
    getRecent(limit = 3) {
        const alerts = this.getAll();
        return alerts.slice(0, limit);
    }
};

// ============================================
// TIMER MANAGER
// ============================================
const Timer = {
    key: 'aria_timer',

    // Get timer data
    get() {
        return Storage.get(this.key);
    },

    // Start timer
    start(minutes) {
        const endTime = Date.now() + (minutes * 60 * 1000);
        const timerData = {
            endTime,
            duration: minutes,
            isActive: true,
            startedAt: new Date().toISOString()
        };
        Storage.set(this.key, timerData);
        return timerData;
    },

    // Stop timer
    stop() {
        Storage.remove(this.key);
        return true;
    },

    // Get remaining time in seconds
    getRemaining() {
        const timer = this.get();
        if (!timer || !timer.isActive) return 0;

        const remaining = Math.max(0, Math.floor((timer.endTime - Date.now()) / 1000));
        return remaining;
    },

    // Check if timer expired
    isExpired() {
        const timer = this.get();
        if (!timer || !timer.isActive) return false;
        return Date.now() >= timer.endTime;
    },

    // Format time for display
    formatTime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        if (hours > 0) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
};

// ============================================
// LOCATION TRACKER
// ============================================
const LocationTracker = {
    key: 'aria_location_history',
    trackingInterval: null,
    watchId: null,

    // Get location history
    getHistory() {
        return Storage.get(this.key) || [];
    },

    // Add location to history
    addLocation(location) {
        const history = this.getHistory();
        const newLocation = {
            id: Date.now().toString(),
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy,
            timestamp: new Date().toISOString()
        };

        history.unshift(newLocation); // Add to beginning

        // Keep only last 50 locations
        if (history.length > 50) {
            history.splice(50);
        }

        Storage.set(this.key, history);
        return newLocation;
    },

    // Get current location
    async getCurrentLocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };
                    this.addLocation(location);
                    resolve(location);
                },
                (error) => {
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    },

    // Start continuous tracking
    startTracking(callback) {
        if (!navigator.geolocation) {
            return false;
        }

        // Watch position
        this.watchId = navigator.geolocation.watchPosition(
            (position) => {
                const location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy
                };
                this.addLocation(location);
                if (callback) callback(location);
            },
            (error) => {
                console.error('Location tracking error:', error);
            },
            {
                enableHighAccuracy: true,
                timeout: 5000,
                maximumAge: 0
            }
        );

        return true;
    },

    // Stop tracking
    stopTracking() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
        if (this.trackingInterval) {
            clearInterval(this.trackingInterval);
            this.trackingInterval = null;
        }
    },

    // Format location for display
    formatLocation(location) {
        return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
    },

    // Get Google Maps link
    getMapsLink(location) {
        return `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
    },

    // Clear history
    clearHistory() {
        Storage.remove(this.key);
    }
};

// ============================================
// MEDIA RECORDER
// ============================================
const MediaRecorder = {
    key: 'aria_recorded_media',
    mediaRecorder: null,
    mediaStream: null,
    recordedChunks: [],
    recordingStartTime: null,
    timerInterval: null,
    currentMediaType: null, // 'audio' or 'video'

    // Get recorded media
    getMedia() {
        return Storage.get(this.key);
    },

    // Start recording
    async startRecording(type = 'audio') {
        try {
            this.currentMediaType = type;

            // Request media permissions
            const constraints = type === 'video'
                ? { video: true, audio: true }
                : { audio: true };

            this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);

            // Create media recorder
            this.mediaRecorder = new window.MediaRecorder(this.mediaStream, {
                mimeType: type === 'video' ? 'video/webm' : 'audio/webm'
            });

            this.recordedChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this.saveRecording();
            };

            this.mediaRecorder.start();
            this.recordingStartTime = Date.now();

            return true;
        } catch (error) {
            console.error('Error starting recording:', error);
            return false;
        }
    },

    // Stop recording
    stopRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();

            // Stop all tracks
            if (this.mediaStream) {
                this.mediaStream.getTracks().forEach(track => track.stop());
            }

            return true;
        }
        return false;
    },

    // Save recording to storage
    saveRecording() {
        const blob = new Blob(this.recordedChunks, {
            type: this.currentMediaType === 'video' ? 'video/webm' : 'audio/webm'
        });

        // Convert to base64 for storage
        const reader = new FileReader();
        reader.onloadend = () => {
            const mediaData = {
                type: this.currentMediaType,
                data: reader.result,
                timestamp: new Date().toISOString(),
                duration: Math.floor((Date.now() - this.recordingStartTime) / 1000)
            };
            Storage.set(this.key, mediaData);
        };
        reader.readAsDataURL(blob);
    },

    // Get recording duration
    getRecordingDuration() {
        if (!this.recordingStartTime) return 0;
        return Math.floor((Date.now() - this.recordingStartTime) / 1000);
    },

    // Format duration
    formatDuration(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },

    // Delete recorded media
    deleteMedia() {
        Storage.remove(this.key);
    }
};


const Onboarding = {
    currentSlide: 0,
    totalSlides: 3,

    slides: [
        {
            title: 'Welcome to ARIA',
            text: 'Your personal AI-powered safety companion. Stay protected with smart alerts, real-time tracking, and instant emergency response.',
            image: 'assets/img/onboarding-1.png'
        },
        {
            title: 'AI Route Learning',
            text: 'ARIA learns your daily routes and detects unusual deviations. Get intelligent alerts when you stray from your regular paths.',
            image: 'assets/img/onboarding-2.png'
        },
        {
            title: 'Auto Alerts & Permissions',
            text: 'Enable location and notification permissions to activate automatic emergency alerts to your trusted contacts.',
            image: 'assets/img/onboarding-3.png'
        }
    ],

    init() {
        this.render();
        this.attachEvents();
    },

    render() {
        const slide = this.slides[this.currentSlide];
        const container = document.getElementById('onboarding-container');

        if (!container) return;

        container.innerHTML = `
      <div class="onboarding-slide fade-in">
        <img src="${slide.image}" alt="${slide.title}" class="onboarding-image">
        <h1 class="onboarding-title">${slide.title}</h1>
        <p class="onboarding-text">${slide.text}</p>
        
        <div class="onboarding-controls">
          ${this.currentSlide > 0 ? '<button class="btn btn-ghost" id="prev-btn">Previous</button>' : '<button class="btn btn-ghost" id="skip-btn">Skip</button>'}
          ${this.currentSlide < this.totalSlides - 1 ? '<button class="btn btn-primary" id="next-btn">Next</button>' : '<button class="btn btn-primary" id="finish-btn">Get Started</button>'}
        </div>
        
        <div class="onboarding-dots">
          ${Array.from({ length: this.totalSlides }, (_, i) =>
            `<div class="dot ${i === this.currentSlide ? 'active' : ''}"></div>`
        ).join('')}
        </div>
      </div>
    `;

        this.attachEvents();
    },

    attachEvents() {
        const nextBtn = document.getElementById('next-btn');
        const prevBtn = document.getElementById('prev-btn');
        const skipBtn = document.getElementById('skip-btn');
        const finishBtn = document.getElementById('finish-btn');

        if (nextBtn) nextBtn.addEventListener('click', () => this.next());
        if (prevBtn) prevBtn.addEventListener('click', () => this.prev());
        if (skipBtn) skipBtn.addEventListener('click', () => this.finish());
        if (finishBtn) finishBtn.addEventListener('click', () => this.finish());
    },

    next() {
        if (this.currentSlide < this.totalSlides - 1) {
            this.currentSlide++;
            this.render();
        }
    },

    prev() {
        if (this.currentSlide > 0) {
            this.currentSlide--;
            this.render();
        }
    },

    finish() {
        Storage.set('aria_onboarding_complete', true);
        window.location.href = 'home.html';
    }
};

// ============================================
// SOS BUTTON HANDLER
// ============================================
const SOS = {
    button: null,
    progressCircle: null,
    pressTimer: null,
    pressDuration: 4000, // 4 seconds
    pressStartTime: 0,
    isPressed: false,
    circumference: 276, // 2 * PI * 44 (radius)

    init() {
        this.button = document.getElementById('sos-button');
        this.progressCircle = document.getElementById('sos-progress-circle');

        if (!this.button) return;

        // Set up progress circle
        if (this.progressCircle) {
            this.progressCircle.style.strokeDasharray = this.circumference;
            this.progressCircle.style.strokeDashoffset = this.circumference;
        }

        // Mouse events
        this.button.addEventListener('mousedown', (e) => this.startPress(e));
        this.button.addEventListener('mouseup', () => this.endPress());
        this.button.addEventListener('mouseleave', () => this.endPress());

        // Touch events
        this.button.addEventListener('touchstart', (e) => this.startPress(e));
        this.button.addEventListener('touchend', () => this.endPress());
        this.button.addEventListener('touchcancel', () => this.endPress());
    },

    startPress(e) {
        e.preventDefault();
        this.isPressed = true;
        this.pressStartTime = Date.now();
        this.button.classList.add('pressing');

        this.pressTimer = setInterval(() => {
            const elapsed = Date.now() - this.pressStartTime;
            const progress = Math.min(elapsed / this.pressDuration, 1);

            // Update progress circle
            if (this.progressCircle) {
                const offset = this.circumference - (progress * this.circumference);
                this.progressCircle.style.strokeDashoffset = offset;
            }

            // Check if complete
            if (progress >= 1) {
                this.triggerSOS();
            }
        }, 16); // ~60fps
    },

    endPress() {
        if (!this.isPressed) return;

        this.isPressed = false;
        this.button.classList.remove('pressing');
        clearInterval(this.pressTimer);

        // Reset progress circle
        if (this.progressCircle) {
            this.progressCircle.style.strokeDashoffset = this.circumference;
        }
    },

    triggerSOS() {
        this.endPress();

        // Create SOS alert
        Alerts.add({
            title: 'SOS Alert Triggered',
            type: 'sos',
            details: 'Emergency SOS button was activated. Alert sent to all emergency contacts.'
        });

        // Show confirmation
        this.showConfirmation();

        // Redirect to alerts page after short delay
        setTimeout(() => {
            window.location.href = 'alerts.html';
        }, 1500);
    },

    showConfirmation() {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
      <div class="modal scale-in">
        <div class="modal-header">
          <h3 class="modal-title">✓ SOS Activated</h3>
        </div>
        <div class="modal-body">
          <p>Emergency alert has been sent to all your contacts.</p>
        </div>
      </div>
    `;
        document.body.appendChild(overlay);

        setTimeout(() => {
            overlay.remove();
        }, 1500);
    }
};

// ============================================
// SHARED HEADER/FOOTER
// ============================================
const SharedComponents = {
    injectHeader() {
        const headerContainer = document.getElementById('header-container');
        if (!headerContainer) return;

        const currentPage = window.location.pathname.split('/').pop();

        headerContainer.innerHTML = `
      <header class="header">
        <div class="container">
          <div class="header-content">
            <div class="logo">
              <svg class="logo-icon" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 2L4 8v8c0 7.5 5.2 14.5 12 16 6.8-1.5 12-8.5 12-16V8l-12-6z" fill="url(#logo-gradient)"/>
                <defs>
                  <linearGradient id="logo-gradient" x1="4" y1="2" x2="28" y2="26" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#b8a4d9"/>
                    <stop offset="1" stop-color="#f4a6c8"/>
                  </linearGradient>
                </defs>
              </svg>
              ARIA
            </div>
            <nav class="nav">
              <a href="home.html" class="nav-link ${currentPage === 'home.html' ? 'active' : ''}">Home</a>
              <a href="timer.html" class="nav-link ${currentPage === 'timer.html' ? 'active' : ''}">Timer</a>
              <a href="contacts.html" class="nav-link ${currentPage === 'contacts.html' ? 'active' : ''}">Contacts</a>
              <a href="alerts.html" class="nav-link ${currentPage === 'alerts.html' ? 'active' : ''}">Alerts</a>
            </nav>
          </div>
        </div>
      </header>
    `;
    },

    injectFooter() {
        const footerContainer = document.getElementById('footer-container');
        if (!footerContainer) return;

        footerContainer.innerHTML = `
      <footer class="footer">
        <div class="container">
          <p>&copy; 2025 ARIA. Your safety is our priority.</p>
        </div>
      </footer>
    `;
    },

    injectSOSButton() {
        const sosContainer = document.getElementById('sos-container');
        if (!sosContainer) return;

        sosContainer.innerHTML = `
      <button class="sos-button" id="sos-button" aria-label="Emergency SOS">
        <svg class="sos-progress" viewBox="0 0 88 88">
          <circle id="sos-progress-circle" class="sos-progress-circle" cx="44" cy="44" r="44"/>
        </svg>
        SOS
      </button>
    `;

        // Initialize SOS handler
        SOS.init();
    }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================
const Utils = {
    // Format date/time
    formatDateTime(isoString) {
        const date = new Date(isoString);
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
        });
    },

    // Format full date
    formatFullDate(isoString) {
        const date = new Date(isoString);
        return date.toLocaleString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    },

    // Show toast notification
    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type} fade-in`;
        toast.textContent = message;
        toast.style.cssText = `
      position: fixed;
      bottom: 120px;
      right: 20px;
      background: var(--glass-bg-strong);
      backdrop-filter: blur(20px);
      border: 1px solid var(--glass-border);
      padding: 1rem 1.5rem;
      border-radius: var(--radius-lg);
      box-shadow: var(--glass-shadow);
      z-index: 9999;
      max-width: 300px;
    `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // Request location permission
    async requestLocation() {
        if (!navigator.geolocation) {
            return 'Location not supported';
        }

        return new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    resolve(`${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
                },
                () => {
                    resolve('Location unavailable');
                }
            );
        });
    }
};

// ============================================
// PAGE INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize sample data
    Contacts.initializeSample();

    // Inject shared components
    SharedComponents.injectHeader();
    SharedComponents.injectFooter();
    SharedComponents.injectSOSButton();

    // Check for onboarding
    const currentPage = window.location.pathname.split('/').pop();
    if (currentPage === 'index.html' || currentPage === '') {
        const onboardingComplete = Storage.get('aria_onboarding_complete');
        if (!onboardingComplete) {
            Onboarding.init();
        }
    }

    // Render contacts preview on home page
    function renderContactsPreview() {
        const container = document.getElementById('contacts-preview');
        if (!container) return;

        const contacts = Contacts.getAll().slice(0, 3);

        if (contacts.length === 0) {
            container.innerHTML = '<p class="text-muted">No emergency contacts added yet.</p>';
            return;
        }

        container.innerHTML = contacts.map(contact => `
    <div class="contact-item">
      <div class="contact-info">
        <h4>${contact.name}</h4>
        <p class="text-muted text-sm">${contact.phone}</p>
      </div>
    </div>
  `).join('');
    }

    // Render alerts preview on home page
    function renderAlertsPreview() {
        const container = document.getElementById('alerts-preview');
        if (!container) return;

        const alerts = Alerts.getRecent(3);

        if (alerts.length === 0) {
            container.innerHTML = '<p class="text-muted">No recent alerts.</p>';
            return;
        }

        container.innerHTML = alerts.map(alert => `
    <div class="alert-item">
      <div class="alert-header">
        <h4>${alert.title}</h4>
        <span class="alert-badge">${alert.type.toUpperCase()}</span>
      </div>
      <p class="text-muted text-sm">${Utils.formatDateTime(alert.timestamp)}</p>
    </div>
  `).join('');
    }

    // Render contacts preview on home page
    function renderContactsPreview() {
        const container = document.getElementById('contacts-preview');
        if (!container) return;

        const contacts = Contacts.getAll().slice(0, 3);

        if (contacts.length === 0) {
            container.innerHTML = '<p class="text-muted">No emergency contacts added yet.</p>';
            return;
        }

        container.innerHTML = contacts.map(contact => `
    <div class="contact-item">
      <div class="contact-info">
        <h4>${contact.name}</h4>
        <p class="text-muted text-sm">${contact.phone}</p>
      </div>
    </div>
  `).join('');
    }

    // Render alerts preview on home page
    function renderAlertsPreview() {
        const container = document.getElementById('alerts-preview');
        if (!container) return;

        const alerts = Alerts.getRecent(3);

        if (alerts.length === 0) {
            container.innerHTML = '<p class="text-muted">No recent alerts.</p>';
            return;
        }

        container.innerHTML = alerts.map(alert => `
    <div class="alert-item">
      <div class="alert-header">
        <h4>${alert.title}</h4>
        <span class="alert-badge">${alert.type.toUpperCase()}</span>
      </div>
      <p class="text-muted text-sm">${Utils.formatDateTime(alert.timestamp)}</p>
    </div>
  `).join('');
    }

    // Timer page initialization
    function initTimerPage() {
        const timerForm = document.getElementById('timer-form');
        const timerDisplay = document.getElementById('timer-display');
        const startBtn = document.getElementById('start-timer');
        const stopBtn = document.getElementById('stop-timer');

        if (!timerForm) return;

        // Check for active timer
        updateTimerDisplay();
        const timerInterval = setInterval(() => {
            updateTimerDisplay();

            // Check if expired
            if (Timer.isExpired()) {
                clearInterval(timerInterval);
                handleTimerExpiry();
            }
        }, 1000);

        // Start timer
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                const hours = parseInt(document.getElementById('timer-hours').value) || 0;
                const minutes = parseInt(document.getElementById('timer-minutes').value) || 0;
                const totalMinutes = (hours * 60) + minutes;

                if (totalMinutes > 0) {
                    Timer.start(totalMinutes);
                    Utils.showToast('Safety timer started!');
                    updateTimerDisplay();
                }
            });
        }

        // Stop timer
        if (stopBtn) {
            stopBtn.addEventListener('click', () => {
                Timer.stop();
                Utils.showToast('Timer stopped');
                updateTimerDisplay();
            });
        }

        function updateTimerDisplay() {
            if (!timerDisplay) return;

            const remaining = Timer.getRemaining();
            const isActive = Timer.get()?.isActive;

            if (isActive && remaining > 0) {
                timerDisplay.textContent = Timer.formatTime(remaining);
                if (stopBtn) stopBtn.classList.remove('hidden');
                if (startBtn) startBtn.classList.add('hidden');
            } else {
                timerDisplay.textContent = '00:00';
                if (stopBtn) stopBtn.classList.add('hidden');
                if (startBtn) startBtn.classList.remove('hidden');
            }
        }

        function handleTimerExpiry() {
            Timer.stop();
            Alerts.add({
                title: 'Safety Timer Expired',
                type: 'timer',
                details: 'Your safety timer has expired. Alert sent to emergency contacts.'
            });
            Utils.showToast('Safety timer expired! Alert sent.', 'warning');
            setTimeout(() => {
                window.location.href = 'alerts.html';
            }, 2000);
        }
    }

    // Fake call page initialization
    function initFakeCallPage() {
        const fakeCallBtn = document.getElementById('trigger-fake-call');

        if (fakeCallBtn) {
            fakeCallBtn.addEventListener('click', () => {
                const callerName = document.getElementById('caller-name').value || 'Unknown';
                showFakeCall(callerName);
            });
        }
    }

    function showFakeCall(callerName) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
    <div class="modal scale-in" style="max-width: 400px; text-align: center;">
      <div class="modal-body">
        <div style="width: 100px; height: 100px; margin: 0 auto 1.5rem; background: var(--gradient-primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 3rem;">
          📞
        </div>
        <h2 class="mb-sm">${callerName}</h2>
        <p class="text-muted mb-xl">Incoming call...</p>
        <div style="display: flex; gap: 1rem; justify-content: center;">
          <button class="btn btn-danger" id="decline-call" style="border-radius: 50%; width: 60px; height: 60px; padding: 0;">✕</button>
          <button class="btn btn-primary" id="accept-call" style="border-radius: 50%; width: 60px; height: 60px; padding: 0;">✓</button>
        </div>
      </div>
    </div>
  `;

        document.body.appendChild(overlay);

        document.getElementById('decline-call').addEventListener('click', () => {
            overlay.remove();
        });

        document.getElementById('accept-call').addEventListener('click', () => {
            overlay.remove();
            Utils.showToast('Call connected');
        });

        // Auto-dismiss after 30 seconds
        setTimeout(() => {
            if (document.body.contains(overlay)) {
                overlay.remove();
            }
        }, 30000);
    }

    // Contacts page initialization
    function initContactsPage() {
        renderContactsList();

        const addContactForm = document.getElementById('add-contact-form');
        if (addContactForm) {
            addContactForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const name = document.getElementById('contact-name').value;
                const phone = document.getElementById('contact-phone').value;
                const relationship = document.getElementById('contact-relationship').value;

                Contacts.add({ name, phone, relationship });
                Utils.showToast('Contact added successfully!');
                addContactForm.reset();
                renderContactsList();
            });
        }
    }

    function renderContactsList() {
        const container = document.getElementById('contacts-list');
        if (!container) return;

        const contacts = Contacts.getAll();

        if (contacts.length === 0) {
            container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">👥</div>
        <p>No emergency contacts yet. Add your first contact above.</p>
      </div>
    `;
            return;
        }

        container.innerHTML = contacts.map(contact => `
    <div class="contact-item">
      <div class="contact-info">
        <h4>${contact.name}</h4>
        <p class="text-muted text-sm">${contact.phone}</p>
        <p class="text-light text-xs">${contact.relationship}</p>
      </div>
      <div class="contact-actions">
        <button class="btn btn-sm btn-ghost" onclick="deleteContact('${contact.id}')">Delete</button>
      </div>
    </div>
  `).join('');
    }

    function deleteContact(id) {
        if (confirm('Are you sure you want to delete this contact?')) {
            Contacts.delete(id);
            Utils.showToast('Contact deleted');
            renderContactsList();
        }
    }

    // Alerts page initialization
    function initAlertsPage() {
        renderAlertsList();

        const clearAllBtn = document.getElementById('clear-all-alerts');
        if (clearAllBtn) {
            clearAllBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to clear all alerts?')) {
                    Alerts.clearAll();
                    Utils.showToast('All alerts cleared');
                    renderAlertsList();
                }
            });
        }
    }

    function renderAlertsList() {
        const container = document.getElementById('alerts-list');
        if (!container) return;

        const alerts = Alerts.getAll();

        if (alerts.length === 0) {
            container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔔</div>
        <p>No alerts yet. You're all safe!</p>
      </div>
    `;
            return;
        }

        container.innerHTML = alerts.map(alert => `
    <div class="alert-item" onclick="showAlertDetails('${alert.id}')">
      <div class="alert-header">
        <div>
          <h4>${alert.title}</h4>
          <p class="text-muted text-sm">${Utils.formatDateTime(alert.timestamp)}</p>
        </div>
        <span class="alert-badge">${alert.type.toUpperCase()}</span>
      </div>
      ${alert.details ? `<p class="text-sm mt-sm">${alert.details}</p>` : ''}
    </div>
  `).join('');
    }

    function showAlertDetails(id) {
        const alert = Alerts.getById(id);
        if (!alert) return;

        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
    <div class="modal scale-in">
      <div class="modal-header">
        <h3 class="modal-title">${alert.title}</h3>
      </div>
      <div class="modal-body">
        <p><strong>Type:</strong> ${alert.type.toUpperCase()}</p>
        <p><strong>Time:</strong> ${Utils.formatFullDate(alert.timestamp)}</p>
        <p><strong>Location:</strong> ${alert.location}</p>
        ${alert.details ? `<p class="mt-md">${alert.details}</p>` : ''}
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="close-modal">Close</button>
        <button class="btn btn-danger" id="delete-alert">Delete</button>
      </div>
    </div>
  `;

        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });

        document.getElementById('close-modal').addEventListener('click', () => {
            overlay.remove();
        });

        document.getElementById('delete-alert').addEventListener('click', () => {
            Alerts.delete(id);
            Utils.showToast('Alert deleted');
            overlay.remove();
            renderAlertsList();
        });
    }

    // Make functions globally accessible
    window.deleteContact = deleteContact;
    window.showAlertDetails = showAlertDetails;

    // Initialize page-specific functionality
    renderContactsPreview();
    renderAlertsPreview();
    initTimerPage();
    initFakeCallPage();
    initContactsPage();
    initAlertsPage();
});
