export { CartAwareSiteHeader } from './components/cart-aware-site-header';
/** The cart store is shared client state used by several features: it lives in `@/core/cart`. */
export {
  useCart,
  type UseCart,
  cartStore,
  CartLineSchema,
  type CartLine,
  type CartScope,
} from '@/core/cart';
