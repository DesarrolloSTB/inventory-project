// Public API for products module
export {
  createProduct,
  deleteProduct,
  getProduct,
  listCategories,
  listProducts,
  productKeys,
  updateProduct,
  useCategories,
  useCreateProduct,
  useDeleteProduct,
  useProduct,
  useProducts,
  useUpdateProduct,
  type Category,
  type Product,
  type ProductListParams,
  type PublicProduct,
} from "./api";
export { ProductDetail } from "./ui/product-detail";
export { ProductForm } from "./ui/product-form";
export { ProductsView } from "./ui/products-view";
export { PublicCatalog } from "./ui/public-catalog";
export { PublicProductGrid } from "./ui/public-product-grid";
