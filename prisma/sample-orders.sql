-- Sample data for presenting Inventra. Safe to run twice. It only adds rows; stock is not changed.
-- To remove it later, run:
--   DELETE FROM "SalesOrder" WHERE "notes" LIKE 'Sample demo order%';
--   DELETE FROM "Customer" WHERE "email" LIKE '%.sample.example';


INSERT INTO "Customer" ("name", "email", "phone", "createdAt", "updatedAt")
SELECT 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', '012 000 101', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Customer" WHERE "email" = 'hello@sunrise-stationery.sample.example');

INSERT INTO "Customer" ("name", "email", "phone", "createdAt", "updatedAt")
SELECT 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', '012 000 102', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Customer" WHERE "email" = 'hello@mekong-office-supply.sample.example');

INSERT INTO "Customer" ("name", "email", "phone", "createdAt", "updatedAt")
SELECT 'Lotus Bookshop', 'hello@lotus-bookshop.sample.example', '012 000 103', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Customer" WHERE "email" = 'hello@lotus-bookshop.sample.example');

INSERT INTO "Customer" ("name", "email", "phone", "createdAt", "updatedAt")
SELECT 'Riverside School', 'hello@riverside-school.sample.example', '012 000 104', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Customer" WHERE "email" = 'hello@riverside-school.sample.example');

INSERT INTO "Customer" ("name", "email", "phone", "createdAt", "updatedAt")
SELECT 'Blue Pencil Studio', 'hello@blue-pencil-studio.sample.example', '012 000 105', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Customer" WHERE "email" = 'hello@blue-pencil-studio.sample.example');

INSERT INTO "Customer" ("name", "email", "phone", "createdAt", "updatedAt")
SELECT 'Central Print House', 'hello@central-print-house.sample.example', '012 000 106', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Customer" WHERE "email" = 'hello@central-print-house.sample.example');

WITH sample(note, customer, email, status, created, fulfilled) AS (VALUES
  ('Sample demo order #01', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-10-11 03:25:00', '2026-10-11 03:25:00'),
  ('Sample demo order #02', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-10-14 01:58:00', '2026-10-14 01:58:00'),
  ('Sample demo order #03', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-10-18 09:27:00', '2026-10-18 09:27:00'),
  ('Sample demo order #04', 'Blue Pencil Studio', 'hello@blue-pencil-studio.sample.example', 'FULFILLED', '2026-10-22 01:36:00', '2026-10-22 01:36:00'),
  ('Sample demo order #05', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-10-26 09:07:00', '2026-10-26 09:07:00'),
  ('Sample demo order #06', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-10-30 02:36:00', '2026-10-30 02:36:00'),
  ('Sample demo order #07', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-11-02 09:27:00', '2026-11-02 09:27:00'),
  ('Sample demo order #08', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-11-06 03:44:00', '2026-11-06 03:44:00'),
  ('Sample demo order #09', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-11-10 06:46:00', '2026-11-10 06:46:00'),
  ('Sample demo order #10', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-11-12 06:09:00', '2026-11-12 06:09:00'),
  ('Sample demo order #11', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-11-14 06:38:00', '2026-11-14 06:38:00'),
  ('Sample demo order #12', 'Blue Pencil Studio', 'hello@blue-pencil-studio.sample.example', 'FULFILLED', '2026-11-16 08:44:00', '2026-11-16 08:44:00'),
  ('Sample demo order #13', 'Lotus Bookshop', 'hello@lotus-bookshop.sample.example', 'FULFILLED', '2026-11-18 08:18:00', '2026-11-18 08:18:00'),
  ('Sample demo order #14', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-11-20 02:31:00', '2026-11-20 02:31:00'),
  ('Sample demo order #15', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-11-22 04:25:00', '2026-11-22 04:25:00'),
  ('Sample demo order #16', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-11-23 05:56:00', '2026-11-23 05:56:00'),
  ('Sample demo order #17', 'Lotus Bookshop', 'hello@lotus-bookshop.sample.example', 'FULFILLED', '2026-11-25 06:43:00', '2026-11-25 06:43:00'),
  ('Sample demo order #18', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-11-27 04:00:00', '2026-11-27 04:00:00'),
  ('Sample demo order #19', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-11-29 07:34:00', '2026-11-29 07:34:00'),
  ('Sample demo order #20', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-11-30 09:25:00', '2026-11-30 09:25:00'),
  ('Sample demo order #21', 'Lotus Bookshop', 'hello@lotus-bookshop.sample.example', 'FULFILLED', '2026-12-02 01:12:00', '2026-12-02 01:12:00'),
  ('Sample demo order #22', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-12-03 06:38:00', '2026-12-03 06:38:00'),
  ('Sample demo order #23', 'Mekong Office Supply', 'hello@mekong-office-supply.sample.example', 'FULFILLED', '2026-12-05 09:06:00', '2026-12-05 09:06:00'),
  ('Sample demo order #24', 'Lotus Bookshop', 'hello@lotus-bookshop.sample.example', 'FULFILLED', '2026-12-06 03:40:00', '2026-12-06 03:40:00'),
  ('Sample demo order #25', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'FULFILLED', '2026-12-07 08:29:00', '2026-12-07 08:29:00'),
  ('Sample demo order #26', 'Sunrise Stationery', 'hello@sunrise-stationery.sample.example', 'PROCESSING', '2026-12-07 06:47:00', NULL),
  ('Sample demo order #27', 'Blue Pencil Studio', 'hello@blue-pencil-studio.sample.example', 'OPEN', '2026-12-08 01:33:00', NULL),
  ('Sample demo order #28', 'Lotus Bookshop', 'hello@lotus-bookshop.sample.example', 'OPEN', '2026-12-08 01:16:00', NULL)
)
INSERT INTO "SalesOrder" ("customer", "email", "notes", "status", "totalAmount", "createdAt", "fulfilledAt")
SELECT customer, email, note, status, 0, CAST(created AS TIMESTAMP), CAST(fulfilled AS TIMESTAMP)
FROM sample
WHERE EXISTS (SELECT 1 FROM "Product" WHERE "category" = 'Finished Good')
  AND NOT EXISTS (SELECT 1 FROM "SalesOrder" WHERE "notes" LIKE 'Sample demo order%')
ORDER BY created;

WITH sample(note, pick, quantity) AS (VALUES
  ('Sample demo order #01', 0, 2),
  ('Sample demo order #02', 1, 7),
  ('Sample demo order #02', 0, 7),
  ('Sample demo order #02', 3, 2),
  ('Sample demo order #03', 4, 2),
  ('Sample demo order #04', 3, 1),
  ('Sample demo order #04', 0, 3),
  ('Sample demo order #04', 4, 5),
  ('Sample demo order #05', 2, 4),
  ('Sample demo order #05', 1, 6),
  ('Sample demo order #05', 0, 2),
  ('Sample demo order #06', 4, 4),
  ('Sample demo order #07', 3, 6),
  ('Sample demo order #07', 4, 5),
  ('Sample demo order #08', 0, 5),
  ('Sample demo order #09', 2, 2),
  ('Sample demo order #09', 0, 7),
  ('Sample demo order #10', 3, 2),
  ('Sample demo order #10', 0, 6),
  ('Sample demo order #11', 4, 2),
  ('Sample demo order #11', 3, 2),
  ('Sample demo order #12', 0, 5),
  ('Sample demo order #13', 2, 8),
  ('Sample demo order #13', 0, 6),
  ('Sample demo order #14', 1, 5),
  ('Sample demo order #15', 3, 3),
  ('Sample demo order #15', 0, 8),
  ('Sample demo order #16', 3, 5),
  ('Sample demo order #17', 1, 2),
  ('Sample demo order #17', 4, 3),
  ('Sample demo order #18', 4, 5),
  ('Sample demo order #18', 1, 5),
  ('Sample demo order #19', 4, 3),
  ('Sample demo order #19', 2, 1),
  ('Sample demo order #20', 3, 2),
  ('Sample demo order #20', 4, 8),
  ('Sample demo order #21', 1, 8),
  ('Sample demo order #22', 0, 1),
  ('Sample demo order #23', 4, 2),
  ('Sample demo order #23', 0, 4),
  ('Sample demo order #24', 2, 8),
  ('Sample demo order #24', 4, 2),
  ('Sample demo order #25', 3, 2),
  ('Sample demo order #25', 2, 3),
  ('Sample demo order #26', 3, 1),
  ('Sample demo order #26', 1, 4),
  ('Sample demo order #27', 1, 5),
  ('Sample demo order #27', 0, 2),
  ('Sample demo order #28', 2, 4),
  ('Sample demo order #28', 1, 6),
  ('Sample demo order #28', 3, 4)
),
goods AS (
  SELECT "id", "name", "sku", "unitPrice", ROW_NUMBER() OVER (ORDER BY "id") - 1 AS position,
         COUNT(*) OVER () AS total
  FROM "Product" WHERE "category" = 'Finished Good'
),
lines AS (
  -- With fewer than five finished goods, several picks land on one product, so add them up.
  SELECT sample.note, goods."id" AS product_id, goods."name" AS product_name, goods."sku",
         goods."unitPrice" AS price, SUM(sample.quantity) AS quantity
  FROM sample JOIN goods ON goods.position = sample.pick % goods.total
  GROUP BY sample.note, goods."id", goods."name", goods."sku", goods."unitPrice"
)
INSERT INTO "SalesOrderItem" ("orderId", "productId", "productName", "sku", "quantity", "unitPrice")
SELECT o."id", lines.product_id, lines.product_name, lines."sku", lines.quantity, lines.price
FROM lines JOIN "SalesOrder" o ON o."notes" = lines.note
WHERE NOT EXISTS (SELECT 1 FROM "SalesOrderItem" i WHERE i."orderId" = o."id");

UPDATE "SalesOrder"
SET "totalAmount" = (
  SELECT ROUND(CAST(SUM(i."quantity" * i."unitPrice") AS NUMERIC), 2)
  FROM "SalesOrderItem" i WHERE i."orderId" = "SalesOrder"."id"
)
WHERE "notes" LIKE 'Sample demo order%';

