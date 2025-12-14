// ================= SHARED VARIABLES =================
let events = JSON.parse(localStorage.getItem('events')) || [];
let participants = JSON.parse(localStorage.getItem('participants')) || [];
let attendance = JSON.parse(localStorage.getItem('attendance')) || {};
let users = JSON.parse(localStorage.getItem('users')) || [];
let pendingOfficials = JSON.parse(localStorage.getItem('pendingOfficials')) || [];

// ================= EVENTS =================
function loadEvents() {
    const list = document.getElementById('eventList');
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));

    if (!list) return;

    list.innerHTML = events.map((event, index) => {
        const isExpired = new Date(event.date) < new Date();
        return `
        <div class="feature-card event-card">
            <div class="event-info">
                <h3>${event.name}</h3>
                <p>${event.date}</p>
                <p>${event.desc || ''}</p>
            </div>
            ${currentUser && currentUser.role === 'official' ? `
                <div class="event-delete">
                    <button class="delete-btn" onclick="deleteEvent(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>` : ''}
            ${currentUser && currentUser.role === 'resident' ? `
                <div class="event-qr">
                    ${isExpired ? '<p>Event expired</p>' : `<button onclick="showQRCode(${event.id})">Show QR</button>`}
                </div>` : ''}
        </div>`;
    }).join('');
}

function deleteEvent(index) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'official') return;

    if (!confirm('Delete this event?')) return;

    events.splice(index, 1);
    localStorage.setItem('events', JSON.stringify(events));
    loadEvents();
    loadAttendance();
    loadReports();
}

// ================= ATTENDANCE (QR CODE ONLY) =================
function loadAttendance() {
    const select = document.getElementById('eventSelect');
    if (!select) return;

    select.innerHTML = '<option value="">Select Event</option>' +
        events.filter(e => new Date(e.date) >= new Date())
            .map(e => `<option value="${e.id}">${e.name}</option>`).join('');

    select.removeEventListener('change', generateQR);
    select.addEventListener('change', generateQR);
}

// Resident-side QR code popup
function showQRCode(eventId) {
    const qrContainer = document.getElementById('qrContainer');
    qrContainer.innerHTML = ''; // clear previous QR

    const attendanceURL = `${window.location.origin}${window.location.pathname}?event=${eventId}&resident=true`;

    QRCode.toCanvas(qrContainer, attendanceURL, { width: 250 }, (err) => {
        if (err) console.error(err);
        else {
            qrContainer.style.display = 'block';
        }
    });
}

// Handle automatic attendance recording from QR
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const eventFromQR = params.get('event');
    const isResidentScan = params.get('resident');

    if (eventFromQR && isResidentScan) {
        const user = JSON.parse(localStorage.getItem('currentUser'));

        if (!user || user.role !== 'resident') {
            localStorage.setItem('pendingEventAttendance', eventFromQR);
            window.location.href = 'login.html';
            return;
        }

        if (!attendance[eventFromQR]) attendance[eventFromQR] = [];

        // One-device lock: check if already registered
        if (!attendance[eventFromQR].includes(user.email)) {
            attendance[eventFromQR].push(user.email);
            localStorage.setItem('attendance', JSON.stringify(attendance));
            // Redirect to confirmation page
            window.location.href = `attendance_confirmation.html?event=${eventFromQR}`;
        } else {
            alert('⚠️ You already recorded attendance for this event.');
            window.location.href = 'dashboard.html';
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }
});

// ================= GENERATE QR FROM SELECT (FOR RESIDENT VIEW) =================
function generateQR() {
    const eventId = document.getElementById('eventSelect').value;
    if (!eventId) return;

    showQRCode(eventId);
}

// ================= RECORDS =================
function loadRecords() {
    const list = document.getElementById('recordList');
    if (!list) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || currentUser.role !== 'official') return;

    list.innerHTML = participants.map(p => `
        <div class="feature-card">
            <h3>${p.name}</h3>
            <p>${p.email}</p>
        </div>
    `).join('');
}

// ================= REPORTS =================
function loadReports() {
    const select = document.getElementById('reportEventSelect');
    if (!select) return;

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || currentUser.role !== 'official') return;

    select.innerHTML = '<option value="">Select Event</option>' +
        events.map(e => `<option value="${e.id}">${e.name}</option>`).join('');
}

// ================= ADMIN PANEL =================
function loadPendingOfficials() {
    const container = document.getElementById('pendingOfficialsList');
    if (!container) return;

    container.innerHTML = '';
    if (!pendingOfficials.length) {
        container.innerHTML = '<p>No pending officials.</p>';
        return;
    }

    pendingOfficials.forEach((user, index) => {
        const div = document.createElement('div');
        div.innerHTML = `${user.name} (${user.email}) <button onclick="approveOfficial(${index})">Approve</button>`;
        container.appendChild(div);
    });
}

function approveOfficial(index) {
    const user = pendingOfficials.splice(index, 1)[0];
    users.push(user);
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('pendingOfficials', JSON.stringify(pendingOfficials));
    loadPendingOfficials();
    alert(`${user.name} approved as official.`);
}
