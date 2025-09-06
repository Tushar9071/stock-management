import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAuth } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const categoryId = searchParams.get("categoryId");
    const supplierId = searchParams.get("supplierId");
    const lowStock = searchParams.get("lowStock") === "true";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const offset = (page - 1) * limit;

    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: "insensitive" as const } },
        { sku: { contains: search, mode: "insensitive" as const } },
      ];
    }

    if (categoryId) {
      whereClause.categoryId = categoryId;
    }

    if (supplierId) {
      whereClause.supplierId = supplierId;
    }

    if (lowStock) {
      whereClause.stockLevel = { lte: 10 }; // Consider items with 10 or less as low stock
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereClause,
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
        orderBy: {
          name: "asc",
        },
        skip: offset,
        take: limit,
      }),
      prisma.product.count({ where: whereClause }),
    ]);

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

    // Check if SKU already exists
    const existingProduct = await prisma.product.findUnique({
      where: { sku: sku.trim() },
    });

    if (existingProduct) {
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

    const product = await prisma.product.create({
      data: {
        sku: sku.trim(),
        name: name.trim(),
        categoryId,
        costPrice: parseFloat(costPrice),
        sellingPrice: parseFloat(sellingPrice),
        stockLevel: parseInt(stockLevel) || 0,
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

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
