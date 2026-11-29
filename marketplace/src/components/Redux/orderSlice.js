import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';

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
  async (orderData) => {
    const { token, paymentMethod, deliveryMethod } = orderData;
    const { data } = await axios.post(
      `${URL}/checkout`,
      { paymentMethod, deliveryMethod },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return data;
  },
  { serializeError },
);

const orderSlice = createSlice({
  name: 'order',
  initialState: {
    items: [],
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
        state.items = [...state.items, action.payload];
        state.loading = false;
      })
      .addCase(checkoutOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export default orderSlice.reducer;