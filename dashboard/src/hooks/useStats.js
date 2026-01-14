import { useEffect, useState, useCallback } from 'react';
import * as statsApi from '../api/stats';

const useStats = (initialPeriod = 'today') => {
  const [period, setPeriod] = useState(initialPeriod);
  const [overview, setOverview] = useState(null);
  const [topItems, setTopItems] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, topItemsData, chartDataResult, categoryResult, trendsResult] = await Promise.all([
        statsApi.getOverview(period),
        statsApi.getTopItems(period, 10),
        statsApi.getRevenueChart(period, period === 'today' ? 'hour' : 'day'),
        statsApi.getCategoryPerformance(period),
        statsApi.getDailyTrends(),
      ]);

      setOverview(overviewData);
      setTopItems(Array.isArray(topItemsData) ? topItemsData : []);
      setChartData(Array.isArray(chartDataResult) ? chartDataResult : []);
      setCategoryData(Array.isArray(categoryResult) ? categoryResult : []);
      setTrends(trendsResult);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
      setError(err.response?.data?.error || 'Failed to fetch statistics');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchStats();
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchStats, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  return {
    period,
    setPeriod,
    overview,
    topItems,
    chartData,
    categoryData,
    trends,
    loading,
    error,
    refresh: fetchStats,
  };
};

export default useStats;
