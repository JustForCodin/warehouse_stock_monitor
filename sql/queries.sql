-- Returns names and prices of active products costing more than 20, ordered from most to least expensive.
SELECT
  products.ProductName,
  products.UnitPrice
FROM Products AS products
WHERE products.Discontinued = 0
  AND products.UnitPrice > 20
ORDER BY products.UnitPrice DESC;

-- Returns product names and category names for every product belonging to the Seafood category.
SELECT
  products.ProductName,
  categories.CategoryName
FROM Products AS products
INNER JOIN Categories AS categories
  ON products.CategoryID = categories.CategoryID
WHERE categories.CategoryName = 'Seafood';

-- Returns product, category, and supplier details for active products whose stock is at or below reorder level.
SELECT
  products.ProductName,
  categories.CategoryName,
  suppliers.CompanyName,
  suppliers.Country
FROM Products AS products
INNER JOIN Categories AS categories
  ON products.CategoryID = categories.CategoryID
INNER JOIN Suppliers AS suppliers
  ON products.SupplierID = suppliers.SupplierID
WHERE products.Discontinued = 0
  AND products.UnitsInStock <= products.ReorderLevel;
