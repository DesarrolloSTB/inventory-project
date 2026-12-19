// Public API for products module
export {
  createProduct,
  deleteProduct,
  listCategories,
  listProducts,
  productKeys,
  updateProduct,
  useCategories,
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useUpdateProduct,
  type Category,
  type Product,
  type ProductListParams,
} from "./api";
export { ProductForm } from "./ui/product-form";
export { ProductsView } from "./ui/products-view";
