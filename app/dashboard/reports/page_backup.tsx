"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

interface Sale {
  id: string;
  total: number;
  date: string;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    total: number;
    product: {
      id: string;
      name: string;
      sku: string;
      costPrice: number;
      categoryId?: string;
    };
  }>;
}

interface DashboardStats {
  totalProducts: number;
  totalCategories: number;
  totalSuppliers: number;
  totalSales: number;
  totalRevenue: number;
  totalProfit: number;
  lowStockProducts: number;
  recentSales: Sale[];
  topProducts: any[];
  salesByCategory: any[];
  dailySales: Array<{
    date: string;
    revenue: number;
    profit: number;
    sales: number;
  }>;
  monthlySales: Array<{
    month: string;
    revenue: number;
    profit: number;
    sales: number;
  }>;
}

export default function ReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateRange, setDateRange] = useState("30"); // days

  useEffect(() => {
    fetchStats();
  }, [dateRange]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      // Since we don't have a dedicated stats endpoint, we'll fetch from individual endpoints
      const [productsRes, categoriesRes, suppliersRes, salesRes] =
        await Promise.all([
          fetch("/api/products"),
          fetch("/api/categories"),
          fetch("/api/suppliers"),
          fetch("/api/sales"),
        ]);

      const products = await productsRes.json();
      const categories = await categoriesRes.json();
      const suppliers = await suppliersRes.json();
      const salesData = await salesRes.json();

      // Extract arrays from API responses
      const productsArray = products.products || [];
      const suppliersArray = suppliers.suppliers || [];
      const salesArray = salesData.sales || [];

      // Calculate stats
      const totalRevenue =
        Number(
          salesArray.reduce((sum: number, sale: Sale) => {
            return sum + Number(sale.total || 0);
          }, 0)
        ) || 0;

      const totalProfit =
        Number(
          salesArray.reduce((sum: number, sale: Sale) => {
            const saleTotal = Number(sale.total) || 0;
            const saleCost = (sale.items || []).reduce(
              (itemSum: number, item: any) => {
                const cost = Number(item.product?.costPrice) || 0;
                const qty = Number(item.quantity) || 0;
                return itemSum + cost * qty;
              },
              0
            );
            return sum + (saleTotal - saleCost);
          }, 0)
        ) || 0;

      const lowStockProducts = productsArray.filter(
        (p: any) =>
          (Number(p.stockLevel || p.stock) || 0) <= (Number(p.minStock) || 0)
      ).length;

      // Get recent sales (last 10)
      const recentSales = salesArray.slice(0, 10);

      // Calculate top products by quantity sold
      const productSales: {
        [key: string]: {
          product: any;
          totalQuantity: number;
          totalRevenue: number;
        };
      } = {};
      salesArray.forEach((sale: Sale) => {
        (sale.items || []).forEach((item: any) => {
          const productId = item.product?.id;
          if (productId) {
            if (!productSales[productId]) {
              productSales[productId] = {
                product: item.product,
                totalQuantity: 0,
                totalRevenue: 0,
              };
            }
            productSales[productId].totalQuantity += Number(item.quantity) || 0;
            productSales[productId].totalRevenue += Number(item.total) || 0;
          }
        });
      });

      const topProducts = Object.values(productSales)
        .sort((a, b) => b.totalQuantity - a.totalQuantity)
        .slice(0, 5);

      // Calculate daily sales data for charts (last 30 days)
      const dailySalesMap: {
        [key: string]: { revenue: number; profit: number; sales: number };
      } = {};
      const last30Days = Array.from({ length: 30 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (29 - i));
        return date.toISOString().split("T")[0];
      });

      // Initialize all days with 0 values
      last30Days.forEach((date) => {
        dailySalesMap[date] = { revenue: 0, profit: 0, sales: 0 };
      });

      // Populate with actual sales data
      salesArray.forEach((sale: Sale) => {
        const saleDate = new Date(sale.date).toISOString().split("T")[0];
        if (dailySalesMap[saleDate]) {
          const saleTotal = Number(sale.total) || 0;
          const saleCost = (sale.items || []).reduce((sum, item) => {
            return (
              sum +
              (Number(item.product?.costPrice) || 0) *
                (Number(item.quantity) || 0)
            );
          }, 0);

          dailySalesMap[saleDate].revenue += saleTotal;
          dailySalesMap[saleDate].profit += saleTotal - saleCost;
          dailySalesMap[saleDate].sales += 1;
        }
      });

      const dailySales = last30Days.map((date) => ({
        date: new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        revenue: dailySalesMap[date].revenue,
        profit: dailySalesMap[date].profit,
        sales: dailySalesMap[date].sales,
      }));

      // Calculate monthly sales data (last 12 months)
      const monthlySalesMap: {
        [key: string]: { revenue: number; profit: number; sales: number };
      } = {};
      const last12Months = Array.from({ length: 12 }, (_, i) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (11 - i));
        return date.toISOString().slice(0, 7); // YYYY-MM format
      });

      // Initialize all months with 0 values
      last12Months.forEach((month) => {
        monthlySalesMap[month] = { revenue: 0, profit: 0, sales: 0 };
      });

      // Populate with actual sales data
      salesArray.forEach((sale: Sale) => {
        const saleMonth = sale.date.slice(0, 7); // YYYY-MM format
        if (monthlySalesMap[saleMonth]) {
          const saleTotal = Number(sale.total) || 0;
          const saleCost = (sale.items || []).reduce((sum, item) => {
            return (
              sum +
              (Number(item.product?.costPrice) || 0) *
                (Number(item.quantity) || 0)
            );
          }, 0);

          monthlySalesMap[saleMonth].revenue += saleTotal;
          monthlySalesMap[saleMonth].profit += saleTotal - saleCost;
          monthlySalesMap[saleMonth].sales += 1;
        }
      });

      const monthlySales = last12Months.map((month) => ({
        month: new Date(month + "-01").toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        }),
        revenue: monthlySalesMap[month].revenue,
        profit: monthlySalesMap[month].profit,
        sales: monthlySalesMap[month].sales,
      }));

      // Calculate sales by category
      const categorySales: {
        [key: string]: { name: string; revenue: number; sales: number };
      } = {};

      // Fetch categories to get names
      categories.forEach((category: any) => {
        categorySales[category.id] = {
          name: category.name,
          revenue: 0,
          sales: 0,
        };
      });

      salesArray.forEach((sale: Sale) => {
        (sale.items || []).forEach((item: any) => {
          const categoryId = item.product?.categoryId;
          if (categoryId && categorySales[categoryId]) {
            categorySales[categoryId].revenue += Number(item.total) || 0;
            categorySales[categoryId].sales += Number(item.quantity) || 0;
          }
        });
      });

      const salesByCategory = Object.values(categorySales)
        .filter((cat) => cat.revenue > 0)
        .sort((a, b) => b.revenue - a.revenue);

      setStats({
        totalProducts: productsArray.length,
        totalCategories: categories.length,
        totalSuppliers: suppliersArray.length,
        totalSales: salesArray.length,
        totalRevenue,
        totalProfit,
        lowStockProducts,
        recentSales,
        topProducts,
        salesByCategory,
        dailySales,
        monthlySales,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch statistics"
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    if (!stats) return;

    // Create a simple CSV export of the stats
    const csvContent = [
      ["Report Generated", new Date().toLocaleDateString()],
      ["Time Period", `Last ${dateRange} days`],
      [""],
      ["Summary Statistics"],
      ["Total Products", stats.totalProducts],
      ["Total Categories", stats.totalCategories],
      ["Total Suppliers", stats.totalSuppliers],
      ["Total Sales", stats.totalSales],
      ["Total Revenue", `$${stats.totalRevenue.toFixed(2)}`],
      ["Total Profit", `$${stats.totalProfit.toFixed(2)}`],
      ["Low Stock Items", stats.lowStockCount],
      [""],
      ["Top Products"],
      ...stats.topProducts.map((p) => [p.name, `${p.totalSold} sold`]),
      [""],
      ["Sales by Category"],
      ...stats.salesByCategory.map((c) => [
        c.name,
        `$${Number(c.value).toFixed(2)}`,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `NextStock_Report_${
      new Date().toISOString().split("T")[0]
    }.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
          <Button
            variant="ghost"
            onClick={() => fetchStats()}
            className="mt-2 text-red-600 hover:text-red-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      {/* Modern Header with Glassmorphism Effect */}
      <div className="bg-white/80 backdrop-blur-md shadow-xl border-b border-gray-200/50 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-6">
              <BackButton />
              <div className="border-l border-gray-300/50 h-8"></div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                  Reports & Analytics
                </h1>
                <p className="text-sm text-gray-600 mt-1 font-medium">
                  Real-time business insights and performance metrics
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3 bg-gray-50/80 rounded-xl px-4 py-2 border border-gray-200/50">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-xs font-medium text-gray-700">Time Period:</span>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="bg-transparent border-0 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-0"
                >
                  <option value="7">Last 7 Days</option>
                  <option value="30">Last 30 Days</option>
                  <option value="90">Last 3 Months</option>
                </select>
              </div>
              <Button
                onClick={downloadReport}
                className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 border-0"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Export Report
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dashboard Content with Enhanced Styling */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
        <div className="space-y-8">

          {/* Enhanced Stats Grid with Modern Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Products Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-2xl shadow-lg group-hover:shadow-blue-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Total Products
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.totalProducts}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Total Revenue Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-4 rounded-2xl shadow-lg group-hover:shadow-green-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Total Revenue
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      ${Number(stats.totalRevenue || 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Total Profit Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-purple-500 to-violet-600 p-4 rounded-2xl shadow-lg group-hover:shadow-purple-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Total Profit
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      ${Number(stats.totalProfit || 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Total Sales Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-orange-500 to-red-500 p-4 rounded-2xl shadow-lg group-hover:shadow-orange-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Total Sales
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.totalSales}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Additional Stats - Low Stock */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-yellow-500 to-orange-500 p-4 rounded-2xl shadow-lg group-hover:shadow-yellow-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Low Stock Items
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.lowStockProducts}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-4 rounded-2xl shadow-lg group-hover:shadow-indigo-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Categories
                    </p>
                                        <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.totalCategories}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/70 backdrop-blur-sm border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-br from-teal-500 to-cyan-600 p-4 rounded-2xl shadow-lg group-hover:shadow-teal-500/25 transition-all duration-300">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                      Suppliers
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stats.totalSuppliers}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts Section */}
          <div className="space-y-8">
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="bg-pink-100 p-3 rounded-lg">
                    <svg
                      className="w-6 h-6 text-pink-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Suppliers
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.totalSuppliers}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="bg-teal-100 p-3 rounded-lg">
                    <svg
                      className="w-6 h-6 text-teal-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Total Sales
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.totalSales}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Products & Recent Sales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Products */}
            <Card>
              <CardHeader>
                <CardTitle>Top Selling Products</CardTitle>
                <CardDescription>Products by quantity sold</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.topProducts.length > 0 ? (
                    stats.topProducts.map((item, index) => (
                      <div
                        key={item.product.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Badge
                            variant="outline"
                            className="w-8 h-8 rounded-full flex items-center justify-center"
                          >
                            {index + 1}
                          </Badge>
                          <div>
                            <p className="font-medium text-gray-900">
                              {item.product.name}
                            </p>
                            <p className="text-sm text-gray-600">
                              {item.product.sku}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            {item.totalQuantity} sold
                          </p>
                          <p className="text-sm text-gray-600">
                            ${Number(item.totalRevenue || 0).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-4">
                      No sales data available
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent Sales */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Sales</CardTitle>
                <CardDescription>Latest transactions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.recentSales.length > 0 ? (
                    stats.recentSales.map((sale) => (
                      <div
                        key={sale.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-gray-900">
                            Sale #{sale.id.slice(-8)} -{" "}
                            {(sale.items || []).length} item
                            {(sale.items || []).length > 1 ? "s" : ""}
                          </p>
                          <p className="text-sm text-gray-600">
                            {(sale.items || []).map(
                              (item: any, index: number) => (
                                <span key={index}>
                                  {item.product?.name || "Unknown"} (
                                  {item.quantity || 0})
                                  {index < (sale.items || []).length - 1
                                    ? ", "
                                    : ""}
                                </span>
                              )
                            )}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            ${Number(sale.total || 0).toFixed(2)}
                          </p>
                          <p className="text-xs text-gray-600">
                            {new Date(sale.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-4">
                      No sales data available
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Profit Margin Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Summary</CardTitle>
              <CardDescription>Key business metrics overview</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {Number(stats.totalRevenue) > 0
                      ? (
                          (Number(stats.totalProfit || 0) /
                            Number(stats.totalRevenue)) *
                          100
                        ).toFixed(1)
                      : 0}
                    %
                  </p>
                  <p className="text-sm text-gray-600">Average Profit Margin</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {Number(stats.totalSales) > 0
                      ? (
                          Number(stats.totalRevenue || 0) /
                          Number(stats.totalSales)
                        ).toFixed(2)
                      : 0}
                  </p>
                  <p className="text-sm text-gray-600">Average Sale Value</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-600">
                    {Number(stats.totalProducts) > 0
                      ? (
                          ((Number(stats.totalProducts) -
                            Number(stats.lowStockProducts || 0)) /
                            Number(stats.totalProducts)) *
                          100
                        ).toFixed(1)
                      : 0}
                    %
                  </p>
                  <p className="text-sm text-gray-600">Inventory Health</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sales Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Sales Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Sales Trend (Last 30 Days)</CardTitle>
                <CardDescription>
                  Daily revenue and profit analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={stats.dailySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip
                      formatter={(value, name) => [
                        `$${Number(value).toFixed(2)}`,
                        name === "revenue" ? "Revenue" : "Profit",
                      ]}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stackId="1"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.8}
                      name="Revenue"
                    />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      stackId="2"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.8}
                      name="Profit"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Monthly Sales Overview */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly Overview (Last 12 Months)</CardTitle>
                <CardDescription>Revenue vs profit comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.monthlySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip
                      formatter={(value, name) => [
                        `$${Number(value).toFixed(2)}`,
                        name === "revenue" ? "Revenue" : "Profit",
                      ]}
                    />
                    <Legend />
                    <Bar dataKey="revenue" fill="#3b82f6" name="Revenue" />
                    <Bar dataKey="profit" fill="#10b981" name="Profit" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Product Performance and Category Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Products Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Products</CardTitle>
                <CardDescription>Products by quantity sold</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.topProducts} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="product.name" type="category" width={80} />
                    <Tooltip
                      formatter={(value, name) => [
                        value,
                        name === "totalQuantity" ? "Units Sold" : "Revenue",
                      ]}
                    />
                    <Bar
                      dataKey="totalQuantity"
                      fill="#8b5cf6"
                      name="Units Sold"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Sales by Category */}
            <Card>
              <CardHeader>
                <CardTitle>Sales by Category</CardTitle>
                <CardDescription>
                  Revenue distribution across categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={stats.salesByCategory}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="revenue"
                    >
                      {stats.salesByCategory.map((entry, index) => {
                        const colors = [
                          "#3b82f6",
                          "#10b981",
                          "#f59e0b",
                          "#ef4444",
                          "#8b5cf6",
                          "#06b6d4",
                        ];
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={colors[index % colors.length]}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [
                        `$${Number(value).toFixed(2)}`,
                        "Revenue",
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Sales Performance Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Daily Sales Performance</CardTitle>
              <CardDescription>Number of transactions per day</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={stats.dailySales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => [value, "Sales Count"]} />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    dot={{ fill: "#f59e0b", strokeWidth: 2, r: 4 }}
                    name="Daily Sales"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
