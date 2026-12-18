const MISSING_VALUE_PLACEHOLDER = "—";
const PRICE_DECIMAL_PLACES = 2;
const REORDER_BADGE_PREFIX = "▲ ";
const STATUS_LABELS = {
  needsReorder: "Needs reorder",
  discontinued: "Discontinued",
  ok: "OK",
};

const apiClient = new NorthwindApiClient();
let loadedProducts = [];

const elements = {
  summaryProductCount: document.getElementById("summary-product-count"),
  summaryReorderCount: document.getElementById("summary-reorder-count"),
  summaryStockValue: document.getElementById("summary-stock-value"),
  contentArea: document.getElementById("content-area"),
  loadingState: document.getElementById("loading-state"),
  errorState: document.getElementById("error-state"),
  errorMessage: document.getElementById("error-message"),
  retryButton: document.getElementById("retry-button"),
  emptyState: document.getElementById("empty-state"),
  tableWrapper: document.getElementById("table-wrapper"),
  tableBody: document.getElementById("inventory-table-body"),
  categoryFilter: document.getElementById("category-filter"),
  nameSearch: document.getElementById("name-search"),
  sortOrder: document.getElementById("sort-order"),
};

/**
 * Enables or disables all filter and sort controls so users cannot interact
 * with incomplete or failed catalog state.
 *
 * @param {boolean} isDisabled - True to disable controls, false to enable them.
 */
function setControlsDisabled(isDisabled) {
  elements.categoryFilter.disabled = isDisabled;
  elements.nameSearch.disabled = isDisabled;
  elements.sortOrder.disabled = isDisabled;
}

/**
 * Toggles visibility of the content state panels and updates aria-busy.
 *
 * @param {"loading"|"error"|"empty"|"table"} activeState - State to display.
 * @param {string} errorText - Error detail shown when activeState is "error".
 */
function showContentState(activeState, errorText = "") {
  const isLoading = activeState === "loading";
  elements.contentArea.setAttribute("aria-busy", String(isLoading));
  elements.loadingState.hidden = activeState !== "loading";
  elements.errorState.hidden = activeState !== "error";
  elements.emptyState.hidden = activeState !== "empty";
  elements.tableWrapper.hidden = activeState !== "table";

  if (activeState === "error") {
    elements.errorMessage.textContent = errorText;
  }
}

/**
 * Resolves the display status label and CSS modifier class for a product
 * by calling product.needsReorder() so the rule stays exclusively in Product.
 *
 * @param {Product} product - Product instance to evaluate.
 * @returns {{label: string, modifierClass: string, isFlagged: boolean}} Badge descriptor.
 */
function getProductStatus(product) {
  if (product.needsReorder()) {
    return {
      label: REORDER_BADGE_PREFIX + STATUS_LABELS.needsReorder,
      modifierClass: "status-badge-reorder",
      isFlagged: true,
    };
  }

  if (product.discontinued) {
    return {
      label: STATUS_LABELS.discontinued,
      modifierClass: "status-badge-discontinued",
      isFlagged: false,
    };
  }

  return {
    label: STATUS_LABELS.ok,
    modifierClass: "status-badge-ok",
    isFlagged: false,
  };
}

/**
 * Creates a table cell with safe textContent and a data-label attribute
 * used by the mobile card layout.
 *
 * @param {string} label - Column label for mobile cards.
 * @param {string} cellText - Plain text value rendered inside the cell.
 * @param {string} className - Optional CSS class name for styling and alignment.
 * @returns {HTMLTableCellElement} Configured td element.
 */
function createDataCell(label, cellText, className = "") {
  const cellElement = document.createElement("td");
  cellElement.setAttribute("data-label", label);
  // Use textContent instead of innerHTML so service strings cannot inject markup.
  cellElement.textContent = cellText;
  if (className.length > 0) {
    cellElement.className = className;
  }
  return cellElement;
}

/**
 * Creates the status table cell containing the pill badge element.
 *
 * @param {{label: string, modifierClass: string}} statusDescriptor - Badge metadata.
 * @returns {HTMLTableCellElement} Table cell containing the status badge.
 */
function createStatusCell(statusDescriptor) {
  const cellElement = document.createElement("td");
  cellElement.setAttribute("data-label", "Status");
  cellElement.className = "cell-status";

  const badgeElement = document.createElement("span");
  badgeElement.className = `status-badge ${statusDescriptor.modifierClass}`;
  badgeElement.textContent = statusDescriptor.label;
  cellElement.appendChild(badgeElement);

  return cellElement;
}

/**
 * Builds a single table row element for a product, highlighting it when flagged.
 *
 * @param {Product} product - Product to render.
 * @returns {HTMLTableRowElement} Configured tr element.
 */
function createProductRow(product) {
  const rowElement = document.createElement("tr");
  const statusDescriptor = getProductStatus(product);
  if (statusDescriptor.isFlagged) {
    rowElement.className = "row-needs-reorder";
  }

  const categoryText = product.categoryName ?? MISSING_VALUE_PLACEHOLDER;
  const supplierText = product.supplierName ?? MISSING_VALUE_PLACEHOLDER;
  const priceText = product.unitPrice.toFixed(PRICE_DECIMAL_PLACES);
  const stockText = String(product.unitsInStock);

  rowElement.appendChild(createDataCell("Name", product.productName, "cell-name"));
  rowElement.appendChild(createDataCell("Category", categoryText));
  rowElement.appendChild(createDataCell("Supplier", supplierText));
  rowElement.appendChild(createDataCell("Price", priceText, "numeric-column"));
  rowElement.appendChild(createDataCell("In stock", stockText, "numeric-column"));
  rowElement.appendChild(createStatusCell(statusDescriptor));

  return rowElement;
}

/**
 * Renders the provided products into the table body or switches to the empty state.
 *
 * @param {Product[]} visibleProducts - Products that should currently appear.
 */
function renderTable(visibleProducts) {
  elements.tableBody.textContent = "";

  if (visibleProducts.length === 0) {
    showContentState("empty");
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const product of visibleProducts) {
    fragment.appendChild(createProductRow(product));
  }

  elements.tableBody.appendChild(fragment);
  showContentState("table");
}

/**
 * Updates the three summary cards to reflect only the currently visible products.
 *
 * @param {Product[]} visibleProducts - Products currently displayed in the table.
 */
function renderSummary(visibleProducts) {
  const summary = summarizeProducts(visibleProducts);
  elements.summaryProductCount.textContent = String(summary.productCount);
  elements.summaryReorderCount.textContent = String(summary.reorderCount);
  elements.summaryReorderCount.classList.toggle("summary-value-reorder", summary.reorderCount > 0);
  elements.summaryStockValue.textContent = summary.totalStockValue.toFixed(PRICE_DECIMAL_PLACES);
}

/**
 * Rebuilds the category select options from the loaded catalog while keeping
 * "All categories" as the default first option.
 *
 * @param {Product[]} products - Loaded Product instances.
 */
function populateCategoryFilter(products) {
  const previousSelection = elements.categoryFilter.value;
  const categories = getDistinctCategories(products);

  elements.categoryFilter.textContent = "";
  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "All categories";
  elements.categoryFilter.appendChild(defaultOption);

  for (const categoryName of categories) {
    const optionElement = document.createElement("option");
    optionElement.value = categoryName;
    optionElement.textContent = categoryName;
    elements.categoryFilter.appendChild(optionElement);
  }

  const hasPreviousSelection = categories.includes(previousSelection);
  elements.categoryFilter.value = hasPreviousSelection ? previousSelection : "";
}

/**
 * Applies category filter, name search, and sort in fixed order,
 * then updates both the summary cards and table for the visible rows.
 */
function applyFiltersAndRender() {
  const categoryFiltered = filterByCategory(loadedProducts, elements.categoryFilter.value);
  const nameFiltered = filterByName(categoryFiltered, elements.nameSearch.value);
  const visibleProducts = sortProducts(nameFiltered, elements.sortOrder.value);

  renderSummary(visibleProducts);
  renderTable(visibleProducts);
}

/**
 * Fetches the Northwind catalog and updates the UI state accordingly.
 * Handles all rejections locally so there are no unhandled promise rejections.
 */
async function loadCatalog() {
  setControlsDisabled(true);
  renderSummary([]);
  showContentState("loading");

  try {
    loadedProducts = await apiClient.fetchCatalog();
    populateCategoryFilter(loadedProducts);
    setControlsDisabled(false);
    applyFiltersAndRender();
  } catch (error) {
    renderSummary([]);
    const message = error instanceof Error && error.message.length > 0
      ? error.message
      : "An unexpected error occurred while loading products.";
    showContentState("error", message);
  }
}

elements.categoryFilter.addEventListener("change", applyFiltersAndRender);
elements.nameSearch.addEventListener("input", applyFiltersAndRender);
elements.sortOrder.addEventListener("change", applyFiltersAndRender);
elements.retryButton.addEventListener("click", loadCatalog);
loadCatalog();
