/* ===== FolioCraft - application logic ===== */

const STORAGE_KEY = "foliocraft-data";
const THEME_KEY = "foliocraft-theme";
const FIELDS = Object.keys(rules); // validation.js se
const MAX_SKILLS = 15;
// Required field woh hai jiska rule khali value par error de
const REQUIRED_FIELDS = FIELDS.filter((id) => rules[id]("") !== "");

const MAX_PHOTO_BYTES = 1024 * 1024; // 1 MB

let photo = ""; // image data URL
let skills = [];

/* Repeat hone wale sections. "main" wale parts entry bharne par lazmi hain. */
const LISTS = {
  project: {
    box: "projectInputs", button: "addProjectBtn", removeText: "Remove Project", max: 5,
    parts: [
      { key: "name", label: "Project Name", tag: "input", max: 60 },
      { key: "desc", label: "Description", tag: "textarea", max: 200 },
      { key: "url", label: "Project Link (optional)", tag: "input", max: 200 }
    ],
    errors: (p, used) => ({
      name: used && !p.name.trim() ? "Project name is required." : "",
      desc: used && p.desc.trim().length < 10 ? "Description needs at least 10 characters." : "",
      url: urlError(p.url)
    })
  },
  experience: {
    box: "experienceInputs", button: "addExperienceBtn", removeText: "Remove Experience", max: 5,
    parts: [
      { key: "role", label: "Role / Activity", tag: "input", max: 60 },
      { key: "org", label: "Organization / Society", tag: "input", max: 80 },
      { key: "duration", label: "Duration (optional)", tag: "input", max: 40 },
      { key: "desc", label: "Description (optional)", tag: "textarea", max: 200 }
    ],
    errors: (e, used) => ({
      role: used && !e.role.trim() ? "Role is required." : "",
      org: used && !e.org.trim() ? "Organization is required." : "",
      duration: "",
      desc: ""
    })
  },
  certificate: {
    box: "certificateInputs", button: "addCertificateBtn", removeText: "Remove Entry", max: 8,
    parts: [
      { key: "name", label: "Certificate / Achievement", tag: "input", max: 80 },
      { key: "issuer", label: "Issued By (optional)", tag: "input", max: 80 },
      { key: "year", label: "Year (optional)", tag: "input", max: 4 },
      { key: "url", label: "Proof Link (optional)", tag: "input", max: 200 }
    ],
    errors: (c, used) => ({
      name: used && !c.name.trim() ? "Title is required." : "",
      issuer: "",
      year: c.year.trim() ? rules.year(c.year.trim()) : "",
      url: urlError(c.url)
    })
  }
};

// lists.project, lists.experience, lists.certificate
const lists = {};

const $ = (id) => document.getElementById(id);

/* Naya element banata hai. textContent use hota hai, is liye
   user ka text kabhi HTML ki tarah run nahi hota. */
function make(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

/* ---------- Photo ---------- */
function photoError(file) {
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Only JPG or PNG images are allowed.";
  if (file.size > MAX_PHOTO_BYTES) return "Photo must be 1 MB or smaller.";
  return "";
}

function choosePhoto() {
  const input = $("photoInput");
  const file = input.files[0];
  if (!file) return;

  const message = photoError(file);
  $("photoInput-error").textContent = message;
  if (message) {
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    photo = reader.result;
    update();
  };
  reader.readAsDataURL(file);
}

function removePhoto() {
  photo = "";
  $("photoInput").value = "";
  $("photoInput-error").textContent = "";
  update();
}

/* ---------- Skills ---------- */
function addSkill() {
  const input = $("skillInput");
  const value = input.value.trim();
  let message = "";

  if (!value) message = "Type a skill first.";
  else if (skills.some((s) => s.toLowerCase() === value.toLowerCase())) message = "Skill already added.";
  else if (skills.length >= MAX_SKILLS) message = "Maximum " + MAX_SKILLS + " skills.";

  if (!message) {
    skills.push(value);
    input.value = "";
  }
  showResult(input, message, $("skillInput-error"));
  renderSkillList();
  update();
}

function renderSkillList() {
  $("skillList").replaceChildren(...skills.map((skill, i) => {
    const li = make("li", skill);
    const remove = make("button", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + skill);
    remove.addEventListener("click", () => {
      skills.splice(i, 1);
      renderSkillList();
      update();
    });
    li.append(remove);
    return li;
  }));
}

/* ---------- Projects, Experience, Certifications ---------- */
function urlError(url) {
  return url.trim() && !isValidUrl(url.trim()) ? "URL must start with http:// or https://" : "";
}

function emptyItem(type) {
  return Object.fromEntries(LISTS[type].parts.map((part) => [part.key, ""]));
}

// Saved data se list banata hai; kuch na ho to ek khali entry
function toList(type, saved) {
  if (!Array.isArray(saved) || !saved.length) return [emptyItem(type)];
  return saved.map((item) => {
    const clean = emptyItem(type);
    for (const key in clean) clean[key] = item[key] || "";
    return clean;
  });
}

function renderInputs(type) {
  const config = LISTS[type];
  const items = lists[type];

  $(config.box).replaceChildren(...items.map((item, i) => {
    const box = make("div", "", "entry-box");

    config.parts.forEach((part) => {
      const id = type + "-" + i + "-" + part.key;
      const label = make("label", part.label);
      label.htmlFor = id;
      const input = make(part.tag);
      input.id = id;
      input.maxLength = part.max;
      input.value = item[part.key];
      const error = make("small", "", "error");
      error.id = id + "-error";
      input.addEventListener("input", () => {
        item[part.key] = input.value;
        validateItem(type, i);
        update();
      });
      box.append(label, input, error);
    });

    if (items.length > 1) {
      const remove = make("button", config.removeText);
      remove.type = "button";
      remove.addEventListener("click", () => {
        items.splice(i, 1);
        renderInputs(type);
        update();
      });
      box.append(remove);
    }
    return box;
  }));
  $(config.button).disabled = items.length >= config.max;
}

function validateItem(type, i) {
  const item = lists[type][i];
  const used = Object.values(item).some((v) => v.trim());
  const errors = LISTS[type].errors(item, used);
  let ok = true;
  for (const key in errors) {
    const id = type + "-" + i + "-" + key;
    if (!showResult($(id), errors[key], $(id + "-error"))) ok = false;
  }
  return ok;
}

/* ---------- Completion bar ---------- */
function renderCompletion() {
  // Sirf sahi bhare huay required fields count hote hain
  const done = REQUIRED_FIELDS.filter((id) => !rules[id]($(id).value.trim())).length;
  const percent = Math.round((done / REQUIRED_FIELDS.length) * 100);
  $("completionBar").value = percent;
  $("completionText").textContent = done + " of " + REQUIRED_FIELDS.length + " required fields (" + percent + "%)";
}

/* ---------- Live preview ---------- */
function setText(id, value, placeholder) {
  $(id).textContent = value || placeholder || "";
}

function makeLink(url, text) {
  const a = make("a", text || url);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}

function renderPreview() {
  const data = {};
  FIELDS.forEach((id) => (data[id] = $(id).value.trim()));

  $("preview").className = $("template").value;
  if (photo) $("p-photo").src = photo;
  else $("p-photo").removeAttribute("src");
  $("p-photo").classList.toggle("hidden", !photo);

  setText("p-name", data.fullName, "Your Name");
  setText("p-title", data.title, "Your Headline");

  // Sirf valid contact details preview mein aati hain
  const contact = [];
  ["email", "phone"].forEach((key) => {
    if (data[key] && !rules[key](data[key])) contact.push(document.createTextNode(data[key]));
  });
  $("p-contact").replaceChildren(...contact.flatMap((item, i) => (i ? [" | ", item] : [item])));

  // Social links alag line mein. Address dikhta hai taake print par bhi parha ja sake
  const social = [];
  ["github", "linkedin", "website"].forEach((key) => {
    if (data[key] && !rules[key](data[key])) {
      social.push(makeLink(data[key], data[key].replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")));
    }
  });
  $("p-social").replaceChildren(...social.flatMap((item, i) => (i ? [" | ", item] : [item])));

  setText("p-about", data.about);
  $("p-aboutSec").classList.toggle("hidden", !data.about);

  const year = data.year && !rules.year(data.year) ? data.year : "";
  setText("p-degree", data.degree);
  setText("p-institute", [data.institute, year].filter(Boolean).join(" | "));
  $("p-eduSec").classList.toggle("hidden", !(data.degree || data.institute));

  $("p-skills").replaceChildren(...skills.map((s) => make("li", s)));
  $("p-skillSec").classList.toggle("hidden", skills.length === 0);

  const experience = lists.experience.filter((e) => e.role.trim());
  $("p-experience").replaceChildren(...experience.map((e) => {
    const div = make("div", "", "p-entry");
    div.append(make("strong", e.role.trim()));
    const meta = [e.org.trim(), e.duration.trim()].filter(Boolean).join(" | ");
    if (meta) div.append(make("p", meta, "p-meta"));
    if (e.desc.trim()) div.append(make("p", e.desc.trim()));
    return div;
  }));
  $("p-experienceSec").classList.toggle("hidden", experience.length === 0);

  const certificates = lists.certificate.filter((c) => c.name.trim());
  $("p-certificates").replaceChildren(...certificates.map((c) => {
    const div = make("div", "", "p-entry");
    div.append(make("strong", c.name.trim()));
    const year = c.year.trim() && !rules.year(c.year.trim()) ? c.year.trim() : "";
    const meta = [c.issuer.trim(), year].filter(Boolean).join(" | ");
    if (meta) div.append(make("p", meta, "p-meta"));
    const url = c.url.trim();
    if (url && isValidUrl(url)) div.append(makeLink(url));
    return div;
  }));
  $("p-certificateSec").classList.toggle("hidden", certificates.length === 0);

  const shown = lists.project.filter((p) => p.name.trim());
  $("p-projects").replaceChildren(...shown.map((p) => {
    const div = make("div", "", "p-entry");
    div.append(make("strong", p.name.trim()), make("p", p.desc.trim()));
    const url = p.url.trim();
    if (url && isValidUrl(url)) div.append(makeLink(url));
    return div;
  }));
  $("p-projectSec").classList.toggle("hidden", shown.length === 0);

  $("aboutCount").textContent = $("about").value.length + "/300";
}

/* ---------- Save / load (browser storage) ---------- */
function save() {
  const values = {};
  FIELDS.forEach((id) => (values[id] = $(id).value));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ values, skills, projects: lists.project, experience: lists.experience,
      certificates: lists.certificate, photo, template: $("template").value }));
  } catch (e) { /* storage band ho to app phir bhi chalti hai */ }
}

/* Purane version mein ek hi "link" field tha, usay sahi social field mein daalta hai */
function upgradeValues(values) {
  const result = { ...values };
  if (result.link) {
    const key = ["github", "linkedin"].find((k) => isSiteUrl(result.link, k + ".com")) || "website";
    result[key] = result[key] || result.link;
  }
  return result;
}

function fillForm(data) {
  const values = upgradeValues(data.values);
  FIELDS.forEach((id) => {
    $(id).value = values[id] || "";
    showResult($(id), "", $(id + "-error"));
    $(id).classList.remove("valid");
  });
  skills = Array.isArray(data.skills) ? [...data.skills] : [];
  lists.project = toList("project", data.projects);
  lists.experience = toList("experience", data.experience);
  lists.certificate = toList("certificate", data.certificates);
  photo = data.photo || "";
  $("photoInput").value = "";
  $("photoInput-error").textContent = "";
  $("template").value = data.template || "classic";
  $("skillInput").value = "";
  showResult($("skillInput"), "", $("skillInput-error"));
  renderSkillList();
  Object.keys(LISTS).forEach(renderInputs);
  update();
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function update() {
  renderPreview();
  renderCompletion();
  save();
  $("formMessage").textContent = "";
}

/* ---------- Theme ---------- */
function setTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark", dark);
  $("themeBtn").textContent = dark ? "Light Mode" : "Dark Mode";
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
}

/* ---------- Print ---------- */
function validateAll() {
  // map pehle sab fields check karta hai, taake saare errors dikhen
  const fieldResults = FIELDS.map(validateField);
  const listResults = Object.keys(LISTS).flatMap((type) =>
    lists[type].map((item, i) => validateItem(type, i)));
  return [...fieldResults, ...listResults].every(Boolean);
}

function printPortfolio() {
  const message = $("formMessage");
  if (!validateAll()) {
    message.textContent = "Please fix the highlighted fields before printing.";
    message.className = "bad";
    const first = document.querySelector(".invalid");
    if (first) first.focus();
    return;
  }
  message.textContent = "All good! Opening print window...";
  message.className = "good";
  window.print();
}

/* ---------- Sample data (demo ke liye) ---------- */
const SAMPLE = {
  values: {
    fullName: "Ali Ahmed",
    title: "Software Engineering Student",
    email: "ali.ahmed@example.com",
    phone: "0300-1234567",
    github: "https://github.com/username",
    linkedin: "https://linkedin.com/in/username",
    website: "https://example.com/ali",
    about: "First-year student who enjoys building simple and useful websites.",
    degree: "BS Software Engineering",
    institute: "Example University",
    year: "2030"
  },
  skills: ["HTML5", "CSS3", "JavaScript", "Teamwork"],
  projects: [{ name: "Student To-Do App", desc: "A small web app to manage daily study tasks.", url: "" }],
  experience: [{ role: "Event Volunteer", org: "University Computing Society", duration: "2026", desc: "Helped organise a coding workshop for new students." }],
  certificates: [{ name: "Responsive Web Design", issuer: "freeCodeCamp", year: "2026", url: "" }]
};

/* ---------- Events ---------- */
FIELDS.forEach((id) => {
  $(id).addEventListener("input", () => {
    validateField(id);
    update();
  });
  $(id).addEventListener("blur", () => validateField(id));
});

$("photoInput").addEventListener("change", choosePhoto);
$("removePhotoBtn").addEventListener("click", removePhoto);
$("template").addEventListener("change", update);
$("addSkillBtn").addEventListener("click", addSkill);
$("skillInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addSkill();
  }
});

Object.keys(LISTS).forEach((type) => {
  $(LISTS[type].button).addEventListener("click", () => {
    if (lists[type].length < LISTS[type].max) {
      lists[type].push(emptyItem(type));
      renderInputs(type);
      update();
    }
  });
});

$("portfolioForm").addEventListener("submit", (e) => e.preventDefault());
$("themeBtn").addEventListener("click", () =>
  setTheme(document.body.classList.contains("dark") ? "light" : "dark"));
$("printBtn").addEventListener("click", printPortfolio);
$("sampleBtn").addEventListener("click", () => {
  if (confirm("Replace the current data with sample data?")) fillForm(SAMPLE);
});
$("resetBtn").addEventListener("click", () => {
  if (confirm("Clear all data?")) fillForm({});
});

/* ---------- Start ---------- */
let savedTheme = "light";
try { savedTheme = localStorage.getItem(THEME_KEY) || "light"; } catch (e) {}
setTheme(savedTheme);
fillForm(load());
