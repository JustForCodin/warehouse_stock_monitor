const INITIAL_COUNT = 0;
const INITIAL_STOCK_VALUE = 0;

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
