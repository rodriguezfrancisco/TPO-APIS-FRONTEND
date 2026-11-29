import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';
import { logout } from './userSlice';

const URL = 'http://localhost:8080/orders';

const serializeError = (err) => {
  const backendMessage =
    typeof err.response?.data === 'string'
      ? err.response.data.trim()
      : err.response?.data?.message;

  return {
    message:
      backendMessage ||
      (err.message === 'Network Error'
        ? 'No pudimos conectarnos con el servidor. Revisá que esté activo.'
        : err.message),
  };
};

export const fetchOrders = createAsyncThunk(
  'order/fetchOrders',
  async (token) => {
    const { data } = await axios.get(URL, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return Array.isArray(data) ? data : [];
  },
  { serializeError },
);

export const checkoutOrders = createAsyncThunk(
  'order/checkoutOrders',
  async (orderData, { getState }) => {
    const { token, paymentMethod, deliveryMethod } = orderData;
    const purchasedItems = getState().cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));

    const { data } = await axios.post(
      `${URL}/checkout`,
      { paymentMethod, deliveryMethod },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return { order: data, purchasedItems };
  },
  { serializeError },
);

const orderSlice = createSlice({
  name: 'order',
  initialState: {
    items: [],
    loaded: false,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
        state.loaded = true;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(checkoutOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(checkoutOrders.fulfilled, (state, action) => {
        state.items = [...state.items, action.payload.order];
        state.loading = false;
      })
      .addCase(checkoutOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(logout, (state) => {
        state.items = [];
        state.loaded = false;
        state.error = null;
      });
  },
});

export default orderSlice.reducer;