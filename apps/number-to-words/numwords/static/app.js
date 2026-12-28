"use strict";

const byId = (id) => document.getElementById(id);
const form = byId("form");
const input = byId("number");
const message = byId("message");
const choices = byId("choices");
const result = byId("result");

const NAMES = { indian: "Indian", international: "International" };

let current = null; // the result on screen
let latest = 0; // ignores replies that arrive out of order
let errorTimer;
let showPendingError = null;

function say(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

function reset() {
  clearTimeout(errorTimer);
  showPendingError = null;
  current = null;
  result.hidden = true;
  choices.hidden = true;
  choices.replaceChildren();
  input.removeAttribute("aria-invalid");
  say("");
}

function show(data) {
  current = data;
  byId("words").textContent = data.words;
  byId("grouped").textContent = data.grouped;
  byId("normalized").textContent = data.normalized;
  byId("system").textContent = data.system_label;
  result.hidden = false;
}

function offer(data) {
  say("This number reads differently in each system. Choose one:");
  for (const [system, grouped] of Object.entries(data.choices)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${NAMES[system]}: ${grouped}`;
    button.addEventListener("click", () => {
      const radio = form.querySelector(`input[value="${system}"]`);
      radio.checked = true;
      radio.focus();
      update(true);
    });
    choices.append(button);
  }
  choices.hidden = false;
}

// "now" shows errors at once; while typing they wait, so that a half-typed
// "1,2" is not flagged immediately.
async function update(now = false) {
  const id = ++latest;
  const value = input.value;
  if (!value.trim()) return reset();

  let response, data;
  try {
    response = await fetch("/api/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value, system: new FormData(form).get("system") }),
    });
    data = await response.json();
  } catch {
    if (id !== latest) return;
    reset();
    say("Cannot reach the converter. Is numwords-web still running?", true);
    return;
  }
  if (id !== latest) return;

  reset();
  if (response.ok) return show(data);
  if (data.code === "ambiguous") return offer(data);
  showPendingError = () => {
    clearTimeout(errorTimer);
    showPendingError = null;
    input.setAttribute("aria-invalid", "true");
    say(data.error, true);
  };
  if (now) showPendingError();
  else errorTimer = setTimeout(showPendingError, 600);
}

async function copy(button) {
  if (!current) return;
  const text = current[button.dataset.copy];
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    getSelection().selectAllChildren(byId(button.dataset.copy));
    button.textContent = "Press Ctrl+C";
  }
  say(
    button.textContent === "Copied"
      ? "Copied."
      : "Text selected. Copy it with your keyboard.",
  );
  setTimeout(() => (button.textContent = "Copy"), 2000);
}

function download() {
  if (!current) return;
  const url = URL.createObjectURL(
    new Blob([current.report], { type: "text/plain" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "number-in-words.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

input.addEventListener("input", () => update());
// Leaving the field shows a waiting error without converting again.
input.addEventListener("blur", () => showPendingError?.());
input.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    input.value = "";
    update();
  } else if (event.key === "Enter") {
    event.preventDefault();
    update(true);
  }
});
form.addEventListener("change", (event) => {
  if (event.target.name === "system") update(true);
});
form.addEventListener("submit", (event) => event.preventDefault());
for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", () => copy(button));
}
byId("download").addEventListener("click", download);
if (input.value) update(true); // restored by the browser after a reload
