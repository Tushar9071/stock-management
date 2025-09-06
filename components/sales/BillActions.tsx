"use client";

import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Button } from "@/components/ui/button";
import Bill from "./Bill";

interface BillActionsProps {
  sale: {
    id: string;
    total: number;
    createdAt: string;
    items: Array<{
      id: string;
      quantity: number;
      unitPrice: number;
      total: number;
      product: {
        id: string;
        name: string;
        sku: string;
      };
    }>;
    user: {
      name: string;
      email: string;
    };
  };
  onClose?: () => void;
}

export default function BillActions({ sale, onClose }: BillActionsProps) {
  const billRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    content: () => billRef.current,
    documentTitle: `Invoice-${sale.id.slice(-8).toUpperCase()}`,
    onAfterPrint: () => {
      console.log("Print completed");
    },
  });

  const handleDownloadPDF = async () => {
    if (!billRef.current) return;

    try {
      // Create a simplified version of the bill for PDF generation
      const createSimpleBillHTML = () => {
        const subtotal = sale.items.reduce((sum, item) => sum + item.total, 0);
        const taxRate = 0.1;
        const taxAmount = subtotal * taxRate;
        const total = subtotal + taxAmount;

        return `
          <div style="font-family: Arial, sans-serif; color: #000; background: #fff; padding: 20px; max-width: 800px;">
            <!-- Header -->
            <div style="border-bottom: 2px solid #ccc; padding-bottom: 20px; margin-bottom: 20px;">
              <div style="display: flex; justify-content: space-between;">
                <div>
                  <h1 style="font-size: 24px; margin: 0 0 10px 0; color: #000;">NextStock Store</h1>
                  <p style="margin: 0; font-size: 12px; color: #666;">123 Business Street, City, State 12345</p>
                  <p style="margin: 0; font-size: 12px; color: #666;">Phone: (555) 123-4567</p>
                  <p style="margin: 0; font-size: 12px; color: #666;">Email: info@nextstock.com</p>
                </div>
                <div style="text-align: right;">
                  <h2 style="font-size: 20px; margin: 0 0 10px 0; color: #000;">INVOICE</h2>
                  <p style="margin: 0; font-size: 12px; color: #666;">Invoice #: ${sale.id
                    .slice(-8)
                    .toUpperCase()}</p>
                  <p style="margin: 0; font-size: 12px; color: #666;">Date: ${new Date(
                    sale.createdAt
                  ).toLocaleDateString()}</p>
                  <p style="margin: 0; font-size: 12px; color: #666;">Time: ${new Date(
                    sale.createdAt
                  ).toLocaleTimeString()}</p>
                </div>
              </div>
            </div>

            <!-- Customer Info -->
            <div style="margin-bottom: 20px;">
              <h3 style="font-size: 16px; margin: 0 0 10px 0; color: #000;">Bill To:</h3>
              <p style="margin: 0; font-size: 12px; color: #666;">${
                sale.user.name
              }</p>
              <p style="margin: 0; font-size: 12px; color: #666;">${
                sale.user.email
              }</p>
            </div>

            <!-- Items Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <thead>
                <tr style="background: #f5f5f5;">
                  <th style="border: 1px solid #ccc; padding: 8px; text-align: left;">Item</th>
                  <th style="border: 1px solid #ccc; padding: 8px; text-align: left;">SKU</th>
                  <th style="border: 1px solid #ccc; padding: 8px; text-align: center;">Qty</th>
                  <th style="border: 1px solid #ccc; padding: 8px; text-align: right;">Unit Price</th>
                  <th style="border: 1px solid #ccc; padding: 8px; text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${sale.items
                  .map(
                    (item) => `
                  <tr>
                    <td style="border: 1px solid #ccc; padding: 8px;">${
                      item.product.name
                    }</td>
                    <td style="border: 1px solid #ccc; padding: 8px;">${
                      item.product.sku
                    }</td>
                    <td style="border: 1px solid #ccc; padding: 8px; text-align: center;">${
                      item.quantity
                    }</td>
                    <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">$${Number(
                      item.unitPrice
                    ).toFixed(2)}</td>
                    <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">$${Number(
                      item.total
                    ).toFixed(2)}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>

            <!-- Totals -->
            <div style="text-align: right; margin-top: 20px;">
              <div style="margin-bottom: 5px;">
                <span style="display: inline-block; width: 120px; text-align: right; font-size: 14px;">Subtotal:</span>
                <span style="display: inline-block; width: 80px; text-align: right; font-size: 14px;">$${Number(
                  subtotal
                ).toFixed(2)}</span>
              </div>
              <div style="margin-bottom: 5px;">
                <span style="display: inline-block; width: 120px; text-align: right; font-size: 14px;">Tax (10%):</span>
                <span style="display: inline-block; width: 80px; text-align: right; font-size: 14px;">$${Number(
                  taxAmount
                ).toFixed(2)}</span>
              </div>
              <div style="border-top: 1px solid #ccc; padding-top: 5px; margin-top: 10px;">
                <span style="display: inline-block; width: 120px; text-align: right; font-size: 16px; font-weight: bold;">Total:</span>
                <span style="display: inline-block; width: 80px; text-align: right; font-size: 16px; font-weight: bold;">$${Number(
                  total
                ).toFixed(2)}</span>
              </div>
            </div>

            <!-- Footer -->
            <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #666;">
              <p>Thank you for your business!</p>
              <p>Please retain this invoice for your records.</p>
            </div>
          </div>
        `;
      };

      // Create temporary element
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = createSimpleBillHTML();
      tempDiv.style.position = "absolute";
      tempDiv.style.left = "-9999px";
      tempDiv.style.top = "0";
      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        width: 800,
        height: tempDiv.scrollHeight,
      });

      // Clean up
      document.body.removeChild(tempDiv);

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Invoice-${sale.id.slice(-8).toUpperCase()}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Error generating PDF. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900">Invoice Preview</h2>
          <div className="flex gap-2">
            <Button
              onClick={handlePrint}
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
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                />
              </svg>
              Print
            </Button>
            <Button
              onClick={handleDownloadPDF}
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
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Download PDF
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              className="border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Close
            </Button>
          </div>
        </div>

        {/* Bill Content */}
        <div className="p-6 overflow-auto">
          <Bill ref={billRef} sale={sale} />
        </div>
      </div>
    </div>
  );
}
