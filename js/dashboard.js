/**
 * SKP Travels - Dashboard Module (Firebase Firestore)
 * Admin dashboard for managing van bookings in real-time
 * 
 * Features:
 * - Real-time Firestore listener for ALL bookings
 * - Accept/Reject booking requests (updates Firestore)
 * - WhatsApp click-to-chat for manual confirmation
 * - Works across ANY device or browser
 * - No localStorage/sessionStorage for booking data
 * 
 * Firestore Collection: "bookings"
 * Document fields:
 *   - customerName (string)
 *   - phone (string)
 *   - travelDate (string)
 *   - pickupLocation (string)
 *   - dropLocation (string)
 *   - passengers (string)
 *   - status (string: pending | confirmed | rejected)
 *   - timestamp (server timestamp)
 *   - createdAt (ISO string)
 */

const Dashboard = {
    isAuthenticated: false,
    bookings: [],
    unsubscribe: null, // Firestore real-time listener unsubscribe function

    // Owner details
    ownerName: 'S.K.Panneerselvam',
    ownerWhatsApp: '+919843775939',

    init() {
        this.loginModal = document.getElementById('login-modal');
        this.dashboardContent = document.getElementById('dashboard-content');
        this.loginForm = document.getElementById('login-form');

        if (this.loginForm) {
            this.loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }

        // Check if already logged in (session only - NOT for booking data)
        if (sessionStorage.getItem('adminLoggedIn')) {
            this.showDashboard();
        } else {
            this.showLoginModal();
        }
    },

    showLoginModal() {
        if (this.loginModal) this.loginModal.classList.add('active');
        if (this.dashboardContent) this.dashboardContent.style.display = 'none';
        // Stop listening when logged out
        this.stopListening();
    },

    hideLoginModal() {
        if (this.loginModal) this.loginModal.classList.remove('active');
    },

    handleLogin() {
        const password = document.getElementById('admin-password')?.value;
        if (password === 'skp2006') {
            sessionStorage.setItem('adminLoggedIn', 'true');
            this.isAuthenticated = true;
            this.hideLoginModal();
            this.showDashboard();
            this.safeToast('success', 'Welcome back!');
        } else {
            this.safeToast('error', 'Invalid password');
        }
    },

    /**
     * Safe toast helper - prevents errors if SKP.Toast isn't loaded yet
     */
    safeToast(type, message) {
        if (typeof SKP !== 'undefined' && SKP.Toast && typeof SKP.Toast[type] === 'function') {
            SKP.Toast[type](message);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    },

    logout() {
        sessionStorage.removeItem('adminLoggedIn');
        this.isAuthenticated = false;
        this.showLoginModal();
        this.safeToast('success', 'Logged out successfully');
    },

    /**
     * Show dashboard and start real-time Firestore listener
     */
    showDashboard() {
        if (this.dashboardContent) {
            this.dashboardContent.style.display = 'block';
            this.startListening();
        }
    },

    /**
     * Start real-time Firestore listener OR load from localStorage
     * If Firebase is configured, fetches ALL bookings in real-time
     * Otherwise falls back to localStorage
     */
    startListening() {
        // Stop any existing listener first
        this.stopListening();

        // Check if Firebase is properly configured
        const firebaseReady = (() => {
            try {
                return (typeof firebase !== 'undefined' &&
                    typeof db !== 'undefined' &&
                    db &&
                    typeof db.collection === 'function' &&
                    typeof firebaseConfig !== 'undefined' &&
                    firebaseConfig.apiKey !== 'YOUR_API_KEY');
            } catch (e) {
                return false;
            }
        })();

        if (firebaseReady) {
            // Use Firebase real-time listener
            try {
                this.unsubscribe = db.collection('bookings')
                    .orderBy('timestamp', 'desc')
                    .onSnapshot((snapshot) => {
                        this.bookings = [];
                        snapshot.forEach((doc) => {
                            this.bookings.push({
                                id: doc.id,
                                ...doc.data()
                            });
                        });

                        this.updateStats();
                        this.renderBookings();

                        const syncText = document.querySelector('.sync-text');
                        if (syncText) {
                            syncText.textContent = `Live · ${this.bookings.length} booking${this.bookings.length !== 1 ? 's' : ''} synced (Cloud)`;
                        }
                    }, (error) => {
                        console.error('Firestore listener error:', error);
                        this.safeToast('error', 'Firebase error. Loading from local storage...');
                        this.loadFromLocalStorage();
                    });
            } catch (error) {
                console.error('Failed to start Firestore listener:', error);
                this.loadFromLocalStorage();
            }
        } else {
            // Use localStorage fallback
            console.log('📦 Firebase not configured. Using localStorage.');
            this.loadFromLocalStorage();
        }
    },

    /**
     * Load bookings from localStorage (fallback)
     */
    loadFromLocalStorage() {
        try {
            this.bookings = JSON.parse(localStorage.getItem('skp_bookings') || '[]');
            this.updateStats();
            this.renderBookings();

            const syncText = document.querySelector('.sync-text');
            if (syncText) {
                syncText.textContent = `Local · ${this.bookings.length} booking${this.bookings.length !== 1 ? 's' : ''} stored`;
            }
        } catch (e) {
            console.error('localStorage read error:', e);
            this.bookings = [];
            this.updateStats();
            this.renderBookings();
        }
    },

    /**
     * Stop the Firestore real-time listener
     */
    stopListening() {
        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }
    },

    /**
     * Update dashboard statistics
     */
    updateStats() {
        const total = this.bookings.length;
        const pending = this.bookings.filter(b => b.status === 'pending').length;
        const confirmed = this.bookings.filter(b => b.status === 'confirmed').length;

        const statTotal = document.getElementById('stat-total');
        const statPending = document.getElementById('stat-pending');
        const statConfirmed = document.getElementById('stat-confirmed');

        if (statTotal) this.animateCounter(statTotal, total);
        if (statPending) this.animateCounter(statPending, pending);
        if (statConfirmed) this.animateCounter(statConfirmed, confirmed);
    },

    /**
     * Simple counter animation for stats
     */
    animateCounter(element, target) {
        const current = parseInt(element.textContent) || 0;
        if (current === target) return;
        element.textContent = target;
        element.style.transform = 'scale(1.2)';
        element.style.transition = 'transform 0.3s ease';
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 300);
    },

    /**
     * Render bookings table
     * Shows: Customer, Phone, Travel Date, Pickup, Drop, Status, Actions
     */
    renderBookings() {
        const tbody = document.getElementById('bookings-table');
        if (!tbody) return;

        if (this.bookings.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                        <div style="font-size: 3rem; margin-bottom: 1rem;">📭</div>
                        <strong>No booking requests yet</strong><br>
                        <span style="font-size: 0.875rem;">New bookings from any device will appear here in real-time.</span>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.bookings.map(b => {
            // Format travel date
            let formattedDate = 'Not set';
            if (b.travelDate) {
                try {
                    formattedDate = new Date(b.travelDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    });
                } catch (e) {
                    formattedDate = b.travelDate;
                }
            }

            // Format timestamp 
            let submittedAt = '';
            if (b.timestamp && b.timestamp.toDate) {
                submittedAt = b.timestamp.toDate().toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } else if (b.createdAt) {
                submittedAt = new Date(b.createdAt).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            }

            return `
                <tr>
                    <td>
                        <strong>${this.escapeHtml(b.customerName || b.name || 'Unknown')}</strong>
                        ${submittedAt ? `<br><small style="color: var(--text-secondary);">📅 ${submittedAt}</small>` : ''}
                    </td>
                    <td>
                        <a href="tel:${b.phone}">${this.escapeHtml(b.phone || '—')}</a>
                    </td>
                    <td>${formattedDate}</td>
                    <td>${this.escapeHtml(b.pickupLocation || b.destination || '—')}</td>
                    <td>${this.escapeHtml(b.dropLocation || '—')}</td>
                    <td><span class="status-badge ${b.status || 'pending'}">${this.formatStatus(b.status)}</span></td>
                    <td class="action-buttons">
                        ${this.renderActionButtons(b)}
                    </td>
                </tr>
            `;
        }).join('');
    },

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    },

    /**
     * Format status for display
     */
    formatStatus(status) {
        const statusMap = {
            'pending': '⏳ Pending',
            'confirmed': '✅ Confirmed',
            'rejected': '❌ Rejected'
        };
        return statusMap[status] || status || 'Pending';
    },

    /**
     * Render action buttons based on booking status
     */
    renderActionButtons(booking) {
        if (booking.status === 'pending') {
            return `
                <button class="action-btn accept" onclick="Dashboard.acceptBooking('${booking.id}')">
                    ✓ Accept
                </button>
                <button class="action-btn reject" onclick="Dashboard.rejectBooking('${booking.id}')">
                    ✕ Reject
                </button>
            `;
        } else if (booking.status === 'confirmed') {
            return `
                <button class="action-btn whatsapp" onclick="Dashboard.sendWhatsAppConfirmation('${booking.id}')" style="background: #25D366;">
                    💬 WhatsApp
                </button>
                <button class="action-btn reject" onclick="Dashboard.deleteBooking('${booking.id}')" style="font-size: 0.75rem;">
                    🗑️ Delete
                </button>
            `;
        } else if (booking.status === 'rejected') {
            return `
                <button class="action-btn accept" onclick="Dashboard.acceptBooking('${booking.id}')" style="font-size: 0.75rem;">
                    ↩️ Reopen
                </button>
                <button class="action-btn reject" onclick="Dashboard.deleteBooking('${booking.id}')" style="font-size: 0.75rem;">
                    🗑️ Delete
                </button>
            `;
        }
        return '<span style="color: var(--text-secondary);">—</span>';
    },

    /**
     * Check if Firebase is ready
     */
    isFirebaseReady() {
        try {
            return (typeof firebase !== 'undefined' &&
                typeof db !== 'undefined' &&
                db &&
                typeof db.collection === 'function' &&
                typeof firebaseConfig !== 'undefined' &&
                firebaseConfig.apiKey !== 'YOUR_API_KEY');
        } catch (e) {
            return false;
        }
    },

    /**
     * Update booking status in localStorage
     */
    updateLocalBooking(id, updates) {
        const bookings = JSON.parse(localStorage.getItem('skp_bookings') || '[]');
        const index = bookings.findIndex(b => b.id === id || b.id === parseInt(id));
        if (index !== -1) {
            Object.assign(bookings[index], updates);
            localStorage.setItem('skp_bookings', JSON.stringify(bookings));
        }
        this.loadFromLocalStorage();
    },

    /**
     * Accept a booking - updates Firestore or localStorage
     */
    async acceptBooking(id) {
        try {
            if (this.isFirebaseReady()) {
                await db.collection('bookings').doc(id).update({
                    status: 'confirmed'
                });
            } else {
                this.updateLocalBooking(id, { status: 'confirmed' });
            }
            this.safeToast('success', 'Booking confirmed! ✅');

            // Refresh calendar to show booked date as red
            if (typeof Calendar !== 'undefined' && Calendar.loadBookedDatesFromLocalStorage) {
                Calendar.loadBookedDatesFromLocalStorage();
            }

            // Auto-open WhatsApp confirmation
            this.sendWhatsAppConfirmation(id);
        } catch (error) {
            console.error('Accept booking error:', error);
            this.safeToast('error', 'Failed to update booking status');
        }
    },

    /**
     * Reject a booking - updates Firestore or localStorage
     */
    async rejectBooking(id) {
        try {
            if (this.isFirebaseReady()) {
                await db.collection('bookings').doc(id).update({
                    status: 'rejected'
                });
            } else {
                this.updateLocalBooking(id, { status: 'rejected' });
            }

            // Refresh calendar to remove booked date
            if (typeof Calendar !== 'undefined' && Calendar.loadBookedDatesFromLocalStorage) {
                Calendar.loadBookedDatesFromLocalStorage();
            }
            this.safeToast('warning', 'Booking rejected');
        } catch (error) {
            console.error('Reject booking error:', error);
            this.safeToast('error', 'Failed to update booking status');
        }
    },

    /**
     * Delete a booking from Firestore or localStorage
     */
    async deleteBooking(id) {
        if (!confirm('Are you sure you want to permanently delete this booking?')) return;

        try {
            if (this.isFirebaseReady()) {
                await db.collection('bookings').doc(id).delete();
            } else {
                const bookings = JSON.parse(localStorage.getItem('skp_bookings') || '[]');
                const filtered = bookings.filter(b => b.id !== id && b.id !== parseInt(id));
                localStorage.setItem('skp_bookings', JSON.stringify(filtered));
                this.loadFromLocalStorage();
            }
            this.safeToast('success', 'Booking deleted');
        } catch (error) {
            console.error('Delete booking error:', error);
            this.safeToast('error', 'Failed to delete booking');
        }
    },

    /**
     * Send WhatsApp confirmation message (Click-to-Chat)
     * Opens WhatsApp with pre-filled confirmation message to the customer
     */
    sendWhatsAppConfirmation(id) {
        const booking = this.bookings.find(b => b.id === id);
        if (!booking) return;

        const customerPhone = (booking.phone || '').replace(/\D/g, '');
        if (!customerPhone) {
            this.safeToast('error', 'No phone number available for this booking');
            return;
        }

        // Format date
        let formattedDate = 'your selected date';
        if (booking.travelDate) {
            try {
                formattedDate = new Date(booking.travelDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                });
            } catch (e) {
                formattedDate = booking.travelDate;
            }
        }

        const message = `✅ *Your booking is confirmed with SKP Travels!*

📅 Date: ${formattedDate}
📍 Pickup: ${booking.pickupLocation || 'As discussed'}
📍 Drop: ${booking.dropLocation || 'As discussed'}
👥 Passengers: ${booking.passengers || '—'}

Thank you for booking with us, ${booking.customerName || 'Customer'}! 🙏

For any queries, contact:
👤 ${this.ownerName}
📞 ${this.ownerWhatsApp}

🚐 SKP Travels - Your Journey, Our Van`;

        const whatsappUrl = `https://wa.me/${customerPhone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');

        this.safeToast('success', 'WhatsApp opened — please click Send');
    },

    /**
     * Legacy method for backwards compatibility
     */
    updateStatus(id, status) {
        if (status === 'confirmed') {
            this.acceptBooking(id);
        } else if (status === 'rejected') {
            this.rejectBooking(id);
        }
    }
};

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('dashboard-content') || document.getElementById('login-modal')) {
        Dashboard.init();
    }
});

// Expose Dashboard globally
window.Dashboard = Dashboard;
