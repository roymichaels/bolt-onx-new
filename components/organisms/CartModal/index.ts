import { CartItem } from './CartModal';

export { default } from './CartModal';
export type { CartItem } from './CartModal';

export interface CartModalProps {
  visible: boolean;
  items: CartItem[];
  onClose: () => void;
  onRemoveItem?: (id: string) => void; // <— add this
}
