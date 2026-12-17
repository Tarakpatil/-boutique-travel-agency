import { api } from '@/shared/api/http';
import type { CartResponse } from '@/shared/api/types';

export function getCart(): Promise<CartResponse> {
  return api.get<CartResponse>('/cart').then((response) => response.data);
}

export function updateCartItem(itemId: number, seats: number): Promise<CartResponse> {
  return api.patch<CartResponse>(`/cart/items/${itemId}`, { seats }).then((response) => response.data);
}

export function removeCartItem(itemId: number): Promise<CartResponse> {
  return api.delete<CartResponse>(`/cart/items/${itemId}`).then((response) => response.data);
}
