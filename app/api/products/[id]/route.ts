import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAuth } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        supplier: {
          select: {
            id: true,
            name: true,
            contact: true,
            email: true,
          },
        },
        purchaseItems: {
          include: {
            purchase: {
              select: {
                id: true,
                date: true,
                supplier: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: {
            purchase: {
              date: "desc",
            },
          },
          take: 5,
        },
        salesItems: {
          include: {
            sale: {
              select: {
                id: true,
                date: true,
              },
            },
          },
          orderBy: {
            sale: {
              date: "desc",
            },
          },
          take: 5,
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      sku,
      name,
      categoryId,
      costPrice,
      sellingPrice,
      stockLevel,
      supplierId,
      expiryDate,
    } = await request.json();

    // Validate required fields
    if (!sku || !name || !categoryId || !supplierId) {
      return NextResponse.json(
        { error: "SKU, name, category, and supplier are required" },
        { status: 400 }
      );
    }

    if (costPrice < 0 || sellingPrice < 0 || stockLevel < 0) {
      return NextResponse.json(
        { error: "Prices and stock level cannot be negative" },
        { status: 400 }
      );
    }

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id },
    });

    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Check if another product with same SKU exists
    const duplicateProduct = await prisma.product.findFirst({
      where: {
        sku: sku.trim(),
        id: { not: params.id },
      },
    });

    if (duplicateProduct) {
      return NextResponse.json(
        { error: "Product with this SKU already exists" },
        { status: 409 }
      );
    }

    // Verify category and supplier exist
    const [category, supplier] = await Promise.all([
      prisma.category.findUnique({ where: { id: categoryId } }),
      prisma.supplier.findUnique({ where: { id: supplierId } }),
    ]);

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 400 }
      );
    }

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found" },
        { status: 400 }
      );
    }

    const updatedProduct = await prisma.product.update({
      where: { id: params.id },
      data: {
        sku: sku.trim(),
        name: name.trim(),
        categoryId,
        costPrice: parseFloat(costPrice),
        sellingPrice: parseFloat(sellingPrice),
        stockLevel: parseInt(stockLevel),
        supplierId,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(updatedProduct);
  } catch (error) {
    console.error("Error updating product:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            purchaseItems: true,
            salesItems: true,
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Check if product has transaction history
    if (product._count.purchaseItems > 0 || product._count.salesItems > 0) {
      return NextResponse.json(
        { error: "Cannot delete product with transaction history." },
        { status: 409 }
      );
    }

    await prisma.product.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
