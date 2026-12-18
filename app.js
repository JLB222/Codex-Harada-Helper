// Identify the grid container in the page.
const goalGrid = document.querySelector("#goal-grid");
// Keep the storage key specific to this board.
const storageKey = "haradaHelper.centralGoalGrid";
// Start with an empty board if saved data is unavailable.
let cellValues = Array(9).fill("");

// Try to restore the board from browser storage.
try {
  // Read the saved text, if any.
  const savedValues = JSON.parse(localStorage.getItem(storageKey));
  // Accept only an array containing nine strings.
  if (Array.isArray(savedValues) && savedValues.length === 9 && savedValues.every((value) => typeof value === "string")) {
    // Use the restored values for the grid.
    cellValues = savedValues;
  }
} catch {
  // Keep the empty board when storage is unavailable or invalid.
}

// Count the supporting pillars around the center.
let pillarNumber = 0;
// Create one editable cell for each grid position.
cellValues.forEach((value, index) => {
  // Identify the middle position.
  const isCentral = index === 4;
  // Number only the surrounding cells.
  const labelText = isCentral ? "Central goal" : `Pillar ${++pillarNumber}`;
  // Create a label that makes the entire box clickable.
  const cell = document.createElement("label");
  // Apply the shared cell styling.
  cell.className = "goal-cell";
  // Highlight the central goal.
  if (isCentral) cell.classList.add("goal-cell--central");
  // Create the visible label text.
  const label = document.createElement("span");
  // Style the label.
  label.className = "cell-label";
  // Set the accessible name for the field.
  label.textContent = labelText;
  // Create a multiline text field.
  const input = document.createElement("textarea");
  // Style the text field.
  input.className = "cell-text";
  // Restore any existing text.
  input.value = value;
  // Save changes as the user types.
  input.addEventListener("input", () => {
    // Update the corresponding board position.
    cellValues[index] = input.value;
    // Attempt to persist the current board.
    try {
      // Store all nine values together.
      localStorage.setItem(storageKey, JSON.stringify(cellValues));
    } catch {
      // Leave editing available when browser storage is blocked.
    }
  });
  // Put the label and field inside the box.
  cell.append(label, input);
  // Add the box to the grid.
  goalGrid.append(cell);
});
