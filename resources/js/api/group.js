import apiClient from './client';

export const listGroupsApi = () => apiClient.get('/groups');
