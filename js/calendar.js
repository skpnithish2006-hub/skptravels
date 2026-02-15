/**
 * SKP Travel - Calendar Module (Firebase-aware)
 * Interactive booking calendar with availability display
 * 
 * Features:
 * - Shows available, booked, and selected dates
 * - Loads confirmed booking dates from Firestore (if available)
 * - Disabled dates prevent double-booking
 * - No localStorage dependency for booking data
 * 
 * Calendar Legend:
 * - Green: Available (can select)
 * - Red: Booked/Confirmed (disabled)
 * - Blue: Selected (current selection)
 * - Gray: Past dates (disabled)
 */

const Calendar = {
    currentDate: new Date(),
    selectedDate: null,
    bookedDates: [], // Will be populated from Firestore if available

    init(containerId) {
        this.container = document.getElementById(containerId);
        if (this.container) {
            // Try to load confirmed dates from Firestore
            this.loadBookedDatesFromFirestore();
            this.render();
            this.bindEvents();
        }
    },

    /**
     * Load confirmed booking dates from Firestore or localStorage
     * Falls back gracefully if Firebase isn't loaded
     */
    loadBookedDatesFromFirestore() {
        // Check if Firebase/Firestore is available and properly configured
        let firebaseReady = false;
        try {
            firebaseReady = (typeof firebase !== 'undefined' &&
                window.db &&
                typeof db.collection === 'function' &&
                typeof firebaseConfig !== 'undefined' &&
                firebaseConfig.apiKey !== 'YOUR_API_KEY');
        } catch (e) {
            firebaseReady = false;
        }

        if (firebaseReady) {
            try {
                db.collection('bookings')
                    .where('status', '==', 'confirmed')
                    .onSnapshot((snapshot) => {
                        this.bookedDates = [];
                        snapshot.forEach((doc) => {
                            const data = doc.data();
                            if (data.travelDate && !this.bookedDates.includes(data.travelDate)) {
                                this.bookedDates.push(data.travelDate);
                            }
                        });
                        this.render();
                    }, (error) => {
                        console.warn('Calendar: Firestore error, loading from localStorage:', error.message);
                        this.loadBookedDatesFromLocalStorage();
                    });
            } catch (e) {
                console.warn('Calendar: Firestore not available, using localStorage');
                this.loadBookedDatesFromLocalStorage();
            }
        } else {
            // Fallback: load from localStorage
            this.loadBookedDatesFromLocalStorage();
        }
    },

    /**
     * Load booked dates from localStorage (fallback)
     * Reads all bookings with status 'confirmed' or 'pending'
     */
    loadBookedDatesFromLocalStorage() {
        try {
            const bookings = JSON.parse(localStorage.getItem('skp_bookings') || '[]');
            this.bookedDates = [];
            bookings.forEach(b => {
                // Show confirmed bookings as red (booked)
                if (b.status === 'confirmed' && b.travelDate && !this.bookedDates.includes(b.travelDate)) {
                    this.bookedDates.push(b.travelDate);
                }
            });
            this.render();
        } catch (e) {
            console.warn('Calendar: Could not load from localStorage:', e);
        }
    },

    render() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(this.currentDate);

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();

        let daysHtml = '';

        // Empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            daysHtml += '<div class="calendar-day disabled"></div>';
        }

        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const date = new Date(year, month, day);
            const isPast = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
            const isToday = date.toDateString() === today.toDateString();
            const isBooked = this.bookedDates.includes(dateStr);
            const isSelected = this.selectedDate === dateStr;

            let classes = 'calendar-day';
            let title = '';

            if (isPast) {
                classes += ' disabled';
                title = 'Past date';
            } else if (isBooked) {
                classes += ' booked';
                title = 'Already booked - not available';
            } else {
                classes += ' available';
                title = 'Available - click to select';
            }

            if (isToday) classes += ' today';
            if (isSelected) classes += ' selected';

            daysHtml += `<div class="${classes}" data-date="${dateStr}" title="${title}">${day}</div>`;
        }

        this.container.innerHTML = `
            <div class="calendar-header">
                <h3 class="calendar-title">${monthName}</h3>
                <div class="calendar-nav">
                    <button class="calendar-nav-btn" data-action="prev" aria-label="Previous month">←</button>
                    <button class="calendar-nav-btn" data-action="next" aria-label="Next month">→</button>
                </div>
            </div>
            <div class="calendar-weekdays">
                <div class="calendar-weekday">Sun</div>
                <div class="calendar-weekday">Mon</div>
                <div class="calendar-weekday">Tue</div>
                <div class="calendar-weekday">Wed</div>
                <div class="calendar-weekday">Thu</div>
                <div class="calendar-weekday">Fri</div>
                <div class="calendar-weekday">Sat</div>
            </div>
            <div class="calendar-days">${daysHtml}</div>
            <div class="calendar-legend">
                <div class="legend-item"><span class="legend-dot available"></span> Available</div>
                <div class="legend-item"><span class="legend-dot booked"></span> Booked</div>
                <div class="legend-item"><span class="legend-dot selected"></span> Selected</div>
            </div>
            <div class="calendar-note" style="margin-top: 0.75rem; padding: 0.75rem; background: var(--bg-surface); border-radius: var(--radius-md); font-size: 0.8rem; color: var(--text-secondary);">
                <strong>Note:</strong> Red dates are already confirmed and unavailable. Select a green date for your booking.
            </div>
        `;
    },

    bindEvents() {
        this.container.addEventListener('click', (e) => {
            if (e.target.matches('[data-action="prev"]')) {
                this.currentDate.setMonth(this.currentDate.getMonth() - 1);
                this.render();
            } else if (e.target.matches('[data-action="next"]')) {
                this.currentDate.setMonth(this.currentDate.getMonth() + 1);
                this.render();
            } else if (e.target.matches('.calendar-day.available')) {
                this.selectDate(e.target.dataset.date);
            } else if (e.target.matches('.calendar-day.booked')) {
                if (typeof SKP !== 'undefined' && SKP.Toast) {
                    SKP.Toast.warning('This date is already booked. Please select another date.');
                } else {
                    alert('This date is already booked. Please select another date.');
                }
            }
        });
    },

    selectDate(dateStr) {
        this.selectedDate = dateStr;
        this.render();

        // Update form fields if they exist
        const dateInput = document.getElementById('travel-date');
        if (dateInput) {
            const date = new Date(dateStr);
            if (typeof SKP !== 'undefined' && SKP.Utils && SKP.Utils.formatShortDate) {
                dateInput.value = SKP.Utils.formatShortDate(date);
            } else {
                dateInput.value = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            }
        }

        // Also update the HTML date input if exists
        const travelDateInput = document.getElementById('travel-date-input');
        if (travelDateInput) {
            travelDateInput.value = dateStr;
        }

        // Dispatch custom event
        window.dispatchEvent(new CustomEvent('dateSelected', { detail: { date: dateStr } }));
    },

    /**
     * Add a date to the booked list
     */
    addBookedDate(dateStr) {
        if (!this.bookedDates.includes(dateStr)) {
            this.bookedDates.push(dateStr);
            this.render();
        }
    },

    /**
     * Remove a date from the booked list
     */
    removeBookedDate(dateStr) {
        this.bookedDates = this.bookedDates.filter(d => d !== dateStr);
        this.render();
    },

    /**
     * Check if a date is booked
     */
    isDateBooked(dateStr) {
        return this.bookedDates.includes(dateStr);
    },

    /**
     * Get the currently selected date
     */
    getSelectedDate() {
        return this.selectedDate;
    },

    /**
     * Clear the selected date
     */
    clearSelection() {
        this.selectedDate = null;
        this.render();
    }
};

// Initialize calendar if container exists
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('booking-calendar')) {
        // Small delay to ensure Firebase is initialized
        setTimeout(() => {
            Calendar.init('booking-calendar');
        }, 100);
    }
});

// Expose Calendar globally
window.Calendar = Calendar;
