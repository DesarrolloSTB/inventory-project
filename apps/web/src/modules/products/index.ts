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
} from "./api";
export { ProductDetail } from "./ui/product-detail";
export { ProductForm } from "./ui/product-form";
export { ProductsView } from "./ui/products-view";
