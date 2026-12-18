const DEFAULT_NUMERIC_VALUE = 0;

/**
 * Converts a service numeric value into a finite number, falling back to zero
 * so missing or null fields never produce NaN during calculations.
 *
 * @param {number|string|null|undefined} rawValue - Raw numeric value from OData.
 * @returns {number} Finite number or zero when the input is missing.
 */
function toNumberOrZero(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return DEFAULT_NUMERIC_VALUE;
  }

  const parsedValue = Number(rawValue);
  return Number.isFinite(parsedValue) ? parsedValue : DEFAULT_NUMERIC_VALUE;
}

/**
 * Represents a single Northwind product enriched with its category and supplier names.
 * Owns the reorder rule and stock value formula so no other module duplicates them.
 */
class Product {
  /**
   * Creates a Product instance with normalized camelCase properties.
   *
   * @param {object} attributes - Normalized product attributes.
   */
  constructor(attributes) {
    this.productId = attributes.productId;
    this.productName = attributes.productName;
    this.supplierId = attributes.supplierId;
    this.categoryId = attributes.categoryId;
    this.categoryName = attributes.categoryName;
    this.supplierName = attributes.supplierName;
    this.supplierCountry = attributes.supplierCountry;
    this.unitPrice = attributes.unitPrice;
    this.unitsInStock = attributes.unitsInStock;
    this.unitsOnOrder = attributes.unitsOnOrder;
    this.reorderLevel = attributes.reorderLevel;
    this.discontinued = attributes.discontinued;
  }

  /**
   * Maps a raw Northwind OData product record and lookup values into a Product.
   * This is the single place that knows OData field names and handles coercion.
   *
   * @param {object} productRecord - Raw product object from the OData service.
   * @param {string|null|undefined} categoryName - Resolved category name, if present.
   * @param {object|null|undefined} supplierRecord - Raw supplier object, if present.
   * @returns {Product} Normalized Product instance.
   */
  static fromODataRecord(productRecord, categoryName, supplierRecord) {
    const resolvedCategoryName = typeof categoryName === "string" && categoryName.length > 0
      ? categoryName
      : null;
    const resolvedSupplierName = supplierRecord && typeof supplierRecord.CompanyName === "string"
      ? supplierRecord.CompanyName
      : null;
    const resolvedSupplierCountry = supplierRecord && typeof supplierRecord.Country === "string"
      ? supplierRecord.Country
      : null;

    return new Product({
      productId: toNumberOrZero(productRecord.ProductID),
      productName: typeof productRecord.ProductName === "string" ? productRecord.ProductName : "",
      supplierId: productRecord.SupplierID ?? null,
      categoryId: productRecord.CategoryID ?? null,
      categoryName: resolvedCategoryName,
      supplierName: resolvedSupplierName,
      supplierCountry: resolvedSupplierCountry,
      unitPrice: toNumberOrZero(productRecord.UnitPrice),
      unitsInStock: toNumberOrZero(productRecord.UnitsInStock),
      unitsOnOrder: toNumberOrZero(productRecord.UnitsOnOrder),
      reorderLevel: toNumberOrZero(productRecord.ReorderLevel),
      discontinued: Boolean(productRecord.Discontinued),
    });
  }

  /**
   * Checks whether the product must be reordered.
   * Uses non-strict <= so stock exactly matching the reorder threshold is flagged,
   * while discontinued products are excluded even when stock is low.
   *
   * @returns {boolean} True when the product is active and at or below reorder level.
   */
  needsReorder() {
    return this.discontinued === false && this.unitsInStock <= this.reorderLevel;
  }

  /**
   * Calculates the unrounded monetary value of units currently in stock.
   * Rounding is deferred until display time to avoid cumulative sum errors.
   *
   * @returns {number} Unit price multiplied by units in stock.
   */
  get stockValue() {
    return this.unitPrice * this.unitsInStock;
  }
}
