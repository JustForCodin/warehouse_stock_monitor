const NORTHWIND_SERVICE_BASE_URL = "https://services.odata.org/V4/Northwind/Northwind.svc/";
const REQUEST_TIMEOUT_MILLISECONDS = 15000;
const MILLISECONDS_PER_SECOND = 1000;
const PRODUCTS_PATH = "Products";
const CATEGORIES_PATH = "Categories?$select=CategoryID,CategoryName";
const SUPPLIERS_PATH = "Suppliers?$select=SupplierID,CompanyName,Country";
const REQUEST_HEADERS = {
  Accept: "application/json",
};

/**
 * Error thrown by NorthwindApiClient with a typed kind so the UI can display
 * distinct messages for timeouts, HTTP errors, network failures, and bad data.
 */
class NorthwindApiError extends Error {
  /**
   * Creates a typed API error.
   *
   * @param {string} errorKind - Category: "timeout", "http", "network", or "invalid-response".
   * @param {string} message - User-facing explanation of the failure.
   * @param {number|null} statusCode - HTTP status code when errorKind is "http".
   */
  constructor(errorKind, message, statusCode = null) {
    super(message);
    this.name = "NorthwindApiError";
    this.errorKind = errorKind;
    this.statusCode = statusCode;
  }
}

/**
 * Fetches Northwind products, categories, and suppliers from the public OData service.
 * Loads the three collections in parallel and joins them in memory to avoid $expand,
 * which pulls full Category rows including large base64 images.
 */
class NorthwindApiClient {
  /**
   * Creates a client bound to the given OData service base URL and timeout.
   *
   * @param {string} baseUrl - Base URL ending with a trailing slash.
   * @param {number} timeoutMilliseconds - Per-request timeout limit in milliseconds.
   */
  constructor(
    baseUrl = NORTHWIND_SERVICE_BASE_URL,
    timeoutMilliseconds = REQUEST_TIMEOUT_MILLISECONDS
  ) {
    this.baseUrl = baseUrl;
    this.timeoutMilliseconds = timeoutMilliseconds;
  }

  /**
   * Loads products, categories, and suppliers concurrently and returns enriched Products.
   * If any of the three requests fails, the entire promise rejects so the UI never
   * renders a partial catalog.
   *
   * @returns {Promise<Product[]>} Array of Product instances in service order.
   */
  async fetchCatalog() {
    const [productRecords, categoryRecords, supplierRecords] = await Promise.all([
      this.fetchAllPages(PRODUCTS_PATH),
      this.fetchAllPages(CATEGORIES_PATH),
      this.fetchAllPages(SUPPLIERS_PATH),
    ]);

    const categoryNamesById = this.buildCategoryNameMap(categoryRecords);
    const suppliersById = this.buildSupplierMap(supplierRecords);

    return productRecords.map((productRecord) => {
      const categoryName = categoryNamesById.get(productRecord.CategoryID) ?? null;
      const supplierRecord = suppliersById.get(productRecord.SupplierID) ?? null;
      return Product.fromODataRecord(productRecord, categoryName, supplierRecord);
    });
  }

  /**
   * Fetches every page of an OData collection by following relative @odata.nextLink URLs.
   * Keeps requesting JSON on each follow-up page because next links omit $format.
   *
   * @param {string} initialPath - Relative path to the first page of the collection.
   * @returns {Promise<object[]>} Combined records from all returned pages.
   */
  async fetchAllPages(initialPath) {
    const collectedRecords = [];
    let nextPageUrl = new URL(initialPath, this.baseUrl).toString();

    while (nextPageUrl !== null) {
      const payload = await this.fetchJsonPage(nextPageUrl);
      if (!Array.isArray(payload.value)) {
        throw new NorthwindApiError(
          "invalid-response",
          "The service returned an unexpected response format."
        );
      }

      collectedRecords.push(...payload.value);

      const rawNextLink = payload["@odata.nextLink"];
      // Resolve relative @odata.nextLink values against the trailing-slash base URL.
      nextPageUrl = typeof rawNextLink === "string" && rawNextLink.length > 0
        ? new URL(rawNextLink, this.baseUrl).toString()
        : null;
    }

    return collectedRecords;
  }

  /**
   * Executes one HTTP GET request with an AbortController timeout and JSON Accept header.
   * Translates fetch rejections, timeouts, and non-OK statuses into NorthwindApiError.
   *
   * @param {string} requestUrl - Absolute URL to request.
   * @returns {Promise<object>} Parsed JSON body.
   */
  async fetchJsonPage(requestUrl) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort();
    }, this.timeoutMilliseconds);

    try {
      const response = await fetch(requestUrl, {
        headers: REQUEST_HEADERS,
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new NorthwindApiError(
          "http",
          `The service responded with HTTP error ${response.status}.`,
          response.status
        );
      }

      try {
        return await response.json();
      } catch (parseError) {
        throw new NorthwindApiError(
          "invalid-response",
          "The service response could not be parsed as JSON."
        );
      }
    } catch (error) {
      if (error instanceof NorthwindApiError) {
        throw error;
      }

      if (error && error.name === "AbortError") {
        const timeoutSeconds = Math.round(this.timeoutMilliseconds / MILLISECONDS_PER_SECOND);
        throw new NorthwindApiError(
          "timeout",
          `The request timed out after ${timeoutSeconds} seconds. Please try again.`
        );
      }

      throw new NorthwindApiError(
        "network",
        "Network error while contacting the Northwind service. Check your connection."
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Builds a fast lookup map from CategoryID to CategoryName.
   *
   * @param {object[]} categoryRecords - Raw category records from OData.
   * @returns {Map<number, string>} Map keyed by CategoryID.
   */
  buildCategoryNameMap(categoryRecords) {
    const categoryNamesById = new Map();
    for (const categoryRecord of categoryRecords) {
      categoryNamesById.set(categoryRecord.CategoryID, categoryRecord.CategoryName);
    }
    return categoryNamesById;
  }

  /**
   * Builds a fast lookup map from SupplierID to raw supplier record.
   *
   * @param {object[]} supplierRecords - Raw supplier records from OData.
   * @returns {Map<number, object>} Map keyed by SupplierID.
   */
  buildSupplierMap(supplierRecords) {
    const suppliersById = new Map();
    for (const supplierRecord of supplierRecords) {
      suppliersById.set(supplierRecord.SupplierID, supplierRecord);
    }
    return suppliersById;
  }
}
