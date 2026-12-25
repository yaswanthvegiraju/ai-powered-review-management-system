const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/* =====================
   CREATE REVIEWER
===================== */
async function createReviewer() {
    const name = document.getElementById("reviewerName").value.trim();
    const email = document.getElementById("reviewerEmail").value.trim();
    const password = document.getElementById("reviewerPassword").value;

    const res = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            name,
            email,
            password,
            role: "reviewer"
        })
    });

    const data = await res.json();
    alert(data.message || "Request completed");
    if (res.ok) {
        document.getElementById("reviewerName").value = "";
        document.getElementById("reviewerEmail").value = "";
        document.getElementById("reviewerPassword").value = "";
    }
}

/* =====================
   CREATE EVENT
===================== */
async function createEventHandler() {
    const title = document.getElementById("eventTitle").value.trim();
    const type = document.getElementById("eventType").value;
    const description = document.getElementById("eventDesc").value.trim();

    const res = await fetch("http://localhost:5000/api/events/create", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            title,
            type,
            description
        })
    });

    const data = await res.json();
    alert(data.message || "Request completed");
    if (res.ok) {
        document.getElementById("eventTitle").value = "";
        document.getElementById("eventDesc").value = "";
        loadEvents();
    }
}

/* =====================
   LOAD EVENTS
===================== */
async function loadEvents() {
    const [eventsRes, reviewersRes] = await Promise.all([
        fetch("http://localhost:5000/api/events/all", {
            headers: { "Authorization": `Bearer ${token}` }
        }),
        fetch("http://localhost:5000/api/events/reviewers", {
            headers: { "Authorization": `Bearer ${token}` }
        })
    ]);

    if (!eventsRes.ok) {
        const err = await eventsRes.json().catch(() => ({}));
        alert(err.message || "Failed to load events");
        return;
    }

    const data = await eventsRes.json();
    const reviewers = reviewersRes.ok ? await reviewersRes.json() : [];

    const container = document.getElementById("eventList");
    container.innerHTML = "";

    data.forEach(event => {
        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `
    <h4>${escapeHtml(event.title)}</h4>
    <p><strong>Code:</strong> ${escapeHtml(event.eventCode)}</p>
    <p><strong>Type:</strong> ${escapeHtml(event.type)}</p>
    <p><strong>Status:</strong> ${escapeHtml(event.status)}</p>
    <p><strong>Assigned Reviewers:</strong>
    ${event.reviewers && event.reviewers.length > 0
        ? event.reviewers.map(r => escapeHtml(r.name)).join(", ")
        : "None"}
</p>
    <select id="reviewer-${escapeHtml(event._id)}">
        <option value="">Select Reviewer</option>
    </select>

    <button onclick="assignReviewerToEvent('${escapeHtml(event._id)}')">
        Assign Reviewer
    </button>

    <br><br>

    <button onclick="updateStatus('${escapeHtml(event._id)}','active')">
        Set Active
    </button>

    <button onclick="updateStatus('${escapeHtml(event._id)}','completed')">
        Set Completed
    </button>
`;

        container.appendChild(card);

        const select = document.getElementById(`reviewer-${event._id}`);
        reviewers.forEach(reviewer => {
            const option = document.createElement("option");
            option.value = reviewer._id;
            option.textContent = `${reviewer.name} (${reviewer.email})`;
            select.appendChild(option);
        });
    });
}

/* =====================
   UPDATE STATUS
===================== */
async function updateStatus(eventId, status) {
    const res = await fetch("http://localhost:5000/api/events/status", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ eventId, status })
    });

    const data = await res.json();
    alert(data.message);
    loadEvents();
}

async function assignReviewerToEvent(eventId) {
    const reviewerId = document
        .getElementById(`reviewer-${eventId}`)
        .value;

    if (!reviewerId) {
        alert("Please select a reviewer");
        return;
    }

    const res = await fetch(
        "http://localhost:5000/api/events/assign-reviewer",
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                eventId,
                reviewerId
            })
        }
    );

    const data = await res.json();
    alert(data.message);
    if (res.ok) {
        loadEvents();
    }
}

function showSection(sectionId) {
    const sections = document.querySelectorAll(".section");

    sections.forEach(sec => {
        sec.classList.add("hidden");
    });

    document.getElementById(sectionId)
        .classList.remove("hidden");

    if (sectionId === "viewEventsSection") {
        loadEvents();
    }

    if (sectionId === "viewReviewersSection") {
        loadReviewers();
    }
}

async function loadReviewers() {
    const res = await fetch(
        "http://localhost:5000/api/events/reviewers",
        {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    if (!res.ok) {
        return;
    }

    const reviewers = await res.json();

    const container = document.getElementById("reviewerList");
    container.innerHTML = "";

    reviewers.forEach(r => {
        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `
            <h4>${escapeHtml(r.name)}</h4>
            <p>${escapeHtml(r.email)}</p>
        `;

        container.appendChild(card);
    });
}
loadEvents();
