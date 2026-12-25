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

/* =========================================
   JOIN EVENT
========================================= */
window.joinEvent = async function () {
  try {
    const eventCode = document.getElementById("eventCode").value.trim();

    if (!eventCode) {
      alert("Please enter event code");
      return;
    }

    const res = await fetch("http://localhost:5000/api/events/join", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ eventCode })
    });

    const data = await res.json();
    alert(data.message);

    if (res.ok) {
      document.getElementById("uploadEventCode").value = eventCode;
      await refreshStudentDashboard();
    }
  } catch (err) {
    console.error(err);
  }
};

/* =========================================
   LOAD JOINED EVENTS & SUBMISSIONS
========================================= */
async function refreshStudentDashboard() {
  try {
    const [eventsRes, submissionsRes] = await Promise.all([
      fetch("http://localhost:5000/api/events/student", {
        headers: { Authorization: "Bearer " + token }
      }),
      fetch("http://localhost:5000/api/submissions/my", {
        headers: { Authorization: "Bearer " + token }
      })
    ]);

    const events = eventsRes.ok ? await eventsRes.json() : [];
    const submissions = submissionsRes.ok ? await submissionsRes.json() : [];

    const container = document.getElementById("submissionList");
    let html = "<h4>Joined Events</h4>";

    if (!events.length) {
      html += "<p>No joined events yet.</p>";
    } else {
      events.forEach(event => {
        html += `
          <div class="card">
            <h4>${escapeHtml(event.title)}</h4>
            <p><strong>Code:</strong> ${escapeHtml(event.eventCode)}</p>
            <p><strong>Status:</strong> ${escapeHtml(event.status)}</p>
          </div>
        `;
      });
    }

    html += "<h4 style='margin-top:20px;'>My Submissions</h4>";

    if (!submissions.length) {
      html += "<p>No submissions uploaded yet.</p>";
    } else {
      submissions.forEach(sub => {
        const badgeClass =
          sub.status === "approved"
            ? "status-approved"
            : sub.status === "rejected"
            ? "status-rejected"
            : "status-pending";

        html += `
          <div class="card">
            <p><strong>Event:</strong> ${escapeHtml(sub.event?.title || "Unknown")}</p>
            <p><strong>File:</strong> <a class="preview-link" href="http://localhost:5000/uploads/${encodeURIComponent(sub.fileName)}" target="_blank">${escapeHtml(sub.fileName)}</a></p>
            <span class="status-badge ${badgeClass}">${escapeHtml(sub.status)}</span>
            ${sub.aiFeedback ? `<div class="feedback-box"><p><strong>AI Feedback:</strong> ${escapeHtml(sub.aiFeedback)}</p></div>` : ""}
            ${sub.reviewerFeedback ? `<div class="feedback-box"><p><strong>Reviewer Feedback:</strong> ${escapeHtml(sub.reviewerFeedback)}</p></div>` : ""}
          </div>
        `;
      });
    }

    container.innerHTML = html;
  } catch (err) {
    console.error(err);
  }
}

/* =========================================
   UPLOAD SUBMISSION
========================================= */
window.uploadSubmission = async function () {
  try {
    const fileInput = document.getElementById("fileInput");
    const eventCode = document.getElementById("uploadEventCode").value.trim();

    if (!fileInput.files.length) {
      alert("Please select a file");
      return;
    }

    if (!eventCode) {
      alert("Please enter event code");
      return;
    }

    const formData = new FormData();
    formData.append("projectFile", fileInput.files[0]); // MUST match multer
    formData.append("eventCode", eventCode);

    const res = await fetch("http://localhost:5000/api/submissions/upload", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token
      },
      body: formData
    });

    const data = await res.json();
    alert(data.message);

    if (res.ok) {
      fileInput.value = "";
      await refreshStudentDashboard();
    }
  } catch (err) {
    console.error(err);
  }
};

/* =========================================
   ON LOAD
========================================= */
window.onload = function () {
  refreshStudentDashboard();
};