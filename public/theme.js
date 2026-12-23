// Apply the saved palette before the portfolio or a project page paints.
try {
  if (localStorage.getItem("theme") === "dark") {
    document.documentElement.classList.add("night");
  }
} catch {
  // Storage can be disabled. Keep the default palette in that case.
}
