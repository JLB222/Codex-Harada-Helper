// Find the board and its central grid.
const boardLayout = document.querySelector("#board-layout");
// Find the existing central grid.
const goalGrid = document.querySelector("#goal-grid");
// Preserve the original storage key for the central grid.
const storageKey = "haradaHelper.centralGoalGrid";
// Store supporting actions separately from the central grid.
const actionsStorageKey = "haradaHelper.pillarActions";
// List the positions surrounding the middle cell.
const surroundingPositions = [0, 1, 2, 3, 5, 6, 7, 8];

// Load an array of strings with the expected length.
function loadValues(key, length) {
  // Handle unavailable storage and malformed saved data.
  try {
    // Read and parse the saved array.
    const values = JSON.parse(localStorage.getItem(key));
    // Return only valid saved values.
    if (Array.isArray(values) && values.length === length && values.every((value) => typeof value === "string")) {
      // Use the saved array.
      return values;
    }
  } catch {
    // Fall back to empty fields when reading fails.
  }
  // Provide empty fields for a new board.
  return Array(length).fill("");
}

// Save an array without interrupting editing if storage is blocked.
function saveValues(key, values) {
  // Attempt to write the current values.
  try {
    // Serialize the values for browser storage.
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Keep the current board usable in memory.
  }
}

// Restore the central goal and pillars.
const goalValues = loadValues(storageKey, 9);
// Restore eight actions for each of the eight pillars.
const actionValues = loadValues(actionsStorageKey, 64);
// Keep references to the mirrored pillar titles.
const pillarTitles = [];

// Create an editable labeled cell.
function createEditableCell(labelText, value, onChange, isCentral = false) {
  // Create a label so the whole cell can focus its input.
  const cell = document.createElement("label");
  // Apply the shared cell style.
  cell.className = "goal-cell";
  // Highlight the central goal cell when appropriate.
  if (isCentral) cell.classList.add("goal-cell--central");
  // Create the visible field label.
  const label = document.createElement("span");
  // Style the label.
  label.className = "cell-label";
  // Set the field name.
  label.textContent = labelText;
  // Create a multiline input.
  const input = document.createElement("textarea");
  // Style the input.
  input.className = "cell-text";
  // Restore the field value.
  input.value = value;
  // Save edits through the supplied callback.
  input.addEventListener("input", () => onChange(input.value));
  // Place the label and input inside the cell.
  cell.append(label, input);
  // Return the completed cell.
  return cell;
}

// Update a pillar group heading and center when its text changes.
function updatePillarTitle(pillarIndex) {
  // Use the numbered name until the pillar has text.
  const title = goalValues[surroundingPositions[pillarIndex]].trim() || `Pillar ${pillarIndex + 1}`;
  // Find the corresponding display elements.
  const display = pillarTitles[pillarIndex];
  // Skip updates until the group has been created.
  if (!display) return;
  // Show the pillar name in its heading.
  display.heading.textContent = title;
  // Show the same name in the middle cell.
  display.center.textContent = title;
}

// Create the original nine central fields.
goalValues.forEach((value, position) => {
  // Find the pillar number or identify the central goal.
  const pillarIndex = surroundingPositions.indexOf(position);
  // Name the field according to its position.
  const labelText = position === 4 ? "Central goal" : `Pillar ${pillarIndex + 1}`;
  // Create and save edits to this field.
  const cell = createEditableCell(labelText, value, (newValue) => {
    // Update the central grid value.
    goalValues[position] = newValue;
    // Persist the central grid.
    saveValues(storageKey, goalValues);
    // Update the matching group for pillar fields.
    if (pillarIndex !== -1) updatePillarTitle(pillarIndex);
  }, position === 4);
  // Add the field to the central grid.
  goalGrid.append(cell);
});

// Create a surrounding grid for each pillar.
surroundingPositions.forEach((position, pillarIndex) => {
  // Create the group container.
  const group = document.createElement("section");
  // Style the group.
  group.className = "board-group";
  // Place the group around the central grid on wide screens.
  group.style.setProperty("--group-area", `pillar${pillarIndex + 1}`);
  // Create the group heading.
  const heading = document.createElement("h2");
  // Give the heading a unique identifier.
  heading.id = `pillar-heading-${pillarIndex}`;
  // Associate the section with its heading.
  group.setAttribute("aria-labelledby", heading.id);
  // Create the nine-cell grid.
  const grid = document.createElement("div");
  // Style the grid.
  grid.className = "goal-grid";
  // Create the eight actions and the mirrored center.
  for (let cellIndex = 0; cellIndex < 9; cellIndex++) {
    // Display the pillar name in the middle.
    if (cellIndex === 4) {
      // Create a read-only center cell.
      const centerCell = document.createElement("div");
      // Highlight the center.
      centerCell.className = "goal-cell goal-cell--central";
      // Create the live pillar text.
      const center = document.createElement("p");
      // Style the text.
      center.className = "cell-value";
      // Keep references for future edits.
      pillarTitles[pillarIndex] = { heading, center };
      // Set the initial title.
      updatePillarTitle(pillarIndex);
      // Assemble the center cell.
      centerCell.append(center);
      // Add the center to the grid.
      grid.append(centerCell);
      // Continue to the next position.
      continue;
    }
    // Map the cell to one of eight stored actions.
    const actionIndex = pillarIndex * 8 + surroundingPositions.indexOf(cellIndex);
    // Create the editable action cell.
    const cell = createEditableCell(`Action ${surroundingPositions.indexOf(cellIndex) + 1}`, actionValues[actionIndex], (newValue) => {
      // Update this action.
      actionValues[actionIndex] = newValue;
      // Persist all actions.
      saveValues(actionsStorageKey, actionValues);
    });
    // Add the action to the grid.
    grid.append(cell);
  }
  // Assemble the section.
  group.append(heading, grid);
  // Add the section to the board.
  boardLayout.append(group);
});
