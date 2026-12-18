const INITIAL_COUNT = 0;
const INITIAL_STOCK_VALUE = 0;
const DEFAULT_SORT_KEY = "default";

/**
 * Returns distinct non-empty category names sorted alphabetically.
 *
 * @param {Product[]} products - Loaded Product instances.
 * @returns {string[]} Sorted unique category names.
 */
function getDistinctCategories(products) {
  const categorySet = new Set();
  for (const product of products) {
    if (typeof product.categoryName === "string" && product.categoryName.length > 0) {
      categorySet.add(product.categoryName);
    }
  }
  return Array.from(categorySet).sort((firstCategory, secondCategory) =>
    firstCategory.localeCompare(secondCategory)
  );
}

/**
 * Filters products by exact category name, returning a new array when unfiltered.
 *
 * @param {Product[]} products - Source Product instances.
 * @param {string} selectedCategory - Category name, or empty string for all categories.
 * @returns {Product[]} Matching products.
 */
function filterByCategory(products, selectedCategory) {
  if (selectedCategory.length === 0) {
    return products.slice();
  }
  return products.filter((product) => product.categoryName === selectedCategory);
}

/**
 * Filters products by a trimmed, case-insensitive substring match on productName.
 *
 * @param {Product[]} products - Source Product instances.
 * @param {string} searchText - Raw text from the search input.
 * @returns {Product[]} Matching products.
 */
function filterByName(products, searchText) {
  const normalizedQuery = searchText.trim().toLowerCase();
  if (normalizedQuery.length === 0) {
    return products.slice();
  }
  return products.filter((product) =>
    product.productName.toLowerCase().includes(normalizedQuery)
  );
}

/**
 * Returns a new array of products ordered according to the selected sort option.
 * Leaves the input array untouched so the default service order is preserved.
 *
 * @param {Product[]} products - Source Product instances.
 * @param {string} sortKey - Sort selector value.
 * @returns {Product[]} Newly ordered product list.
 */
function sortProducts(products, sortKey) {
  const sortedProducts = products.slice();

  if (sortKey === "price-ascending") {
    return sortedProducts.sort((firstProduct, secondProduct) =>
      firstProduct.unitPrice - secondProduct.unitPrice
    );
  }

  if (sortKey === "price-descending") {
    return sortedProducts.sort((firstProduct, secondProduct) =>
      secondProduct.unitPrice - firstProduct.unitPrice
    );
  }

  if (sortKey === "stock-ascending") {
    return sortedProducts.sort((firstProduct, secondProduct) =>
      firstProduct.unitsInStock - secondProduct.unitsInStock
    );
  }

  if (sortKey === "stock-descending") {
    return sortedProducts.sort((firstProduct, secondProduct) =>
      secondProduct.unitsInStock - firstProduct.unitsInStock
    );
  }

  if (sortKey === DEFAULT_SORT_KEY) {
    return sortedProducts;
  }

  return sortedProducts;
}

/**
 * Computes summary metrics over the currently visible list of products.
 * Calls Product.needsReorder() and Product.stockValue so domain rules stay in Product.
 *
 * @param {Product[]} products - Visible Product instances.
 * @returns {{productCount: number, reorderCount: number, totalStockValue: number}} Summary totals.
 */
function summarizeProducts(products) {
  let reorderCount = INITIAL_COUNT;
  let totalStockValue = INITIAL_STOCK_VALUE;

  for (const product of products) {
    if (product.needsReorder()) {
      reorderCount += 1;
    }
    totalStockValue += product.stockValue;
  }

  return {
    productCount: products.length,
    reorderCount,
    totalStockValue,
  };
}
