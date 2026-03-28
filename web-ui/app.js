/* ============================================================
   Learn Rust -- Web UI Application
   ============================================================ */

/* --- Lesson Metadata --- */
const LESSONS = [
  { file: "README.md", num: "", title: "Course Overview", part: null },
  { file: "00-setup-and-cargo.md", num: "00", title: "Setup and Cargo", part: "Foundations" },
  { file: "01-variables-and-types.md", num: "01", title: "Variables and Types", part: "Foundations" },
  { file: "02-functions-and-control-flow.md", num: "02", title: "Functions and Control Flow", part: "Foundations" },
  { file: "03-how-memory-works.md", num: "03", title: "How Memory Works", part: "Foundations" },
  { file: "04-memory-safety.md", num: "04", title: "Memory Safety", part: "Foundations" },
  { file: "05-ownership.md", num: "05", title: "Ownership", part: "Foundations" },
  { file: "06-borrowing-and-references.md", num: "06", title: "Borrowing and References", part: "Foundations" },
  { file: "07-structs-and-methods.md", num: "07", title: "Structs and Methods", part: "Structuring Code" },
  { file: "08-enums-and-pattern-matching.md", num: "08", title: "Enums and Pattern Matching", part: "Structuring Code" },
  { file: "09-error-handling.md", num: "09", title: "Error Handling", part: "Structuring Code" },
  { file: "10-collections.md", num: "10", title: "Collections", part: "Structuring Code" },
  { file: "11-modules-and-crates.md", num: "11", title: "Modules and Crates", part: "Structuring Code" },
  { file: "12-generics.md", num: "12", title: "Generics", part: "Abstractions" },
  { file: "13-traits.md", num: "13", title: "Traits", part: "Abstractions" },
  { file: "14-lifetimes.md", num: "14", title: "Lifetimes", part: "Abstractions" },
  { file: "15-closures-and-iterators.md", num: "15", title: "Closures and Iterators", part: "Abstractions" },
  { file: "16-smart-pointers.md", num: "16", title: "Smart Pointers", part: "Advanced" },
  { file: "17-concurrency.md", num: "17", title: "Concurrency", part: "Advanced" },
  { file: "18-async-await.md", num: "18", title: "Async/Await", part: "Advanced" },
  { file: "19-strings-deep-dive.md", num: "19", title: "Strings Deep Dive", part: "Advanced" },
  { file: "20-unsafe-rust.md", num: "20", title: "Unsafe Rust", part: "Advanced" },
  { file: "21-macros.md", num: "21", title: "Macros", part: "Advanced" },
  { file: "22-testing.md", num: "22", title: "Testing", part: "Practical" },
  { file: "23-common-patterns.md", num: "23", title: "Common Patterns", part: "Practical" },
  { file: "24-project-cli-tool.md", num: "24", title: "Project: CLI Tool", part: "Practical" },
];

const PART_ORDER = ["Foundations", "Structuring Code", "Abstractions", "Advanced", "Practical"];

/* --- State --- */
let currentIndex = 0;
let readSet = new Set(JSON.parse(localStorage.getItem("rustReadLessons") || "[]"));
let lessonCache = {};
let rawContentCache = {};

/* --- DOM References --- */
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebar-overlay");
const hamburger = document.getElementById("hamburger");
const lessonListEl = document.getElementById("lesson-list");
const contentInner = document.getElementById("content-inner");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const markReadBtn = document.getElementById("mark-read-btn");
const mobileTitle = document.getElementById("mobile-title");
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");

/* --- Initialize --- */
function init() {
  buildSidebar();
  updateProgressBadges();
  loadLessonFromHash();
  bindEvents();
}

/* --- Sidebar Construction --- */
function buildSidebar() {
  let html = "";

  // Overview item (README)
  html += buildLessonItemHTML(0);

  let lastPart = null;
  for (let i = 1; i < LESSONS.length; i++) {
    const lesson = LESSONS[i];
    if (lesson.part !== lastPart) {
      html += `<div class="section-header">${lesson.part}</div>`;
      lastPart = lesson.part;
    }
    html += buildLessonItemHTML(i);
  }

  lessonListEl.innerHTML = html;
}

function buildLessonItemHTML(index) {
  const lesson = LESSONS[index];
  const isRead = readSet.has(lesson.file);
  const numLabel = lesson.num || "~";
  return `<div class="lesson-item" data-index="${index}">
    <span class="lesson-num">${numLabel}</span>
    <span class="lesson-title">${lesson.title}</span>
    <span class="read-dot ${isRead ? "completed" : ""}" data-file="${lesson.file}"></span>
  </div>`;
}

/* --- Lesson Loading --- */
async function loadLesson(index) {
  if (index < 0 || index >= LESSONS.length) return;

  currentIndex = index;
  const lesson = LESSONS[index];

  // Update URL hash
  window.location.hash = lesson.file.replace(".md", "");

  // Highlight sidebar and scroll active item into view
  document.querySelectorAll(".lesson-item").forEach((el, i) => {
    el.classList.toggle("active", i === index);
    if (i === index) {
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });

  // Update mobile title
  mobileTitle.textContent = lesson.title;

  // Close mobile sidebar
  closeMobileSidebar();

  // Update nav buttons
  prevBtn.disabled = index === 0;
  nextBtn.disabled = index === LESSONS.length - 1;
  updateMarkReadBtn();

  // Show loading state
  contentInner.innerHTML = '<div class="loading">Loading lesson...</div>';

  try {
    let html;
    if (lessonCache[lesson.file]) {
      html = lessonCache[lesson.file];
    } else {
      const mdText = await fetchMarkdown(lesson.file);
      rawContentCache[lesson.file] = mdText;
      html = renderMarkdown(mdText);
      lessonCache[lesson.file] = html;
    }
    contentInner.innerHTML = html;
    addCopyButtons();
    highlightAllCode();
    contentInner.style.animation = "none";
    void contentInner.offsetHeight;
    contentInner.style.animation = "fadeIn 0.25s ease";
    window.scrollTo({ top: 0, behavior: "instant" });
  } catch (err) {
    contentInner.innerHTML =
      `<div class="loading">Failed to load lesson: ${lesson.file}<br>` +
      `<small style="color:var(--text-muted)">${err.message}</small></div>`;
  }
}

async function fetchMarkdown(file) {
  if (rawContentCache[file]) return rawContentCache[file];
  const resp = await fetch("../" + file);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const text = await resp.text();
  rawContentCache[file] = text;
  return text;
}

function renderMarkdown(mdText) {
  marked.setOptions({
    breaks: false,
    gfm: true,
    headerIds: true,
  });
  return marked.parse(mdText);
}

function highlightAllCode() {
  document.querySelectorAll("pre code").forEach((block) => {
    hljs.highlightElement(block);
  });
}

function addCopyButtons() {
  document.querySelectorAll("pre").forEach((pre) => {
    const btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.textContent = "Copy";
    btn.addEventListener("click", () => {
      const code = pre.querySelector("code");
      if (!code) return;
      navigator.clipboard.writeText(code.textContent).then(() => {
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = "Copy";
          btn.classList.remove("copied");
        }, 1500);
      });
    });
    pre.appendChild(btn);
  });
}

/* --- Read Tracking --- */
function toggleRead(file) {
  if (readSet.has(file)) {
    readSet.delete(file);
  } else {
    readSet.add(file);
  }
  localStorage.setItem("rustReadLessons", JSON.stringify([...readSet]));
  updateProgressBadges();
  updateReadDots();
  updateMarkReadBtn();
}

function updateProgressBadges() {
  const count = readSet.size;
  const total = LESSONS.length;
  const text = `${count}/${total}`;
  document.getElementById("progress-badge").textContent = text;
  document.getElementById("progress-badge-mobile").textContent = text;
}

function updateReadDots() {
  document.querySelectorAll(".read-dot").forEach((dot) => {
    const file = dot.dataset.file;
    dot.classList.toggle("completed", readSet.has(file));
  });
}

function updateMarkReadBtn() {
  const file = LESSONS[currentIndex].file;
  const isRead = readSet.has(file);
  markReadBtn.textContent = isRead ? "Completed" : "Mark as read";
  markReadBtn.classList.toggle("is-read", isRead);
}

/* --- Hash-based Navigation --- */
function loadLessonFromHash() {
  const hash = window.location.hash.slice(1);
  if (hash) {
    const idx = LESSONS.findIndex(
      (l) => l.file.replace(".md", "") === hash
    );
    if (idx !== -1) {
      loadLesson(idx);
      return;
    }
  }
  loadLesson(0);
}

/* --- Mobile Sidebar --- */
function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("open");
  hamburger.classList.remove("open");
}

function toggleMobileSidebar() {
  const isOpen = sidebar.classList.contains("open");
  sidebar.classList.toggle("open", !isOpen);
  sidebarOverlay.classList.toggle("open", !isOpen);
  hamburger.classList.toggle("open", !isOpen);
}

/* --- Event Binding --- */
function bindEvents() {
  // Sidebar lesson clicks
  lessonListEl.addEventListener("click", (e) => {
    const item = e.target.closest(".lesson-item");
    if (item) {
      loadLesson(parseInt(item.dataset.index, 10));
    }
  });

  // Nav buttons
  prevBtn.addEventListener("click", () => loadLesson(currentIndex - 1));
  nextBtn.addEventListener("click", () => loadLesson(currentIndex + 1));

  // Mark read
  markReadBtn.addEventListener("click", () => {
    toggleRead(LESSONS[currentIndex].file);
  });

  // Mobile hamburger
  hamburger.addEventListener("click", toggleMobileSidebar);
  sidebarOverlay.addEventListener("click", closeMobileSidebar);

  // Hash change
  window.addEventListener("hashchange", loadLessonFromHash);

  // Keyboard navigation
  document.addEventListener("keydown", handleKeydown);

  // Search
  searchInput.addEventListener("input", handleSearchInput);
  searchInput.addEventListener("focus", () => {
    if (searchInput.value.trim().length >= 2) {
      searchResults.classList.add("active");
    }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) {
      searchResults.classList.remove("active");
    }
  });
}

function handleKeydown(e) {
  // Skip if user is typing in search
  if (document.activeElement === searchInput) return;

  if (e.key === "ArrowLeft") {
    e.preventDefault();
    loadLesson(currentIndex - 1);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    loadLesson(currentIndex + 1);
  }
}

/* --- Search --- */
let searchDebounce = null;

function handleSearchInput() {
  clearTimeout(searchDebounce);
  const query = searchInput.value.trim();

  if (query.length < 2) {
    searchResults.classList.remove("active");
    searchResults.innerHTML = "";
    return;
  }

  searchDebounce = setTimeout(() => performSearch(query), 200);
}

async function performSearch(query) {
  const results = [];
  const lowerQuery = query.toLowerCase();

  // First check title matches
  LESSONS.forEach((lesson, index) => {
    if (lesson.title.toLowerCase().includes(lowerQuery)) {
      results.push({ index, title: lesson.title, snippet: "Title match", score: 10 });
    }
  });

  // Then check content -- fetch all not-yet-cached lessons
  const fetchPromises = LESSONS.map((lesson) => fetchMarkdown(lesson.file).catch(() => ""));
  await Promise.all(fetchPromises);

  LESSONS.forEach((lesson, index) => {
    const content = rawContentCache[lesson.file] || "";
    const lowerContent = content.toLowerCase();
    const pos = lowerContent.indexOf(lowerQuery);
    if (pos !== -1) {
      // Already added as title match?
      if (results.find((r) => r.index === index && r.score === 10)) return;
      const start = Math.max(0, pos - 40);
      const end = Math.min(content.length, pos + query.length + 60);
      let snippet = (start > 0 ? "..." : "") +
        content.substring(start, end).replace(/\n/g, " ") +
        (end < content.length ? "..." : "");
      results.push({ index, title: lesson.title, snippet, score: 1 });
    }
  });

  results.sort((a, b) => b.score - a.score);
  renderSearchResults(results.slice(0, 12), query);
}

function renderSearchResults(results, query) {
  if (results.length === 0) {
    searchResults.innerHTML = '<div class="search-result-item"><div class="result-title">No results found</div></div>';
    searchResults.classList.add("active");
    return;
  }

  const regex = new RegExp(`(${escapeRegex(query)})`, "gi");
  searchResults.innerHTML = results
    .map((r) => {
      const highlightedSnippet = r.snippet.replace(regex, "<mark>$1</mark>");
      return `<div class="search-result-item" data-index="${r.index}">
        <div class="result-title">${r.title}</div>
        <div class="result-snippet">${highlightedSnippet}</div>
      </div>`;
    })
    .join("");

  searchResults.classList.add("active");

  // Bind clicks
  searchResults.querySelectorAll(".search-result-item").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = parseInt(el.dataset.index, 10);
      if (!isNaN(idx)) {
        loadLesson(idx);
        searchInput.value = "";
        searchResults.classList.remove("active");
      }
    });
  });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* --- Start --- */
document.addEventListener("DOMContentLoaded", init);
