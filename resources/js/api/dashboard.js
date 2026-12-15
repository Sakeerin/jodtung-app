import apiClient from './client';

const withGroupParam = (params, groupId) => (
    groupId != null ? { ...params, group_id: groupId } : params
);

export const getSummaryApi = (period, groupId = null) =>
    apiClient.get('/dashboard/summary', { params: withGroupParam({ period }, groupId) });

export const getChartApi = (period, groupId = null) =>
    apiClient.get('/dashboard/chart', { params: withGroupParam({ period }, groupId) });

export const getRecentApi = (limit = 10, groupId = null) =>
    apiClient.get('/dashboard/recent', { params: withGroupParam({ limit }, groupId) });
