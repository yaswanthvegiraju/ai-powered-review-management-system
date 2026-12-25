const token = localStorage.getItem("token");

if (!token) {
  window.location.href = "login.html";
}

let currentEventId = null;
let loadedEvents = [];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* =========================================
   LOAD REVIEWER EVENTS
========================================= */
async function loadReviewerEvents() {
  const res = await fetch("http://localhost:5000/api/events/reviewer", {
    headers: { Authorization: "Bearer " + token }
  });

  if (!res.ok) {
    return;
  }

  loadedEvents = await res.json();
  const container = document.getElementById("eventList");
  container.innerHTML = "";

  if (!loadedEvents.length) {
    container.innerHTML = "<p>No assigned events yet.</p>";
    return;
  }

  loadedEvents.forEach(event => {
    container.innerHTML += `
      <div class="card" onclick="selectEvent('${escapeHtml(event._id)}')">
        <h4>${escapeHtml(event.title)}</h4>
        <p>Code: ${escapeHtml(event.eventCode)}</p>
        <p>Status: ${escapeHtml(event.status)}</p>
      </div>
    `;
  });
}

/* =========================================
   SELECT EVENT
========================================= */
window.selectEvent = async function (eventId) {
  currentEventId = eventId;

  const selected = loadedEvents.find(e => e._id === eventId);
  const detailsEl = document.getElementById("eventDetails");
  if (selected && detailsEl) {
    detailsEl.innerHTML = `
      <p><strong>Title:</strong> ${escapeHtml(selected.title)}</p>
      <p><strong>Code:</strong> ${escapeHtml(selected.eventCode)}</p>
      <p><strong>Type:</strong> ${escapeHtml(selected.type)}</p>
      <p><strong>Status:</strong> ${escapeHtml(selected.status)}</p>
      <p><strong>Description:</strong> ${escapeHtml(selected.description)}</p>
    `;
  }

  const res = await fetch("http://localhost:5000/api/submissions/reviewer", {
    headers: { Authorization: "Bearer " + token }
  });

  if (!res.ok) {
    return;
  }

  const submissions = await res.json();
  const filtered = submissions.filter(s => s.event && s.event._id === eventId);

  displaySubmissions(filtered);
  displayReviews(filtered);
};

/* =========================================
   DISPLAY SUBMISSIONS TABLE
========================================= */
function displaySubmissions(submissions) {
  const table = document.getElementById("submissionTable");
  if (!submissions.length) {
    table.innerHTML = "<p>No submissions for this event yet.</p>";
    return;
  }

  table.innerHTML = `
    <table border="1" width="100%">
      <tr>
        <th>Student</th>
        <th>Email</th>
        <th>File</th>
        <th>Status</th>
        <th>Action</th>
      </tr>
      ${submissions.map(sub => `
        <tr>
          <td>${escapeHtml(sub.student?.name || "Unknown")}</td>
          <td>${escapeHtml(sub.student?.email || "")}</td>
          <td><a href="http://localhost:5000/uploads/${encodeURIComponent(sub.fileName)}" target="_blank">${escapeHtml(sub.fileName)}</a></td>
          <td>${escapeHtml(sub.status)}</td>
          <td>
            <button onclick="generateReview('${escapeHtml(sub._id)}')">AI Review</button>
            <button class="approve" onclick="submitDecision('${escapeHtml(sub._id)}', 'approved')">Approve</button>
            <button class="reject" onclick="submitDecision('${escapeHtml(sub._id)}', 'rejected')">Reject</button>
          </td>
        </tr>
      `).join("")}
    </table>
  `;
}

function displayReviews(submissions) {
  const reviewSection = document.getElementById("reviewSection");
  if (!reviewSection) {
    return;
  }

  if (!submissions.length) {
    reviewSection.innerHTML = "<p>No reviews yet.</p>";
    return;
  }

  reviewSection.innerHTML = submissions.map(sub => `
    <div class="card">
      <p><strong>${escapeHtml(sub.student?.name || "Student")}</strong> — ${escapeHtml(sub.fileName)} (${escapeHtml(sub.status)})</p>
      <p><strong>AI Feedback:</strong> ${escapeHtml(sub.aiFeedback || "Not generated yet")}</p>
      <p><strong>Reviewer Feedback:</strong> ${escapeHtml(sub.reviewerFeedback || "None")}</p>
    </div>
  `).join("");
}

/* =========================================
   GENERATE AI REVIEW
========================================= */
window.generateReview = async function (submissionId) {
  const res = await fetch("http://localhost:5000/api/submissions/review", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({
      submissionId,
      action: "ai"
    })
  });

  const data = await res.json();
  alert(data.message || "Review updated");
  if (currentEventId) {
    selectEvent(currentEventId);
  }
};

/* =========================================
   APPROVE / REJECT SUBMISSION
========================================= */
window.submitDecision = async function (submissionId, decision) {
  const feedback = prompt(`Optional feedback for ${decision}:`, "") ?? "";

  const res = await fetch("http://localhost:5000/api/submissions/review", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({
      submissionId,
      decision,
      feedback
    })
  });

  const data = await res.json();
  alert(data.message || "Decision saved");
  if (currentEventId) {
    selectEvent(currentEventId);
  }
};

/* =========================================
   LOAD ON START
========================================= */
window.onload = function () {
  loadReviewerEvents();
};