// Find the board and its central grid.
const boardLayout = document.querySelector("#board-layout");
// Find the existing central grid.
const goalGrid = document.querySelector("#goal-grid");
// Find the daily reset control and its status message.
const resetButton = document.querySelector("#reset-completion");
// Find the live status message.
const resetStatus = document.querySelector("#reset-status");
// Preserve the original storage key for the central grid.
const storageKey = "haradaHelper.centralGoalGrid";
// Store supporting actions separately from the central grid.
const actionsStorageKey = "haradaHelper.pillarActions";
// Store the border colors independently of the text.
const colorsStorageKey = "haradaHelper.pillarColors";
// Store completion separately so action text stays unchanged.
const completionStorageKey = "haradaHelper.actionCompletion";
// Match the original cell border color by default.
const defaultPillarColor = "#a6b2c2";
// List the positions surrounding the middle cell.
const surroundingPositions = [0, 1, 2, 3, 5, 6, 7, 8];

// Load an array of the expected type and length.
function loadValues(key, length, defaultValue = "") {
  // Handle unavailable storage and malformed saved data.
  try {
    // Read and parse the saved array.
    const values = JSON.parse(localStorage.getItem(key));
    // Return only valid saved values.
    if (Array.isArray(values) && values.length === length && values.every((value) => typeof value === typeof defaultValue)) {
      // Use the saved array.
      return values;
    }
  } catch {
    // Fall back to empty fields when reading fails.
  }
  // Provide empty fields for a new board.
  return Array(length).fill(defaultValue);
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
// Restore each action's checked state.
const actionCompletion = loadValues(completionStorageKey, 64, false);
// Keep the checkbox elements so they can be reset together.
const actionCheckboxes = [];
// Accept only valid hexadecimal colors from storage.
const pillarColors = loadValues(colorsStorageKey, 8).map((color) =>
  /^#[0-9a-f]{6}$/i.test(color) ? color : defaultPillarColor
);
// Keep references to the mirrored pillar titles.
const pillarTitles = [];
// Keep references to the linked cells and groups.
const pillarCells = [];
// Track each action group as it is created.
const pillarGroups = [];
// Give each text field a unique label target.
let nextFieldId = 0;

// Create an editable labeled cell.
function createEditableCell(labelText, value, onChange, isCentral = false) {
  // Create a container for the editor and optional color picker.
  const cell = document.createElement("div");
  // Apply the shared cell style.
  cell.className = "goal-cell";
  // Highlight the central goal cell when appropriate.
  if (isCentral) cell.classList.add("goal-cell--central");
  // Associate the text field with its visible label.
  const editor = document.createElement("div");
  // Let the editor fill the cell.
  editor.className = "cell-editor";
  // Create the visible field label.
  const label = document.createElement("label");
  // Style the label.
  label.className = "cell-label";
  // Set the field name.
  label.textContent = labelText;
  // Create a multiline input.
  const input = document.createElement("textarea");
  // Connect the label even when it moves beside a picker.
  input.id = `cell-field-${nextFieldId++}`;
  // Associate the visible label with this text field.
  label.htmlFor = input.id;
  // Style the input.
  input.className = "cell-text";
  // Restore the field value.
  input.value = value;
  // Save edits through the supplied callback.
  input.addEventListener("input", () => onChange(input.value));
  // Place the label and input inside the editor.
  editor.append(label, input);
  // Add the editor to the cell.
  cell.append(editor);
  // Return the completed cell.
  return cell;
}

// Apply the same border color to a pillar and its action grid.
function updatePillarColor(pillarIndex) {
  // Read the current color.
  const color = pillarColors[pillarIndex];
  // Color the central pillar cell.
  pillarCells[pillarIndex]?.style.setProperty("--pillar-color", color);
  // Color the action group and its cells through inheritance.
  pillarGroups[pillarIndex]?.style.setProperty("--pillar-color", color);
}

// Add a separate, accessible color picker to a pillar cell.
function addPillarColorPicker(cell, pillarIndex) {
  // Create a row for the pillar label and color swatch.
  const labelRow = document.createElement("div");
  // Style the row to keep both controls on the same line.
  labelRow.className = "cell-label-row";
  // Move the existing text label into the row.
  labelRow.append(cell.querySelector(".cell-label"));
  // Create the color input.
  const picker = document.createElement("input");
  // Style the native input as a compact swatch.
  picker.className = "color-picker";
  // Use the browser's color selection control.
  picker.type = "color";
  // Restore the saved color.
  picker.value = pillarColors[pillarIndex];
  // Identify the pillar for assistive technology.
  picker.setAttribute("aria-label", `Pillar ${pillarIndex + 1} border color`);
  // Update the linked borders as the color changes.
  picker.addEventListener("input", () => {
    // Remember the selected color.
    pillarColors[pillarIndex] = picker.value;
    // Refresh both linked borders.
    updatePillarColor(pillarIndex);
    // Save the color choices.
    saveValues(colorsStorageKey, pillarColors);
  });
  // Place the swatch beside the pillar label.
  labelRow.append(picker);
  // Keep the label row above the text field.
  cell.prepend(labelRow);
}

// Place a completion checkbox beside an action's text label.
function addActionCheckbox(cell, actionIndex) {
  // Create a row for the label and checkbox.
  const labelRow = document.createElement("div");
  // Use the same layout as the pillar color controls.
  labelRow.className = "cell-label-row";
  // Move the text label into the row.
  labelRow.append(cell.querySelector(".cell-label"));
  // Create a native checkbox.
  const checkbox = document.createElement("input");
  // Identify the control as a checkbox.
  checkbox.type = "checkbox";
  // Style the checkbox.
  checkbox.className = "action-checkbox";
  // Restore the saved completion state.
  checkbox.checked = actionCompletion[actionIndex];
  // Keep this checkbox at its corresponding action index.
  actionCheckboxes[actionIndex] = checkbox;
  // Identify both the action and its pillar for assistive technology.
  checkbox.setAttribute("aria-label", `Mark action ${actionIndex % 8 + 1} in pillar ${Math.floor(actionIndex / 8) + 1} complete`);
  // Save the state whenever the checkbox changes.
  checkbox.addEventListener("change", () => {
    // Clear the previous reset message when progress changes.
    resetStatus.textContent = "";
    // Update this action's completion state.
    actionCompletion[actionIndex] = checkbox.checked;
    // Persist all completion states.
    saveValues(completionStorageKey, actionCompletion);
  });
  // Place the checkbox beside the action label.
  labelRow.append(checkbox);
  // Keep the row above the text field.
  cell.prepend(labelRow);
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
  // Add color controls only to the eight pillar cells.
  if (pillarIndex !== -1) {
    // Mark this cell for pillar border styling.
    cell.classList.add("goal-cell--pillar");
    // Retain the cell for color updates.
    pillarCells[pillarIndex] = cell;
    // Add the color picker.
    addPillarColorPicker(cell, pillarIndex);
    // Apply the restored color.
    updatePillarColor(pillarIndex);
  }
  // Add the field to the central grid.
  goalGrid.append(cell);
});

// Clear only completion states when the user starts a new day.
resetButton.addEventListener("click", () => {
  // Uncheck every action in both the saved state and the page.
  actionCheckboxes.forEach((checkbox, actionIndex) => {
    // Clear the stored completion value.
    actionCompletion[actionIndex] = false;
    // Update the visible checkbox.
    checkbox.checked = false;
  });
  // Persist the reset without changing goals, actions or colors.
  saveValues(completionStorageKey, actionCompletion);
  // Announce the completed reset.
  resetStatus.textContent = "It's a brand new day!";
});

// Create a surrounding grid for each pillar.
surroundingPositions.forEach((position, pillarIndex) => {
  // Create the group container.
  const group = document.createElement("section");
  // Style the group.
  group.className = "board-group board-group--pillar";
  // Retain the group for linked border updates.
  pillarGroups[pillarIndex] = group;
  // Apply the pillar's current color to the group.
  updatePillarColor(pillarIndex);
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
    // Add the completion control to the action cell.
    addActionCheckbox(cell, actionIndex);
    // Add the action to the grid.
    grid.append(cell);
  }
  // Assemble the section.
  group.append(heading, grid);
  // Add the section to the board.
  boardLayout.append(group);
});
