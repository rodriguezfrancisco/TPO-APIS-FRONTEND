import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';

const URL = 'http://localhost:8080';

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

export const loginUser = createAsyncThunk(
  'user/loginUser',
  async (credentials) => {
    const { data } = await axios.post(`${URL}/api/v1/auth/login`, credentials);
    return data;
  },
  { serializeError },
);

export const registerUser = createAsyncThunk(
  'user/registerUser',
  async (newUser) => {
    const { data } = await axios.post(`${URL}/api/v1/auth/register`, newUser);
    return data;
  },
  { serializeError },
);

export const fetchCurrentUser = createAsyncThunk(
  'user/fetchCurrentUser',
  async (token) => {
    const { data } = await axios.get(`${URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  },
  { serializeError },
);

export const fetchUsers = createAsyncThunk(
  'user/fetchUsers',
  async (token) => {
    const { data } = await axios.get(`${URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data.content;
  },
  { serializeError },
);

export const updateUser = createAsyncThunk(
  'user/updateUser',
  async (userData) => {
    const { token, id, changes } = userData;
    const { data } = await axios.patch(
      `${URL}/users/${id}`,
      changes,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return data;
  },
  { serializeError },
);

const userSlice = createSlice({
  name: 'user',
  initialState: {
    token: '',
    currentUser: null,
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.token = '';
      state.currentUser = null;
      state.items = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.accessToken;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.accessToken;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(updateUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.loading = false;
        const { user, accessToken } = action.payload;
        const index = state.items.findIndex((u) => u.id === user.id);
        if (index !== -1) state.items[index] = user;
        // Solo si se editó a sí mismo: actualizamos su perfil y su token
        if (state.currentUser && state.currentUser.id === user.id) {
          state.currentUser = user;
          state.token = accessToken;
        }
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export const { logout } = userSlice.actions;
export default userSlice.reducer;