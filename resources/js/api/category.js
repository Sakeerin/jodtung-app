import apiClient from './client';

export const listCategoriesApi = () => apiClient.get('/categories');
export const createCategoryApi = (payload) => apiClient.post('/categories', payload);
export const updateCategoryApi = (id, payload) => apiClient.put(`/categories/${id}`, payload);
export const deleteCategoryApi = (id) => apiClient.delete(`/categories/${id}`);
