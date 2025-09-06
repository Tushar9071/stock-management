"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BackButton } from "@/components/ui/back-button";
import { ProtectedRoute } from "@/components/auth/protected-route";
import BillActions from "@/components/sales/BillActions";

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
    };
  }>;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  sellingPrice: number;
  costPrice: number;
  stockLevel: number;
  categoryId: string;
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [formData, setFormData] = useState({
    productId: "",
    quantity: 1,
    unitPrice: 0,
  });
  const [cartItems, setCartItems] = useState<
    Array<{
      productId: string;
      productName: string;
      quantity: number;
      unitPrice: number;
      total: number;
      stockLevel: number;
    }>
  >([]);
  const [completedSale, setCompletedSale] = useState<any>(null);
  const [showBill, setShowBill] = useState(false);

  useEffect(() => {
    fetchSales();
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchSales = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/sales");
      if (!response.ok) throw new Error("Failed to fetch sales");
      const data = await response.json();
      setSales(data.sales || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch sales");
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Failed to fetch products");
      const data = await response.json();
      console.log("Products API response:", data);
      setProducts(data.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch products");
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch("/api/categories");
      if (!response.ok) throw new Error("Failed to fetch categories");
      const data = await response.json();
      setCategories(data || []);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    }
  };

  const addToCart = () => {
    const selectedProduct = products.find((p) => p.id === formData.productId);
    if (!selectedProduct) {
      setError("Please select a product");
      return;
    }

    if (formData.quantity > selectedProduct.stockLevel) {
      setError("Insufficient stock");
      return;
    }

    // Check if product already exists in cart
    const existingItemIndex = cartItems.findIndex(
      (item) => item.productId === formData.productId
    );

    if (existingItemIndex >= 0) {
      // Update existing item
      const newCartItems = [...cartItems];
      const newQuantity =
        newCartItems[existingItemIndex].quantity + formData.quantity;

      if (newQuantity > selectedProduct.stockLevel) {
        setError("Total quantity exceeds available stock");
        return;
      }

      newCartItems[existingItemIndex].quantity = newQuantity;
      newCartItems[existingItemIndex].total = Number(
        newQuantity * Number(formData.unitPrice || 0)
      );
      setCartItems(newCartItems);
    } else {
      // Add new item
      const newItem = {
        productId: formData.productId,
        productName: selectedProduct.name,
        quantity: Number(formData.quantity || 1),
        unitPrice: Number(formData.unitPrice || 0),
        total: Number(formData.quantity * formData.unitPrice || 0),
        stockLevel: selectedProduct.stockLevel,
      };
      setCartItems([...cartItems, newItem]);
    }

    // Reset form
    setFormData({ productId: "", quantity: 1, unitPrice: 0 });
    setError("");
  };

  const removeFromCart = (productId: string) => {
    setCartItems(cartItems.filter((item) => item.productId !== productId));
  };

  const updateCartItemQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const item = cartItems.find((item) => item.productId === productId);
    if (!item) return;

    if (newQuantity > item.stockLevel) {
      setError("Quantity exceeds available stock");
      return;
    }

    const newCartItems = cartItems.map((item) =>
      item.productId === productId
        ? {
            ...item,
            quantity: newQuantity,
            total: Number(newQuantity * Number(item.unitPrice || 0)),
          }
        : item
    );
    setCartItems(newCartItems);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cartItems.length === 0) {
      setError("Please add at least one product to the cart");
      return;
    }

    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        }),
      });

      if (response.ok) {
        const saleData = await response.json();

        // Prepare sale data for bill
        const completedSaleData = {
          id: saleData.sale.id,
          total: cartItems.reduce((sum, item) => sum + item.total, 0),
          createdAt: new Date().toISOString(),
          items: cartItems.map((item, index) => ({
            id: `item-${index}`,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total,
            product: {
              id: item.productId,
              name: item.productName,
              sku: products.find((p) => p.id === item.productId)?.sku || "",
            },
          })),
          user: {
            name: "Store Cashier", // You can get this from auth context
            email: "cashier@store.com", // You can get this from auth context
          },
        };

        setCompletedSale(completedSaleData);
        setShowBill(true);

        await fetchSales();
        await fetchProducts();
        setShowForm(false);
        setCartItems([]);
        setFormData({ productId: "", quantity: 1, unitPrice: 0 });
        setError("");
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to record sale");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record sale");
    }
  };

  const handleProductChange = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    setFormData({
      productId,
      quantity: 1,
      unitPrice: product?.sellingPrice || 0,
    });
  };

  const resetForm = () => {
    setFormData({ productId: "", quantity: 1, unitPrice: 0 });
    setCartItems([]);
    setShowForm(false);
    setError("");
  };

  const filteredSales = (sales || []).filter((sale) =>
    sale.items.some(
      (item) =>
        item.product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.product.sku.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const totalRevenue =
    Number(
      (sales || []).reduce((sum, sale) => {
        const saleTotal = Number(sale.total) || 0;
        return sum + saleTotal;
      }, 0)
    ) || 0;

  const totalProfit =
    Number(
      (sales || []).reduce((sum, sale) => {
        const saleTotal = Number(sale.total) || 0;
        const saleCost = (sale.items || []).reduce((itemSum, item) => {
          const cost = Number(item.product?.costPrice) || 0;
          const qty = Number(item.quantity) || 0;
          return itemSum + cost * qty;
        }, 0);
        return sum + (saleTotal - saleCost);
      }, 0)
    ) || 0;

  const totalQuantitySold =
    Number(
      (sales || []).reduce((sum, sale) => {
        return (
          sum +
          (sale.items || []).reduce((itemSum, item) => {
            return itemSum + (Number(item.quantity) || 0);
          }, 0)
        );
      }, 0)
    ) || 0;

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute requiredPermission="VIEW_SALES">
      <div className="p-6 space-y-6">
        <BackButton />

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sales</h1>
            <p className="text-gray-600 mt-1">
              Record and track your sales transactions
            </p>
          </div>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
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
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            Record Sale
          </Button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">{error}</p>
            <Button
              variant="ghost"
              onClick={() => setError("")}
              className="mt-2 text-red-600 hover:text-red-700"
            >
              Dismiss
            </Button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 p-2 rounded-lg">
                  <svg
                    className="w-6 h-6 text-green-600"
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
                  <p className="text-sm font-medium text-gray-600">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${Number(totalRevenue).toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <svg
                    className="w-6 h-6 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    Total Profit
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${Number(totalProfit).toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-100 p-2 rounded-lg">
                  <svg
                    className="w-6 h-6 text-purple-600"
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
                  <p className="text-sm font-medium text-gray-600">
                    Items Sold
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Number(totalQuantitySold)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Label htmlFor="search">Search Sales</Label>
            <Input
              id="search"
              type="text"
              placeholder="Search by product name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        {/* Record Sale Form */}
        {showForm && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="text-blue-900">Record New Sale</CardTitle>
              <CardDescription>
                Add products to cart and complete the sale
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Add Product to Cart Section */}
              <div className="space-y-4 border-b border-gray-200 pb-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-900">
                  Add Product to Cart
                </h3>

                {/* Product Search and Category Filter */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label htmlFor="productSearch">Search Products</Label>
                    <Input
                      id="productSearch"
                      type="text"
                      placeholder="Search by product name or SKU..."
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="categoryFilter">Filter by Category</Label>
                    <select
                      id="categoryFilter"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Categories</option>
                      {(categories || []).map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="productId">Product *</Label>
                    <select
                      id="productId"
                      value={formData.productId}
                      onChange={(e) => handleProductChange(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select a product</option>
                      {(products || [])
                        .filter((p) => p.stockLevel > 0)
                        .filter(
                          (p) =>
                            productSearchTerm === "" ||
                            p.name
                              .toLowerCase()
                              .includes(productSearchTerm.toLowerCase()) ||
                            p.sku
                              .toLowerCase()
                              .includes(productSearchTerm.toLowerCase())
                        )
                        .filter(
                          (p) =>
                            selectedCategory === "" ||
                            p.categoryId === selectedCategory
                        )
                        .map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} ({product.sku}) - Stock:{" "}
                            {product.stockLevel} - ${product.sellingPrice}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="quantity">Quantity *</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          quantity: parseInt(e.target.value) || 1,
                        }))
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="unitPrice">Unit Price *</Label>
                    <Input
                      id="unitPrice"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.unitPrice}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          unitPrice: parseFloat(e.target.value) || 0,
                        }))
                      }
                      className="mt-1"
                    />
                  </div>
                </div>

                {formData.productId &&
                  formData.quantity > 0 &&
                  formData.unitPrice > 0 && (
                    <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                      <p className="text-sm text-green-700">
                        Item Total: $
                        {Number(
                          formData.quantity * formData.unitPrice || 0
                        ).toFixed(2)}
                      </p>
                    </div>
                  )}

                <Button
                  type="button"
                  onClick={addToCart}
                  disabled={
                    !formData.productId ||
                    formData.quantity <= 0 ||
                    formData.unitPrice <= 0
                  }
                  className="bg-green-600 hover:bg-green-700 text-white"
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
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  Add to Cart
                </Button>
              </div>

              {/* Shopping Cart */}
              {cartItems.length > 0 && (
                <div className="space-y-4 border-b border-gray-200 pb-6 mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Shopping Cart ({cartItems.length} items)
                  </h3>

                  <div className="space-y-3">
                    {cartItems.map((item, index) => (
                      <div
                        key={item.productId}
                        className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">
                              {item.productName}
                            </h4>
                            <div className="flex items-center gap-4 mt-2">
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateCartItemQuantity(
                                      item.productId,
                                      item.quantity - 1
                                    )
                                  }
                                  className="w-8 h-8 p-0"
                                >
                                  -
                                </Button>
                                <Input
                                  type="number"
                                  min="1"
                                  max={item.stockLevel}
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateCartItemQuantity(
                                      item.productId,
                                      parseInt(e.target.value) || 1
                                    )
                                  }
                                  className="w-16 text-center"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateCartItemQuantity(
                                      item.productId,
                                      item.quantity + 1
                                    )
                                  }
                                  disabled={item.quantity >= item.stockLevel}
                                  className="w-8 h-8 p-0"
                                >
                                  +
                                </Button>
                              </div>
                              <div className="text-sm text-gray-600">
                                @ ${Number(item.unitPrice || 0).toFixed(2)} each
                              </div>
                              <div className="font-semibold text-gray-900">
                                ${Number(item.total || 0).toFixed(2)}
                              </div>
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => removeFromCart(item.productId)}
                            className="ml-4"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Cart Total */}
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-blue-900">
                        Cart Total:
                      </span>
                      <span className="text-xl font-bold text-blue-900">
                        $
                        {Number(
                          cartItems.reduce(
                            (sum, item) => sum + Number(item.total || 0),
                            0
                          )
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="text-sm text-blue-700 mt-1">
                      {cartItems.reduce(
                        (sum, item) => sum + Number(item.quantity || 0),
                        0
                      )}{" "}
                      items total
                    </div>
                  </div>
                </div>
              )}

              {/* Complete Sale */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={cartItems.length === 0}
                    className="bg-blue-600 hover:bg-blue-700 text-white flex-1"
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
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    Complete Sale{" "}
                    {cartItems.length > 0 &&
                      `($${Number(
                        cartItems.reduce(
                          (sum, item) => sum + Number(item.total || 0),
                          0
                        )
                      ).toFixed(2)})`}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Sales List */}
        <div className="space-y-4">
          {filteredSales.map((sale) => (
            <Card key={sale.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        Sale #{sale.id.slice(-8)}
                      </h3>
                      <Badge variant="outline" className="text-xs">
                        {sale.items.length} item
                        {sale.items.length > 1 ? "s" : ""}
                      </Badge>
                    </div>

                    {/* Display each item in the sale */}
                    <div className="space-y-2 mb-3">
                      {sale.items.map((item, index) => (
                        <div key={index} className="bg-gray-50 p-2 rounded">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">
                              {item.product.name}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {item.product.sku}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                            <div>Qty: {Number(item.quantity) || 0}</div>
                            <div>
                              Price: ${Number(item.unitPrice || 0).toFixed(2)}
                            </div>
                            <div>
                              Total: ${Number(item.total || 0).toFixed(2)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Date:</span>{" "}
                        {new Date(sale.date).toLocaleDateString()}
                      </div>
                      <div>
                        <span className="font-medium">Time:</span>{" "}
                        {new Date(sale.date).toLocaleTimeString()}
                      </div>
                      <div>
                        <span className="font-medium">Sale Total:</span> $
                        {Number(sale.total || 0).toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">
                      ${Number(sale.total || 0).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(sale.date).toLocaleTimeString()}
                    </p>
                    <Button
                      onClick={() => {
                        const billSaleData = {
                          id: sale.id,
                          total: sale.total,
                          createdAt: sale.date,
                          items: sale.items.map((item, index) => ({
                            id: `item-${index}`,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            total: item.total,
                            product: {
                              id: item.product.id,
                              name: item.product.name,
                              sku: item.product.sku,
                            },
                          })),
                          user: {
                            name: "Store Cashier",
                            email: "cashier@store.com",
                          },
                        };
                        setCompletedSale(billSaleData);
                        setShowBill(true);
                      }}
                      variant="outline"
                      size="sm"
                      className="mt-2 text-xs"
                    >
                      <svg
                        className="w-3 h-3 mr-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      View Bill
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredSales.length === 0 && !loading && (
          <div className="text-center py-12">
            <svg
              className="w-12 h-12 text-gray-400 mx-auto mb-4"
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
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No sales found
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm
                ? "Try adjusting your search terms."
                : "Get started by recording your first sale."}
            </p>
            {!searchTerm && (
              <Button
                onClick={() => setShowForm(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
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
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                Record First Sale
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Bill Actions Modal */}
      {showBill && completedSale && (
        <BillActions
          sale={completedSale}
          onClose={() => {
            setShowBill(false);
            setCompletedSale(null);
          }}
        />
      )}
    </ProtectedRoute>
  );
}
