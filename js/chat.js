/**
 * SKP Travels - Chat Module
 * AI Assistant for van booking queries - Smart Local Chatbot
 * Works on GitHub Pages without requiring a backend
 */

const Chat = {
    messages: [],

    // Knowledge base for smart responses
    knowledge: {
        van: {
            keywords: ['van', 'vehicle', 'bus', 'seater', 'capacity', 'seats'],
            response: "🚐 **Our Premium Van Details:**\n\n• **Capacity:** 22 comfortable seats\n• **AC:** Fully air-conditioned\n• **Features:** Music system, charging points, GPS tracking\n• **Safety:** First aid kit, experienced driver\n• **Condition:** Well-maintained and sanitized regularly\n\nWould you like to book this van? Visit our **Book Van** page!"
        },
        pricing: {
            keywords: ['price', 'cost', 'rate', 'charge', 'fare', 'how much', 'pricing', 'rupee', 'rs', '₹'],
            response: "💰 **SKP Travels Pricing:**\n\n**Local Trips:**\n• ₹2,500 - ₹4,000 per day\n\n**Outstation Trips:**\n• ₹15-18 per km\n• Minimum: 250 km/day\n\n**Includes:** Driver, fuel (outstation), permits\n**Excludes:** Tolls, parking, driver food/stay\n\nFor exact quotes, please contact us at 📞 +91 98437 75939"
        },
        booking: {
            keywords: ['book', 'reserve', 'booking', 'available', 'availability', 'how to book'],
            response: "📅 **How to Book:**\n\n1️⃣ Go to our **Book Van** page\n2️⃣ Check the calendar (🟢 Green = Available, 🔴 Red = Booked)\n3️⃣ Fill in your trip details\n4️⃣ Submit booking request\n5️⃣ Get confirmation via WhatsApp!\n\n👉 [Book Now](booking.html) or call 📞 +91 98437 75939"
        },
        contact: {
            keywords: ['contact', 'phone', 'call', 'whatsapp', 'email', 'reach', 'number', 'mobile'],
            response: "📞 **Contact SKP Travels:**\n\n👤 **Owner:** S.K.Panneerselvam\n📱 **Phone/WhatsApp:** +91 98437 75939\n📧 **Email:** nishithisth@gmail.com\n📍 **Location:** Arasarkulam, Aranthangi, Pudukkottai, Tamil Nadu\n⏰ **Available:** 6 AM - 10 PM daily\n\nFeel free to call or WhatsApp us anytime!"
        },
        routes: {
            keywords: ['route', 'trip', 'temple', 'tour', 'ooty', 'kodaikanal', 'tirupati', 'rameshwaram', 'beach', 'hill', 'pilgrimage', 'destination', 'place', 'where'],
            response: "🗺️ **Popular Routes & Destinations:**\n\n⛪ **Temple Tours:**\n• Tirupati, Rameshwaram, Madurai Meenakshi\n\n🏔️ **Hill Stations:**\n• Ooty, Kodaikanal, Munnar\n\n🏖️ **Beach Tours:**\n• Pondicherry, Mahabalipuram\n\n🎉 **Events:**\n• Weddings, Corporate trips, Family outings\n\nTell us your destination and we'll plan your trip!"
        },
        driver: {
            keywords: ['driver', 'safe', 'safety', 'experience', 'professional'],
            response: "👨‍✈️ **Our Driver:**\n\n• Professional and courteous\n• Years of experience in long-distance travel\n• Familiar with all major routes in Tamil Nadu\n• Committed to safe and comfortable journeys\n• GPS-tracked for your peace of mind\n\nYour safety is our priority! 🛡️"
        },
        features: {
            keywords: ['feature', 'facility', 'amenity', 'ac', 'air condition', 'music', 'charging', 'comfort'],
            response: "✨ **Van Features & Amenities:**\n\n❄️ **AC:** Powerful air conditioning\n🎵 **Music System:** Premium audio\n🔌 **Charging:** USB charging points\n📍 **GPS:** Real-time tracking\n💺 **Seats:** Comfortable push-back seats\n🧹 **Clean:** Sanitized before every trip\n🩹 **First Aid:** Emergency kit available\n\nTravel in comfort with SKP Travels!"
        },
        greeting: {
            keywords: ['hi', 'hello', 'hey', 'good morning', 'good evening', 'good afternoon', 'namaste'],
            response: "Hello! 👋 Welcome to SKP Travels!\n\nI'm here to help you with:\n• 🚐 Van details & features\n• 💰 Pricing information\n• 📅 Booking assistance\n• 🗺️ Popular routes\n• 📞 Contact information\n\nWhat would you like to know?"
        },
        thanks: {
            keywords: ['thank', 'thanks', 'thank you', 'appreciate'],
            response: "You're welcome! 😊\n\nWe're always happy to help! If you have more questions, feel free to ask.\n\nFor immediate assistance:\n📞 Call/WhatsApp: +91 98437 75939\n\nHave a great day! 🚐✨"
        }
    },

    greeting: "Hello! 👋 Welcome to SKP Travels. I'm your booking assistant. How can I help you with your van booking today?\n\nYou can ask me about:\n• 🚐 Van details\n• 💰 Pricing\n• 📅 How to book\n• 🗺️ Popular routes\n• 📞 Contact info",

    init(containerId) {
        this.container = document.getElementById(containerId);
        if (this.container) {
            this.messagesEl = this.container.querySelector('.chat-messages');
            this.inputEl = this.container.querySelector('.chat-input');
            this.sendBtn = this.container.querySelector('.chat-send-btn');
            this.bindEvents();
            this.addMessage(this.greeting, 'bot');
        }
    },

    bindEvents() {
        this.sendBtn?.addEventListener('click', () => this.sendMessage());
        this.inputEl?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        this.container.querySelectorAll('.quick-action-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const query = btn.textContent;
                this.addMessage(query, 'user');
                this.processQuery(query);
            });
        });
    },

    sendMessage() {
        const message = this.inputEl.value.trim();
        if (!message) return;
        this.addMessage(message, 'user');
        this.inputEl.value = '';
        this.processQuery(message);
    },

    addMessage(text, sender) {
        const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const messageEl = document.createElement('div');
        messageEl.className = `chat-message ${sender}`;

        // Convert markdown-style bold to HTML
        let formattedText = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');

        messageEl.innerHTML = `${formattedText}<div class="time">${time}</div>`;
        this.messagesEl.appendChild(messageEl);
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    },

    showTyping() {
        const typing = document.createElement('div');
        typing.className = 'chat-message bot typing-indicator';
        typing.innerHTML = '<span></span><span></span><span></span>';
        typing.id = 'typing';
        this.messagesEl.appendChild(typing);
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    },

    hideTyping() {
        document.getElementById('typing')?.remove();
    },

    findBestMatch(query) {
        const lowerQuery = query.toLowerCase();
        let bestMatch = null;
        let maxScore = 0;

        for (const [category, data] of Object.entries(this.knowledge)) {
            let score = 0;
            for (const keyword of data.keywords) {
                if (lowerQuery.includes(keyword.toLowerCase())) {
                    score += keyword.length; // Longer matches score higher
                }
            }
            if (score > maxScore) {
                maxScore = score;
                bestMatch = data.response;
            }
        }

        return bestMatch;
    },

    processQuery(query) {
        this.showTyping();

        // Simulate typing delay for natural feel
        setTimeout(() => {
            this.hideTyping();

            const response = this.findBestMatch(query);

            if (response) {
                this.addMessage(response, 'bot');
            } else {
                // Default response for unrecognized queries
                const defaultResponse = "I'd be happy to help! 😊\n\nFor specific inquiries, please:\n\n📞 **Call/WhatsApp:** +91 98437 75939\n📧 **Email:** nishithisth@gmail.com\n\nOr try asking about:\n• Van details & features\n• Pricing information\n• How to book\n• Popular routes\n• Contact details\n\nOur team is available 6 AM - 10 PM daily!";
                this.addMessage(defaultResponse, 'bot');
            }
        }, 800 + Math.random() * 500); // Random delay between 800-1300ms
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('chat-container')) {
        Chat.init('chat-container');
    }
});

window.Chat = Chat;
