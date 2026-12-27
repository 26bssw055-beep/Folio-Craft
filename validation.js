/* ===== Input validation rules =====
   Har rule value leta hai aur error message return karta hai.
   Khali string "" ka matlab hai value sahi hai. */

const rules = {
  fullName: function (v) {
    if (!v) return "Name is required.";
    if (v.length < 3) return "Name must be at least 3 characters.";
    if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return "Use letters and spaces only.";
    return "";
  },
  title: function (v) {
    if (!v) return "Headline is required.";
    return v.length < 3 ? "Headline is too short." : "";
  },
  email: function (v) {
    if (!v) return "Email is required.";
    return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v) ? "" : "Enter a valid email address.";
  },
  phone: function (v) {
    if (!v) return ""; // optional
    // Pakistani mobile: 03XX-XXXXXXX ya +92 3XX XXXXXXX
    return /^(\+92|0)[ -]?3\d{2}[ -]?\d{7}$/.test(v) ? "" : "Format: 0300-1234567 or +92 300 1234567";
  },
  github: function (v) {
    if (!v) return ""; // optional
    return isSiteUrl(v, "github.com") ? "" : "Enter a link like https://github.com/username";
  },
  linkedin: function (v) {
    if (!v) return ""; // optional
    return isSiteUrl(v, "linkedin.com") ? "" : "Enter a link like https://linkedin.com/in/username";
  },
  website: function (v) {
    if (!v) return ""; // optional
    return isValidUrl(v) ? "" : "URL must start with http:// or https://";
  },
  about: function (v) {
    if (!v) return "About Me is required.";
    return v.length < 20 ? "Write at least 20 characters." : "";
  },
  degree: function (v) {
    return v ? "" : "Degree is required.";
  },
  institute: function (v) {
    return v ? "" : "Institute is required.";
  },
  year: function (v) {
    if (!v) return ""; // optional
    const n = Number(v);
    return /^\d{4}$/.test(v) && n >= 2000 && n <= 2040 ? "" : "Enter a year from 2000 to 2040.";
  }
};

function isValidUrl(text) {
  try {
    const url = new URL(text);
    return (url.protocol === "http:" || url.protocol === "https:") && !/\s/.test(text);
  } catch (e) {
    return false;
  }
}

/* Check karta hai ke link usi website (ya uske subdomain) ka hai */
function isSiteUrl(text, domain) {
  if (!isValidUrl(text)) return false;
  const host = new URL(text).hostname;
  return host === domain || host.endsWith("." + domain);
}

/* Input ke neeche error dikhata hai. true = valid */
function showResult(input, message, errorElement) {
  errorElement.textContent = message;
  input.classList.toggle("invalid", message !== "");
  input.classList.toggle("valid", message === "" && input.value.trim() !== "");
  input.setAttribute("aria-invalid", message !== "");
  return message === "";
}

function validateField(id) {
  const input = document.getElementById(id);
  const message = rules[id](input.value.trim());
  return showResult(input, message, document.getElementById(id + "-error"));
}