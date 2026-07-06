/**
 * AI Study Assistant - Application JS
 * Manages Dark Mode, Textarea resizing, FastAPI POST requests, client-side fallback predictions,
 * localStorage History CRUD, dynamic Chart.js rendering, CSV/JSON exporters, and Contact form validation.
 */

// Configuration
const API_BASE_URL = "http://127.0.0.1:8000";
const STORAGE_KEY = "ai_study_history";
const SESSION_COUNTER_KEY = "ai_study_session_count";

// Global Chart Instances
let difficultyPieChartInstance = null;
let subjectBarChartInstance = null;

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavbar();
    initScrollToTop();
    
    // Check which page we are on and load appropriate modules
    const path = window.location.pathname;
    const pageName = path.split("/").pop();

    if (pageName === "index.html" || pageName === "" || path.endsWith('/')) {
        initPredictor();
        initHistoryTable();
        initDashboard();
        checkApiStatus();
    } else if (pageName === "history.html") {
        initFullHistoryView();
    } else if (pageName === "contact.html") {
        initContactForm();
    }
});

/* ==========================================================================
   1. THEME MANAGEMENT (Light / Dark Mode)
   ========================================================================== */
function initTheme() {
    const toggleBtn = document.getElementById("themeToggleBtn");
    const toggleIcon = document.getElementById("themeToggleIcon");
    
    if (!toggleBtn) return;

    // Set initial icon based on theme
    const updateIcon = (theme) => {
        if (theme === "dark") {
            toggleIcon.className = "fa-solid fa-sun";
        } else {
            toggleIcon.className = "fa-solid fa-moon";
        }
    };

    const currentTheme = document.documentElement.getAttribute("data-theme");
    updateIcon(currentTheme);

    toggleBtn.addEventListener("click", () => {
        const theme = document.documentElement.getAttribute("data-theme");
        const newTheme = theme === "dark" ? "light" : "dark";
        
        document.documentElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        updateIcon(newTheme);
        showToast("Theme Updated", `Switched to ${newTheme.toUpperCase()} mode.`, "info");
        
        // Redraw charts if on index page to respect new colors
        if (window.location.pathname.includes("index.html") || window.location.pathname.endsWith("/")) {
            setTimeout(initDashboard, 100);
        }
    });
}

/* ==========================================================================
   2. COMMON INTERACTION HELPERS (Navbar, ScrollToTop, Toasts)
   ========================================================================== */
function initNavbar() {
    // Dynamic Navbar active links highlighter based on pathname
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    const links = document.querySelectorAll(".nav-link");
    links.forEach(link => {
        const linkPath = link.getAttribute("href");
        if (linkPath === currentPath) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });
}

function initScrollToTop() {
    const scrollBtn = document.getElementById("scrollTopBtn");
    if (!scrollBtn) return;

    window.addEventListener("scroll", () => {
        if (window.scrollY > 300) {
            scrollBtn.classList.add("show");
        } else {
            scrollBtn.classList.remove("show");
        }
    });

    scrollBtn.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}

function showToast(title, message, type = "primary") {
    const toastEl = document.getElementById("appToast");
    const toastTitle = document.getElementById("toastTitle");
    const toastBody = document.getElementById("toastBody");
    const toastIcon = document.getElementById("toastIcon");

    if (!toastEl) return;

    // Configure icons
    let iconClass = "fa-solid fa-circle-info text-primary";
    if (type === "success") iconClass = "fa-solid fa-circle-check text-success";
    if (type === "warning") iconClass = "fa-solid fa-triangle-exclamation text-warning";
    if (type === "danger") iconClass = "fa-solid fa-circle-xmark text-danger";

    toastIcon.className = iconClass + " me-2";
    toastTitle.innerText = title;
    toastBody.innerText = message;

    // Trigger Bootstrap Toast
    const toast = new bootstrap.Toast(toastEl, { delay: 4000 });
    toast.show();
}

/* ==========================================================================
   3. API STATUS CHECKER
   ========================================================================== */
async function checkApiStatus() {
    const badge = document.getElementById("apiStatusBadge");
    if (!badge) return;

    try {
        // FastAPI root checking endpoint
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000); // 2 second timeout

        const response = await fetch(`${API_BASE_URL}/`, { 
            method: 'GET',
            signal: controller.signal 
        });
        clearTimeout(timeoutId);

        if (response.ok) {
            badge.className = "badge bg-success";
            badge.innerText = "Online";
        } else {
            badge.className = "badge bg-danger";
            badge.innerText = "Backend Not Running";
        }
    } catch (e) {
        badge.className = "badge bg-danger";
        badge.innerText = "Backend Not Running";
    }
}

// Global modal helper for popups
function showAppModal(title, message, type = "info") {
    // Remove existing modal if any
    const existing = document.getElementById("appDynamicModal");
    if (existing) {
        const modalInstance = bootstrap.Modal.getInstance(existing);
        if (modalInstance) {
            modalInstance.hide();
        }
        existing.remove();
    }

    // Determine color scheme based on type
    let titleColor = "text-info";
    let iconClass = "fa-info-circle";
    let btnClass = "btn-info text-dark";

    if (type === "success") {
        titleColor = "text-success";
        iconClass = "fa-circle-check";
        btnClass = "btn-success text-white";
    } else if (type === "error" || type === "danger") {
        titleColor = "text-danger";
        iconClass = "fa-circle-xmark";
        btnClass = "btn-danger text-white";
    } else if (type === "warning") {
        titleColor = "text-warning";
        iconClass = "fa-triangle-exclamation";
        btnClass = "btn-warning text-dark";
    } else if (type === "offline") {
        titleColor = "text-danger";
        iconClass = "fa-plug-circle-xmark";
        btnClass = "btn-danger text-white";
    }

    const modalHTML = `
    <div class="modal fade" id="appDynamicModal" tabindex="-1" aria-labelledby="appDynamicModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content glass-card p-0 border-0 shadow-lg" style="overflow: hidden; background: rgba(30, 41, 59, 0.95); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 16px;">
                <div class="modal-header border-bottom border-secondary border-opacity-10 p-4" style="background: rgba(15, 23, 42, 0.4);">
                    <h5 class="modal-title fw-bold ${titleColor} d-flex align-items-center" id="appDynamicModalLabel">
                        <i class="fa-solid ${iconClass} me-2 fs-4"></i>
                        <span>${title}</span>
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" id="appDynamicModalCloseBtn"></button>
                </div>
                <div class="modal-body p-4" style="color: #cbd5e1;">
                    <p class="mb-0 fs-6">${message}</p>
                </div>
                <div class="modal-footer border-top border-secondary border-opacity-10 p-4" style="background: rgba(15, 23, 42, 0.4);">
                    <button type="button" class="btn ${btnClass} px-4 py-2 fw-semibold" data-bs-dismiss="modal" style="border-radius: 8px;">Close</button>
                </div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML("beforeend", modalHTML);
    const modalEl = document.getElementById("appDynamicModal");
    const modalInstance = new bootstrap.Modal(modalEl);
    modalInstance.show();

    // Clean up DOM after modal is hidden
    modalEl.addEventListener("hidden.bs.modal", () => {
        modalEl.remove();
    });
}

/* ==========================================================================
   4. HOME PAGE PREDICTOR MODULE
   ========================================================================== */
function initPredictor() {
    const textarea = document.getElementById("questionTextarea");
    const counter = document.getElementById("charCounter");
    const clearBtn = document.getElementById("clearBtn");
    const predictBtn = document.getElementById("predictBtn");
    const validationMsg = document.getElementById("validationMsg");
    const spinner = document.getElementById("spinnerContainer");
    const resultCard = document.getElementById("resultCard");

    if (!textarea) return;

    // Auto-resize Textarea height on input
    textarea.addEventListener("input", () => {
        textarea.style.height = "auto";
        textarea.style.height = (textarea.scrollHeight) + "px";
        
        const count = textarea.value.length;
        counter.innerText = count;

        if (count >= 10) {
            validationMsg.classList.add("opacity-0");
            textarea.classList.remove("is-invalid");
        }
    });

    // Clear Button Action
    clearBtn.addEventListener("click", () => {
        textarea.value = "";
        textarea.style.height = "auto";
        counter.innerText = "0";
        validationMsg.classList.add("opacity-0");
        textarea.classList.remove("is-invalid");
        resultCard.classList.remove("active");
        showToast("Form Cleared", "Question input was wiped.", "info");
    });

    // Predict Button Action
    predictBtn.addEventListener("click", async () => {
        const question = textarea.value.trim();

        // 1. If user enters empty textbox, show "Please Enter Question"
        if (question.length === 0) {
            showAppModal("Please Enter Question", "The question textbox cannot be empty. Please type or paste a technical question.", "warning");
            return;
        }

        // Keep local validation helper message if too short
        if (question.length < 10) {
            validationMsg.classList.remove("opacity-0");
            textarea.classList.add("is-invalid");
            showAppModal("Question Too Short", "Please enter a more descriptive technical question (minimum 10 characters).", "warning");
            return;
        }

        // Trigger Loading state
        resultCard.classList.remove("active");
        spinner.style.display = "flex";
        predictBtn.disabled = true;
        clearBtn.disabled = true;

        const startTime = performance.now();

        try {
            // Attempt to hit FastAPI endpoint
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 6000); // 6 second timeout for prediction similarity lookup

            const response = await fetch(`${API_BASE_URL}/predict`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question: question }),
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (response.ok) {
                const apiData = await response.json();
                const totalTime = ((performance.now() - startTime) / 1000).toFixed(2);
                
                // Construct normalized record.
                // confidence: backend returns percentage (e.g. 96.35)
                const result = {
                    question: question,
                    difficulty: apiData.difficulty || "Medium",
                    subject: apiData.subject || "General Engineering",
                    chapter: apiData.chapter || "General Concepts",
                    topic: apiData.topic || "Core Theory",
                    question_type: apiData.question_type || "Conceptual",
                    keywords: apiData.keywords || "knowledge, concept",
                    answer: apiData.answer || "No outline provided by API.",
                    explanation: apiData.explanation || "System evaluation complete.",
                    confidence: apiData.confidence ? Math.round(apiData.confidence) : 85,
                    time: `${totalTime}s`,
                    date: new Date().toLocaleDateString('en-GB')
                };

                displayResult(result);
                savePrediction(result);
                
                // Show Prediction Success popup
                showAppModal("Prediction Successful!", "The machine learning model has successfully predicted the difficulty and retrieved the closest answer outline from the database.", "success");
            } else {
                throw new Error("Bad API response code");
            }

        } catch (error) {
            // Check if network error (offline) vs standard server prediction failure
            console.error("Prediction attempt failed:", error);
            
            // Try to ping backend status to see if it is offline
            let isOffline = true;
            try {
                const pingResponse = await fetch(`${API_BASE_URL}/`, { method: "GET" });
                if (pingResponse.ok) {
                    isOffline = false;
                }
            } catch (pingErr) {
                isOffline = true;
            }

            if (isOffline) {
                // If backend is offline, show "Backend Not Running" popup modal
                showAppModal("Backend Not Running", "The AI Study Assistant backend server is offline. Please check if the server is running on http://127.0.0.1:8000.", "offline");
                
                // Display Backend Not Running status instead of crashing
                document.getElementById("resSubject").innerText = "Backend Not Running";
                document.getElementById("resChapter").innerText = "Backend Not Running";
                document.getElementById("resTopic").innerText = "Backend Not Running";
                document.getElementById("resType").innerText = "Backend Not Running";
                document.getElementById("resKeywords").innerText = "Backend Not Running";
                document.getElementById("resAnswer").innerText = "The prediction server is offline. Please start it using: uvicorn app:app --reload";
                document.getElementById("resExplanation").innerText = "FastAPI server unreachable.";
                document.getElementById("resTime").innerText = "--";
                document.getElementById("resConfidenceVal").innerText = "0%";
                document.getElementById("resConfidenceBar").style.width = "0%";
                
                const badge = document.getElementById("resDifficulty");
                badge.innerText = "Offline";
                badge.className = "difficulty-badge badge-hard"; // Red-orange style for offline
                
                resultCard.classList.add("active");
            } else {
                // If backend is online but prediction failed (e.g. 500 error)
                showAppModal("Prediction Failed", "The prediction request was rejected by the server. Please check the backend console logs.", "error");
            }

        } finally {
            spinner.style.display = "none";
            predictBtn.disabled = false;
            clearBtn.disabled = false;
        }
    });
}

// Dynamic display of results in cards
function displayResult(res) {
    const resultCard = document.getElementById("resultCard");
    const badge = document.getElementById("resDifficulty");

    document.getElementById("resSubject").innerText = res.subject;
    document.getElementById("resChapter").innerText = res.chapter;
    document.getElementById("resTopic").innerText = res.topic;
    document.getElementById("resType").innerText = res.question_type;
    document.getElementById("resKeywords").innerText = res.keywords;
    document.getElementById("resAnswer").innerText = res.answer;
    document.getElementById("resExplanation").innerText = res.explanation;
    document.getElementById("resTime").innerText = res.time;

    // Difficulty badge theme setting
    badge.innerText = res.difficulty;
    badge.className = `difficulty-badge badge-${res.difficulty.toLowerCase()}`;

    // Confidence animations
    document.getElementById("resConfidenceVal").innerText = `${res.confidence}%`;
    const fill = document.getElementById("resConfidenceBar");
    fill.style.width = "0%";
    
    resultCard.classList.add("active");
    
    // Animate the bar sliding
    setTimeout(() => {
        fill.style.width = `${res.confidence}%`;
    }, 100);

    // Scroll to results
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ==========================================================================
   5. LOCAL MACHINE LEARNING RULE ENGINE (Fallback)
   ========================================================================== */
function predictLocally(question, duration) {
    const text = question.toLowerCase();
    let res = {
        question: question,
        difficulty: "Medium",
        subject: "General Tech",
        chapter: "Foundations",
        topic: "General Overview",
        question_type: "Theory",
        keywords: "concept, study, assistant",
        answer: "",
        explanation: "",
        confidence: 75,
        time: `${duration}s`,
        date: new Date().toLocaleDateString('en-GB')
    };

    // Keyword checking rule dictionary
    if (text.includes("antenna") || text.includes("microstrip") || text.includes("patch") || text.includes("propagation") || text.includes("waveguide")) {
        res.subject = "Antennas & Propagation";
        res.keywords = "microstrip antenna, substrate, dielectric constant, radiation pattern, patch";
        res.confidence = Math.floor(Math.random() * 15) + 80; // 80-95
        
        if (text.includes("microstrip") || text.includes("patch")) {
            res.chapter = "Microstrip Antenna";
            res.topic = "Microstrip Patch Antenna Feed Techniques";
            res.question_type = "Theory / Structural";
            res.difficulty = text.includes("explain") ? "Medium" : "Hard";
            res.answer = "A microstrip antenna consists of a radiating patch on one side of a dielectric substrate which has a ground plane on the other side. The patch is typically made of conducting material like copper or gold. Feeding techniques include microstrip line, coaxial probe, aperture coupling, and proximity coupling.";
            res.explanation = "Evaluated via structural components parsing. Difficulty predicted based on explanations of dielectric materials and transmission line matching constraints.";
        } else {
            res.chapter = "Waveguides & Radars";
            res.topic = "Rectangular Waveguides";
            res.question_type = "Derivation";
            res.difficulty = "Hard";
            res.answer = "Rectangular waveguides support TE and TM modes of propagation. The cut-off frequency is given by fc = c/2 * sqrt((m/a)^2 + (n/b)^2) where a and b are dimensions. It behaves like a high-pass filter.";
            res.explanation = "Contains wave equations. Classified as Hard due to mathematical modeling requirements of Electromagnetic Field fields.";
        }
    } 
    else if (text.includes("rtos") || text.includes("scheduler") || text.includes("embedded") || text.includes("microcontroller") || text.includes("interrupt") || text.includes("i2c") || text.includes("spi")) {
        res.subject = "Embedded Systems";
        res.keywords = "embedded systems, RTOS scheduler, interrupt latency, microcontrollers, SPI, I2C";
        res.confidence = Math.floor(Math.random() * 12) + 83;

        if (text.includes("rtos") || text.includes("scheduler")) {
            res.chapter = "Real-Time Operating Systems";
            res.topic = "Preemptive Task Scheduling";
            res.question_type = "Conceptual";
            res.difficulty = "Medium";
            res.answer = "An RTOS scheduler controls the execution of threads/tasks. In preemptive scheduling, the running task can be interrupted and suspended if a higher priority task becomes ready. Common scheduling models include Rate Monotonic (RM) and Earliest Deadline First (EDF).";
            res.explanation = "RTOS tasks usually require concurrency parameters. Categorized as Medium difficulty due to standard kernel scheduling mechanics.";
        } else {
            res.chapter = "Microcontrollers & Hardware";
            res.topic = "I2C vs SPI Bus Protocols";
            res.question_type = "Comparative Study";
            res.difficulty = "Easy";
            res.answer = "I2C is a 2-wire serial bus (SDA and SCL) supporting half-duplex communication with multi-master options. SPI is a 4-wire serial bus (MOSI, MISO, SCK, CS) supporting high-speed full-duplex communication. SPI is faster but requires more IO pins.";
            res.explanation = "Identified as Comparative Study. Simple bus interfaces fall under foundational hardware layers and are classified as Easy.";
        }
    }
    else if (text.includes("svm") || text.includes("machine learning") || text.includes("neural") || text.includes("network") || text.includes("cnn") || text.includes("regression") || text.includes("overfit")) {
        res.subject = "Machine Learning";
        res.keywords = "machine learning, neural networks, SVM classifier, overfitting, backpropagation";
        res.confidence = Math.floor(Math.random() * 10) + 88;

        if (text.includes("svm") || text.includes("support vector")) {
            res.chapter = "Supervised Learning Algorithms";
            res.topic = "Support Vector Classifier Optimization";
            res.question_type = "Mathematical Model";
            res.difficulty = "Hard";
            res.answer = "Support Vector Machine (SVM) finds the optimal hyperplane that maximizes the margin between different classes. The margins are defined by support vectors. Kernels (like RBF or Polynomial) are used to project non-linear data into higher dimensional spaces for linear classification.";
            res.explanation = "SVM classification requires optimization mathematics, convex margins, and lagrange multipliers. Classified as Hard difficulty.";
        } else if (text.includes("overfit") || text.includes("underfit")) {
            res.chapter = "Model Generalization";
            res.topic = "Overfitting & Regularization";
            res.question_type = "Conceptual Analysis";
            res.difficulty = "Medium";
            res.answer = "Overfitting occurs when a model learns the training noise instead of the general trend, resulting in high training accuracy but poor validation accuracy. Mitigation techniques include L1/L2 regularization, dropout layers, cross-validation, and pruning.";
            res.explanation = "Generalization limits, bias-variance trade-offs belong to intermediate concepts. Classified as Medium.";
        } else {
            res.chapter = "Deep Learning Systems";
            res.topic = "Convolutional Neural Network Architectures";
            res.question_type = "Analytical Design";
            res.difficulty = "Medium";
            res.answer = "CNNs process spatial grid structures like images. They comprise convolutional layers (for localized feature extraction), pooling layers (for spatial reduction), and fully-connected layers (for classification output). Nodes activate using ReLU.";
            res.explanation = "Neural grids and convolution filters map to Deep Learning foundations, yielding a Medium difficulty prediction.";
        }
    }
    else {
        // Fallback fallback general query
        res.subject = "General Computer Science";
        res.keywords = "computer science, engineering concept, theoretical architecture";
        res.confidence = Math.floor(Math.random() * 15) + 70; // 70-85
        res.chapter = "Foundations of Engineering";
        res.topic = "Introduction to Technical Concepts";
        res.question_type = "Theoretical Study";
        res.difficulty = question.length > 150 ? "Hard" : (question.length > 60 ? "Medium" : "Easy");
        res.answer = `Outline for query: "${question.substring(0, 40)}...". The query outlines a general engineering statement. In core academic curriculums, this refers to understanding the design requirements, defining functional criteria, and establishing testing modules.`;
        res.explanation = "Analyzed using local length heuristic parser. Longer text patterns correlate with conceptual design parameters and hard difficulty evaluations.";
    }

    return res;
}

/* ==========================================================================
   6. LOCAL STORAGE CRUD OPERATIONS
   ========================================================================== */
function getHistory() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function savePrediction(record) {
    const list = getHistory();
    // Unique ID generation
    record.id = Date.now() + Math.floor(Math.random() * 1000);
    list.unshift(record); // Add to beginning
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));

    // Update Session Predict Counter
    let sessionCount = parseInt(sessionStorage.getItem(SESSION_COUNTER_KEY) || "0");
    sessionCount++;
    sessionStorage.setItem(SESSION_COUNTER_KEY, sessionCount.toString());

    // Sync UI elements dynamically
    const page = window.location.pathname.split("/").pop();
    if (page === "index.html" || page === "" || window.location.pathname.endsWith('/')) {
        initHistoryTable();
        initDashboard();
    }
}

function deleteHistoryItem(id) {
    let list = getHistory();
    list = list.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    
    showToast("Item Deleted", "Record deleted from local logs database.", "danger");

    // Sync elements
    const page = window.location.pathname.split("/").pop();
    if (page === "index.html" || page === "" || window.location.pathname.endsWith('/')) {
        initHistoryTable();
        initDashboard();
    } else if (page === "history.html") {
        initFullHistoryView();
    }
}

function clearAllHistory() {
    localStorage.removeItem(STORAGE_KEY);
    showToast("History Cleared", "All prediction logs were wiped.", "danger");

    const page = window.location.pathname.split("/").pop();
    if (page === "index.html" || page === "" || window.location.pathname.endsWith('/')) {
        initHistoryTable();
        initDashboard();
    } else if (page === "history.html") {
        initFullHistoryView();
    }
}

/* ==========================================================================
   7. INDEX PAGE HISTORY TABLE RENDERING
   ========================================================================== */
function initHistoryTable() {
    const tableBody = document.getElementById("historyTableBody");
    const downloadBtn = document.getElementById("downloadCsvBtn");
    const searchInput = document.getElementById("searchInput");
    
    if (!tableBody) return;

    let records = getHistory();

    // Enable/Disable download CSV button based on logs existence
    if (downloadBtn) {
        downloadBtn.disabled = records.length === 0;
        downloadBtn.onclick = () => downloadCSV(records);
    }

    const renderTable = (items) => {
        tableBody.innerHTML = "";
        
        if (items.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-secondary py-4">
                        <i class="fa-solid fa-database me-2 fs-5"></i>No matches found.
                    </td>
                </tr>`;
            return;
        }

        items.slice(0, 5).forEach(item => { // Show max 5 items in home preview
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>
                    <div class="text-truncate text-primary" style="max-width: 320px;" title="${item.question}">
                        ${item.question}
                    </div>
                </td>
                <td>
                    <span class="difficulty-badge badge-${item.difficulty.toLowerCase()}">${item.difficulty}</span>
                </td>
                <td><strong class="small text-secondary">${item.subject}</strong></td>
                <td><span class="small text-secondary">${item.date}</span></td>
                <td class="text-center">
                    <button class="btn-delete-row" data-id="${item.id}" title="Delete Record" aria-label="Delete Record">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            `;

            // Delete event hook
            tr.querySelector(".btn-delete-row").onclick = (e) => {
                e.stopPropagation();
                deleteHistoryItem(item.id);
            };

            // Clicking row pre-fills the result dashboard
            tr.style.cursor = "pointer";
            tr.onclick = () => {
                displayResult(item);
            };

            tableBody.appendChild(tr);
        });

        if (items.length > 5) {
            const trMore = document.createElement("tr");
            trMore.innerHTML = `
                <td colspan="5" class="text-center py-2 bg-secondary bg-opacity-5">
                    <a href="history.html" class="text-decoration-none fw-bold small"><i class="fa-solid fa-angles-right me-1"></i>View All ${items.length} Predictions in Catalog</a>
                </td>`;
            tableBody.appendChild(trMore);
        }
    };

    renderTable(records);

    // Dynamic Live Searching hook
    if (searchInput) {
        searchInput.oninput = () => {
            const query = searchInput.value.toLowerCase().trim();
            const filtered = records.filter(item => 
                item.question.toLowerCase().includes(query) || 
                item.subject.toLowerCase().includes(query) ||
                item.difficulty.toLowerCase().includes(query)
            );
            renderTable(filtered);
        };
    }
}

/* ==========================================================================
   8. CHARTS & ANALYTICS DASHBOARD RENDERING (Chart.js)
   ========================================================================== */
function initDashboard() {
    const statTotal = document.getElementById("statTotal");
    const statSession = document.getElementById("statSession");
    const statAccuracy = document.getElementById("statAccuracy");
    const statDifficulty = document.getElementById("statDifficulty");

    if (!statTotal) return;

    const list = getHistory();
    const sessionCount = sessionStorage.getItem(SESSION_COUNTER_KEY) || "0";

    // Set simple cards values
    statTotal.innerText = list.length;
    statSession.innerText = sessionCount;

    if (list.length === 0) {
        statAccuracy.innerText = "0%";
        statDifficulty.className = "mb-0 fw-bold stat-card-value";
        statDifficulty.innerText = "N/A";
        
        // Destroy existing charts if history cleared
        if (difficultyPieChartInstance) difficultyPieChartInstance.destroy();
        if (subjectBarChartInstance) subjectBarChartInstance.destroy();
        return;
    }

    // Compute metrics
    const avgConfidence = Math.round(list.reduce((acc, item) => acc + item.confidence, 0) / list.length);
    statAccuracy.innerText = `${avgConfidence}%`;

    const difficulties = list.map(item => item.difficulty);
    const difficultyCounts = difficulties.reduce((acc, curr) => {
        acc[curr] = (acc[curr] || 0) + 1;
        return acc;
    }, {});
    
    let dominantDiff = "Medium";
    let maxCount = -1;
    for (const [diff, count] of Object.entries(difficultyCounts)) {
        if (count > maxCount) {
            maxCount = count;
            dominantDiff = diff;
        }
    }
    
    statDifficulty.innerText = dominantDiff;
    statDifficulty.className = `mb-0 fw-bold stat-card-value text-${dominantDiff.toLowerCase()}`;

    // Get color themes for charts styling
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const textThemeColor = isDark ? "#94a3b8" : "#475569";
    const borderThemeColor = isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(15, 23, 42, 0.05)";

    // Prep dynamic Chart 1: Difficulty Distribution (Pie Chart)
    const easyCount = difficultyCounts["Easy"] || 0;
    const mediumCount = difficultyCounts["Medium"] || 0;
    const hardCount = difficultyCounts["Hard"] || 0;

    const pieCtx = document.getElementById("difficultyPieChart").getContext("2d");
    if (difficultyPieChartInstance) {
        difficultyPieChartInstance.destroy();
    }
    difficultyPieChartInstance = new Chart(pieCtx, {
        type: 'pie',
        data: {
            labels: ['Easy', 'Medium', 'Hard'],
            datasets: [{
                data: [easyCount, mediumCount, hardCount],
                backgroundColor: [
                    '#10b981', // Easy Green
                    '#f59e0b', // Medium Orange
                    '#ef4444'  // Hard Red
                ],
                borderColor: isDark ? '#0f172a' : '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textThemeColor, font: { family: 'Inter', size: 12 } }
                }
            }
        }
    });

    // Prep dynamic Chart 2: Predictions by Subject (Bar Chart)
    const subjects = list.map(item => item.subject);
    const subjectCounts = subjects.reduce((acc, curr) => {
        acc[curr] = (acc[curr] || 0) + 1;
        return acc;
    }, {});

    const barCtx = document.getElementById("subjectBarChart").getContext("2d");
    if (subjectBarChartInstance) {
        subjectBarChartInstance.destroy();
    }
    subjectBarChartInstance = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: Object.keys(subjectCounts),
            datasets: [{
                label: 'Predictions Count',
                data: Object.values(subjectCounts),
                backgroundColor: 'rgba(124, 58, 237, 0.75)',
                borderColor: '#7c3aed',
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: borderThemeColor },
                    ticks: { color: textThemeColor, stepSize: 1 }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: textThemeColor }
                }
            }
        }
    });
}

/* ==========================================================================
   9. HISTORY PAGE LOG DETAILS VIEW MODULE (Expandable Rows)
   ========================================================================== */
function initFullHistoryView() {
    const tableBody = document.getElementById("fullHistoryTableBody");
    const downloadCsv = document.getElementById("fullDownloadCsvBtn");
    const downloadJson = document.getElementById("fullDownloadJsonBtn");
    const clearBtn = document.getElementById("clearAllBtn");
    
    // Filter selectors
    const searchFilter = document.getElementById("filterSearch");
    const diffFilter = document.getElementById("filterDifficulty");
    const subFilter = document.getElementById("filterSubject");
    const resetBtn = document.getElementById("resetFiltersBtn");

    if (!tableBody) return;

    const list = getHistory();

    // Reset setup
    if (clearBtn) {
        clearBtn.disabled = list.length === 0;
        clearBtn.onclick = () => {
            const confirmModal = new bootstrap.Modal(document.getElementById("clearConfirmModal"));
            confirmModal.show();
        };

        const confirmClear = document.getElementById("confirmClearBtn");
        confirmClear.onclick = () => {
            clearAllHistory();
            const modalEl = document.getElementById("clearConfirmModal");
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();
        };
    }

    if (downloadCsv) {
        downloadCsv.disabled = list.length === 0;
        downloadCsv.onclick = () => downloadCSV(list);
    }
    if (downloadJson) {
        downloadJson.disabled = list.length === 0;
        downloadJson.onclick = () => downloadJSON(list);
    }

    // Populate dynamic Subject dropdown in filters
    if (subFilter) {
        const uniqueSubjects = [...new Set(list.map(item => item.subject))];
        subFilter.innerHTML = '<option value="all">All Subjects</option>';
        uniqueSubjects.forEach(sub => {
            const opt = document.createElement("option");
            opt.value = sub;
            opt.innerText = sub;
            subFilter.appendChild(opt);
        });
    }

    const renderFullTable = (records) => {
        tableBody.innerHTML = "";

        if (records.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-secondary py-4">
                        <i class="fa-solid fa-database me-2 fs-5"></i>No logged items fit selected search criteria.
                    </td>
                </tr>`;
            return;
        }

        records.forEach(item => {
            // Main row
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="text-center">
                    <button class="btn btn-sm btn-outline-primary p-1 border-0 toggle-details" data-id="${item.id}" aria-label="Toggle Details">
                        <i class="fa-solid fa-plus fs-6"></i>
                    </button>
                </td>
                <td>
                    <div class="text-truncate text-primary" style="max-width: 320px;" title="${item.question}">
                        ${item.question}
                    </div>
                </td>
                <td>
                    <span class="difficulty-badge badge-${item.difficulty.toLowerCase()}">${item.difficulty}</span>
                </td>
                <td><strong class="small text-secondary">${item.subject}</strong></td>
                <td><span class="small text-secondary">${item.date}</span></td>
                <td class="text-center">
                    <button class="btn-delete-row" data-id="${item.id}" title="Delete Record" aria-label="Delete Record">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            `;

            // Expandable details row setup
            const detailsTr = document.createElement("tr");
            detailsTr.style.display = "none";
            detailsTr.className = "bg-secondary bg-opacity-5";
            detailsTr.innerHTML = `
                <td colspan="6" class="p-4 border-0">
                    <div class="row g-3">
                        <div class="col-12">
                            <h6 class="text-primary fw-bold mb-1"><i class="fa-solid fa-quote-left me-1"></i>Full Query Text:</h6>
                            <p class="text-secondary small mb-3 border border-secondary border-opacity-10 p-2 rounded-2 bg-transparent">${item.question}</p>
                        </div>
                        <div class="col-md-4">
                            <span class="small text-secondary fw-semibold">Chapter:</span>
                            <div class="fw-bold small text-primary mb-2">${item.chapter}</div>
                            <span class="small text-secondary fw-semibold">Topic:</span>
                            <div class="fw-bold small text-primary mb-2">${item.topic}</div>
                        </div>
                        <div class="col-md-4">
                            <span class="small text-secondary fw-semibold">Question Type:</span>
                            <div class="fw-bold small text-primary mb-2">${item.question_type}</div>
                            <span class="small text-secondary fw-semibold">Keywords:</span>
                            <div class="fw-bold small text-primary mb-2">${item.keywords}</div>
                        </div>
                        <div class="col-md-4">
                            <span class="small text-secondary fw-semibold">Confidence Rating:</span>
                            <div class="fw-bold small text-primary mb-2">${item.confidence}%</div>
                            <span class="small text-secondary fw-semibold">Processing Speed:</span>
                            <div class="fw-bold small text-primary mb-2">${item.time}</div>
                        </div>
                        <div class="col-12 mt-2 pt-2 border-top border-secondary border-opacity-10">
                            <h6 class="text-primary fw-bold mb-1"><i class="fa-solid fa-lightbulb text-warning me-1"></i>Correct Answer Outline:</h6>
                            <p class="small mb-3 text-secondary" style="line-height: 1.5;">${item.answer}</p>
                            <h6 class="text-primary fw-bold mb-1"><i class="fa-solid fa-gears text-success me-1"></i>Pedagogical Explanation:</h6>
                            <p class="small mb-0 text-secondary" style="line-height: 1.5;">${item.explanation}</p>
                        </div>
                    </div>
                </td>
            `;

            // Expand toggle action
            const toggleBtn = tr.querySelector(".toggle-details");
            const toggleIcon = toggleBtn.querySelector("i");
            
            // Row double click also toggles
            tr.style.cursor = "pointer";
            const handleToggle = (e) => {
                e.stopPropagation();
                const isHidden = detailsTr.style.display === "none";
                detailsTr.style.display = isHidden ? "table-row" : "none";
                toggleIcon.className = isHidden ? "fa-solid fa-minus fs-6" : "fa-solid fa-plus fs-6";
                tr.classList.toggle("bg-secondary", isHidden);
                tr.classList.toggle("bg-opacity-5", isHidden);
            };

            tr.onclick = handleToggle;
            toggleBtn.onclick = handleToggle;

            // Delete action
            tr.querySelector(".btn-delete-row").onclick = (e) => {
                e.stopPropagation();
                deleteHistoryItem(item.id);
            };

            tableBody.appendChild(tr);
            tableBody.appendChild(detailsTr);
        });
    };

    renderFullTable(list);

    // Apply Filter constraints
    const applyFilters = () => {
        const query = searchFilter.value.toLowerCase().trim();
        const diff = diffFilter.value;
        const sub = subFilter.value;

        const filtered = list.filter(item => {
            const matchQuery = item.question.toLowerCase().includes(query) || 
                              item.subject.toLowerCase().includes(query) || 
                              item.chapter.toLowerCase().includes(query) ||
                              item.topic.toLowerCase().includes(query);
            const matchDiff = diff === "all" ? true : item.difficulty === diff;
            const matchSub = sub === "all" ? true : item.subject === sub;

            return matchQuery && matchDiff && matchSub;
        });

        renderFullTable(filtered);
    };

    searchFilter.oninput = applyFilters;
    diffFilter.onchange = applyFilters;
    subFilter.onchange = applyFilters;

    resetBtn.onclick = () => {
        searchFilter.value = "";
        diffFilter.value = "all";
        subFilter.value = "all";
        renderFullTable(list);
        showToast("Filters Reset", "Logs filter limits cleared.", "info");
    };
}

/* ==========================================================================
   10. FILE EXPORTERS (CSV & JSON)
   ========================================================================== */
function downloadCSV(records) {
    if (records.length === 0) return;

    // Headers config
    const headers = ["Question", "Difficulty", "Subject", "Chapter", "Topic", "Question Type", "Keywords", "Confidence (%)", "Execution Time", "Logged Date"];
    
    const rows = records.map(item => [
        item.question.replace(/"/g, '""'), // Escape double quotes
        item.difficulty,
        item.subject,
        item.chapter,
        item.topic,
        item.question_type,
        item.keywords.replace(/"/g, '""'),
        item.confidence,
        item.time,
        item.date
    ]);

    let csvContent = "data:text/csv;charset=utf-8," 
        + [headers.join(","), ...rows.map(r => r.map(val => `"${val}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "ai_study_predictions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV Downloaded", "Prediction records saved as CSV.", "success");
}

function downloadJSON(records) {
    if (records.length === 0) return;

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(records, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", dataStr);
    link.setAttribute("download", "ai_study_predictions.json");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("JSON Downloaded", "Prediction records saved as JSON.", "success");
}

/* ==========================================================================
   11. CONTACT FORM HANDLER (Validations)
   ========================================================================== */
function initContactForm() {
    const form = document.getElementById("contactForm");
    
    if (!form) return;

    const nameInput = document.getElementById("contactName");
    const emailInput = document.getElementById("contactEmail");
    const subjectInput = document.getElementById("contactSubject");
    const messageInput = document.getElementById("contactMessage");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        let isValid = true;

        // Name Validation
        if (nameInput.value.trim().length < 2) {
            nameInput.classList.add("is-invalid");
            isValid = false;
        } else {
            nameInput.classList.remove("is-invalid");
        }

        // Email Validation
        if (!emailRegex.test(emailInput.value.trim())) {
            emailInput.classList.add("is-invalid");
            isValid = false;
        } else {
            emailInput.classList.remove("is-invalid");
        }

        // Subject Validation
        if (subjectInput.value.trim().length < 4) {
            subjectInput.classList.add("is-invalid");
            isValid = false;
        } else {
            subjectInput.classList.remove("is-invalid");
        }

        // Message Validation
        if (messageInput.value.trim().length < 15) {
            messageInput.classList.add("is-invalid");
            isValid = false;
        } else {
            messageInput.classList.remove("is-invalid");
        }

        if (isValid) {
            showToast("Message Sent", `Thank you, ${nameInput.value.trim()}. Your message was processed successfully!`, "success");
            form.reset();
        } else {
            showToast("Submission Failed", "Please correct the highlighted inputs in the form.", "warning");
        }
    });

    // Remove is-invalid class dynamically when users type
    const clearErrorOnInput = (input, validator) => {
        input.addEventListener("input", () => {
            if (validator(input.value)) {
                input.classList.remove("is-invalid");
            }
        });
    };

    clearErrorOnInput(nameInput, val => val.trim().length >= 2);
    clearErrorOnInput(emailInput, val => emailRegex.test(val.trim()));
    clearErrorOnInput(subjectInput, val => val.trim().length >= 4);
    clearErrorOnInput(messageInput, val => val.trim().length >= 15);
}
