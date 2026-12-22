const form = document.querySelector("#creator-form");
const output = document.querySelector("#output");
const generateButton = document.querySelector("#generate");
const copyButton = document.querySelector("#copy");
const status = document.querySelector("#status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const value = (id) => document.querySelector(id).value.trim();
  const payload = {
    task: value("#format"),
    topic: value("#topic"),
    platform: value("#platform"),
    tone: value("#tone"),
    audience: value("#audience"),
    language: value("#language"),
    niche: value("#niche"),
    angle: value("#angle"),
    creatorStyle: value("#creator-style"),
    goal: value("#goal"),
  };

  if (!payload.topic) return;

  generateButton.disabled = true;
  copyButton.disabled = true;
  generateButton.textContent = "Building your content…";
  output.textContent = "CreatorFlow is building a more tailored result. This can take a few seconds…";
  output.classList.remove("empty");
  status.textContent = "";

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");

    output.textContent = data.text;
    copyButton.disabled = false;
    status.textContent = `Generated with ${data.model}.`;
  } catch (error) {
    output.textContent = error.message || "Could not connect to CreatorFlow. Make sure the local server is running.";
    status.textContent = "Generation failed.";
  } finally {
    generateButton.disabled = false;
    generateButton.innerHTML = 'Generate better content <span>↗</span>';
  }
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    status.textContent = "Copied to clipboard.";
  } catch {
    status.textContent = "Select the result and copy it manually.";
  }
});
