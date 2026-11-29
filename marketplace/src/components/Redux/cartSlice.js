import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';
import { checkoutOrders } from './orderSlice';
import { logout } from './userSlice';
import { disableProduct } from './productSlice';

const URL = 'http://localhost:8080';

export const fetchCart = createAsyncThunk('cart/fetchCart', async (token) => {
  const { data } = await axios.get(`${URL}/carts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
});

export const addToCart = createAsyncThunk('cart/addToCart', async (cartData) => {
  const { token, productId, quantity } = cartData;
  const { data } = await axios.post(
    `${URL}/cartItems`,
    { productId, quantity },
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return data;
});

export const removeOneFromCart = createAsyncThunk('cart/removeOneFromCart', async (cartData) => {
  const { token, productId } = cartData;
  await axios.delete(`${URL}/cartItems/product/one/${productId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return productId;
});

export const removeFromCart = createAsyncThunk('cart/removeFromCart', async (cartData) => {
  const { token, productId } = cartData;
  await axios.delete(`${URL}/cartItems/product/${productId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return productId;
});

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [],
    total: 0,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.total = action.payload?.total || 0;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        const msg = action.error.message || '';
        state.error =
          msg.includes('status code 400') || msg.includes('status code 500')
            ? 'No hay más stock disponible de esta figura.'
            : 'No pudimos agregar la figura al carrito. Revisá que el servidor esté activo.';
      })
      .addCase(removeOneFromCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeOneFromCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items
          .map((item) =>
            item.productId === action.payload
              ? { ...item, quantity: item.quantity - 1, subtotal: (item.quantity - 1) * item.unitPrice }
              : item
          )
          .filter((item) => item.quantity > 0);
        state.total = state.items.reduce((acc, item) => acc + item.subtotal, 0);
      })
      .addCase(removeOneFromCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(removeFromCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.filter((item) => item.productId !== action.payload);
        state.total = state.items.reduce((acc, item) => acc + item.subtotal, 0);
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Después de comprar, el carrito queda vacío
      .addCase(checkoutOrders.fulfilled, (state) => {
        state.items = [];
        state.total = 0;
      })
      // Al cerrar sesión, se borra el carrito del usuario anterior
      .addCase(logout, (state) => {
        state.items = [];
        state.total = 0;
      })
      // Si el vendedor pausa un producto que tenía en su carrito, se saca
      .addCase(disableProduct.fulfilled, (state, action) => {
        const item = state.items.find((i) => i.productId === action.payload);
        if (item) {
          state.total = state.total - item.subtotal;
          state.items = state.items.filter((i) => i.productId !== action.payload);
        }
      });
  },
});

export default cartSlice.reducer;