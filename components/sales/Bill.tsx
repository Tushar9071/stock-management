"use client";

import { forwardRef } from "react";

interface BillItem {
  id: string;
  quantity: number;
  unitPrice: number;
  total: number;
  product: {
    id: string;
    name: string;
    sku: string;
  };
}

interface BillProps {
  sale: {
    id: string;
    total: number;
    createdAt: string;
    items: BillItem[];
    user: {
      name: string;
      email: string;
    };
  };
  companyInfo?: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website?: string;
  };
}

const Bill = forwardRef<HTMLDivElement, BillProps>(
  ({ sale, companyInfo }, ref) => {
    const defaultCompanyInfo = {
      name: "NextStock Store",
      address: "123 Business Street, City, State 12345",
      phone: "+1 (555) 123-4567",
      email: "info@nextstock.com",
      website: "www.nextstock.com",
    };

    const company = companyInfo || defaultCompanyInfo;
    const subtotal = Number(sale.total || 0);
    const tax = subtotal * 0.1; // 10% tax
    const finalTotal = subtotal + tax;

    return (
      <div
        ref={ref}
        className="bg-white p-8 max-w-2xl mx-auto font-sans text-gray-800"
      >
        {/* Header */}
        <div className="border-b-2 border-gray-300 pb-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {company.name}
              </h1>
              <div className="text-sm text-gray-600 space-y-1">
                <p>{company.address}</p>
                <p>Phone: {company.phone}</p>
                <p>Email: {company.email}</p>
                {company.website && <p>Website: {company.website}</p>}
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">INVOICE</h2>
              <div className="text-sm space-y-1">
                <p>
                  <span className="font-semibold">Invoice #:</span>{" "}
                  {sale.id.slice(-8).toUpperCase()}
                </p>
                <p>
                  <span className="font-semibold">Date:</span>{" "}
                  {new Date(sale.createdAt).toLocaleDateString()}
                </p>
                <p>
                  <span className="font-semibold">Time:</span>{" "}
                  {new Date(sale.createdAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Bill To:</h3>
          <div className="text-sm text-gray-600">
            <p className="font-medium">{sale.user.name}</p>
            <p>{sale.user.email}</p>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-6">
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-3 text-left font-semibold">
                  Item
                </th>
                <th className="border border-gray-300 px-4 py-3 text-left font-semibold">
                  SKU
                </th>
                <th className="border border-gray-300 px-4 py-3 text-center font-semibold">
                  Qty
                </th>
                <th className="border border-gray-300 px-4 py-3 text-right font-semibold">
                  Unit Price
                </th>
                <th className="border border-gray-300 px-4 py-3 text-right font-semibold">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="border border-gray-300 px-4 py-3">
                    {item.product.name}
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-gray-600">
                    {item.product.sku}
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-center">
                    {Number(item.quantity || 0)}
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-right">
                    ${Number(item.unitPrice || 0).toFixed(2)}
                  </td>
                  <td className="border border-gray-300 px-4 py-3 text-right font-medium">
                    ${Number(item.total || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end mb-6">
          <div className="w-72">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (10%):</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-300 pt-2">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>${finalTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-300 pt-6 text-center text-sm text-gray-600">
          <p className="mb-2">Thank you for your business!</p>
          <p>
            This is a computer-generated invoice and does not require a
            signature.
          </p>
          <div className="mt-4 space-y-1">
            <p>
              For any queries, please contact us at {company.email} or{" "}
              {company.phone}
            </p>
            {company.website && <p>Visit us online at {company.website}</p>}
          </div>
        </div>

        {/* Print-specific styles */}
        <style jsx>{`
          @media print {
            .bg-white {
              background: white !important;
            }
            .text-gray-900 {
              color: #111827 !important;
            }
            .text-gray-600 {
              color: #4b5563 !important;
            }
            .text-gray-800 {
              color: #1f2937 !important;
            }
            .border-gray-300 {
              border-color: #d1d5db !important;
            }
            .bg-gray-100 {
              background: #f3f4f6 !important;
            }
            .hover:bg-gray-50:hover {
              background: transparent !important;
            }
          }
        `}</style>
      </div>
    );
  }
);

Bill.displayName = "Bill";

export default Bill;
