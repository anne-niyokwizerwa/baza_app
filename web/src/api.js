// src/api.js
import { API_BASE, authHeaders } from './config';

export const api = {
    // ---- AUTH ----
    async register({ username, email, password, plan, intent }) {
        const res = await fetch(`${API_BASE}/register/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, plan, intent }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || data.detail || 'Registration failed');
        return data;
    },

    async login({ username, password }) {
        const res = await fetch(`${API_BASE}/login/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || data.detail || 'Login failed');
        return data;
    },

    async profile() {
        const res = await fetch(`${API_BASE}/profile/`, {
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        });
        if (!res.ok) throw new Error('Not authenticated');
        return res.json();
    },

    // ---- VENDOR ----
    async getVendorProfile() {
        const res = await fetch(`${API_BASE}/vendor/profile/`, {
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        });
        if (!res.ok) throw new Error('Not a vendor');
        return res.json();
    },

    async updateVendorProfile(data) {
        const res = await fetch(`${API_BASE}/vendor/profile/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...authHeaders() },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Update failed');
        return res.json();
    },

    async createVendorProfile(data) {
        const res = await fetch(`${API_BASE}/vendor/profile/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders() },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Create failed');
        return res.json();
    },

    // ---- PRODUCTS ----
    async listProducts() {
        const res = await fetch(`${API_BASE}/vendor/products/`, {
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        });
        if (!res.ok) throw new Error('Could not load products');
        return res.json();
    },

    async addProduct(product) {
        const res = await fetch(`${API_BASE}/vendor/products/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeaders() },
            body: JSON.stringify(product),
        });
        if (!res.ok) throw new Error('Add product failed');
        return res.json();
    },

    async deleteProduct(id) {
        const res = await fetch(`${API_BASE}/vendor/products/${id}/`, {
            method: 'DELETE',
            headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        });
        if (!res.ok) throw new Error('Delete failed');
    },
};