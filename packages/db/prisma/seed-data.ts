import type { MovementType } from "../src/index";

export const CATEGORIES = ["Electronics", "Office supplies", "Cleaning", "Furniture"];

/** Fixed, because SUPPLIER_WEBHOOK_SUPPLIER_ID in .env.example uses it (IP-40). */
const TECNOANDES_ID = "0b7f3c1e-5a64-4d2b-9c88-1f2e3d4c5b6a";

export const SUPPLIERS = [
  { id: TECNOANDES_ID, name: "TecnoAndes S.A.", email: "ventas@tecnoandes.example", phone: "022345678" },
  { name: "Papelería Central", email: "pedidos@papeleria.example", phone: "022456789" },
  { name: "Distribuidora Quito", email: "contacto@disquito.example", phone: "022567890" },
];

/** [sku, name, price, minStock, category, supplier, opening stock] */
export const PRODUCTS: [string, string, string, number, string, string, number][] = [
  ["SKU-001", "USB-C cable", "8.50", 5, "Electronics", "TecnoAndes S.A.", 30],
  ["SKU-002", "Wireless mouse", "19.90", 5, "Electronics", "TecnoAndes S.A.", 12],
  ["SKU-003", "Mechanical keyboard", "54.00", 4, "Electronics", "TecnoAndes S.A.", 15],
  ["SKU-004", "24-inch monitor", "149.99", 3, "Electronics", "TecnoAndes S.A.", 8],
  ["SKU-005", "HDMI adapter", "12.75", 6, "Electronics", "TecnoAndes S.A.", 20],
  ["SKU-006", "Webcam HD", "35.00", 4, "Electronics", "TecnoAndes S.A.", 10],
  ["SKU-007", "A4 paper (500)", "5.25", 10, "Office supplies", "Papelería Central", 40],
  ["SKU-008", "Blue pen (box of 12)", "3.60", 8, "Office supplies", "Papelería Central", 25],
  ["SKU-009", "Stapler", "6.80", 5, "Office supplies", "Papelería Central", 14],
  ["SKU-010", "Notebook", "2.40", 15, "Office supplies", "Papelería Central", 60],
  ["SKU-011", "Whiteboard marker", "1.35", 12, "Office supplies", "Papelería Central", 36],
  ["SKU-012", "Folder (pack of 10)", "4.90", 6, "Office supplies", "Papelería Central", 6],
  ["SKU-013", "Liquid soap (1 L)", "3.20", 8, "Cleaning", "Distribuidora Quito", 22],
  ["SKU-014", "Disinfectant (4 L)", "9.75", 5, "Cleaning", "Distribuidora Quito", 9],
  ["SKU-015", "Paper towels", "2.85", 10, "Cleaning", "Distribuidora Quito", 30],
  ["SKU-016", "Trash bags (pack)", "4.10", 7, "Cleaning", "Distribuidora Quito", 18],
  ["SKU-017", "Office chair", "89.00", 2, "Furniture", "Distribuidora Quito", 7],
  ["SKU-018", "Standing desk", "245.50", 2, "Furniture", "Distribuidora Quito", 4],
  ["SKU-019", "Bookshelf", "78.30", 2, "Furniture", "Distribuidora Quito", 5],
  ["SKU-020", "Desk lamp", "16.45", 4, "Furniture", "Distribuidora Quito", 11],
];

/** [sku, type, quantity, days ago, reason]. All inside the 7 days of the dashboard chart. */
export const RECENT_MOVEMENTS: [string, MovementType, number, number, string][] = [
  ["SKU-001", "OUT", 5, 6, "Sale"],
  ["SKU-002", "OUT", 8, 5, "Sale"],
  ["SKU-014", "OUT", 9, 5, "Sale"],
  ["SKU-007", "OUT", 15, 4, "Internal use"],
  ["SKU-007", "IN", 20, 3, "Supplier delivery"],
  ["SKU-018", "OUT", 2, 3, "Sale"],
  ["SKU-010", "OUT", 12, 2, "Sale"],
  ["SKU-013", "IN", 10, 1, "Supplier delivery"],
  ["SKU-004", "OUT", 3, 1, "Sale"],
  ["SKU-020", "OUT", 1, 0, "Damaged item"],
];
