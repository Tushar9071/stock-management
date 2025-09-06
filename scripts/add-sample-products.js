// Script to add sample products for testing
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function addSampleProducts() {
  try {
    // First, let's check if we have categories and suppliers
    let category = await prisma.category.findFirst();
    if (!category) {
      category = await prisma.category.create({
        data: {
          name: "Electronics",
        },
      });
      console.log("Created category: Electronics");
    }

    let supplier = await prisma.supplier.findFirst();
    if (!supplier) {
      supplier = await prisma.supplier.create({
        data: {
          name: "Tech Supplier",
          email: "tech@supplier.com",
          phone: "+1234567890",
        },
      });
      console.log("Created supplier: Tech Supplier");
    }

    // Create sample products
    const sampleProducts = [
      {
        sku: "PHONE001",
        name: "iPhone 15",
        costPrice: 800,
        sellingPrice: 999,
        stockLevel: 25,
        categoryId: category.id,
        supplierId: supplier.id,
      },
      {
        sku: "PHONE002",
        name: "Samsung Galaxy S24",
        costPrice: 700,
        sellingPrice: 899,
        stockLevel: 30,
        categoryId: category.id,
        supplierId: supplier.id,
      },
      {
        sku: "LAPTOP001",
        name: "MacBook Air M3",
        costPrice: 1200,
        sellingPrice: 1399,
        stockLevel: 15,
        categoryId: category.id,
        supplierId: supplier.id,
      },
      {
        sku: "WATCH001",
        name: "Apple Watch Series 9",
        costPrice: 300,
        sellingPrice: 399,
        stockLevel: 20,
        categoryId: category.id,
        supplierId: supplier.id,
      },
      {
        sku: "HEADPHONES001",
        name: "AirPods Pro",
        costPrice: 200,
        sellingPrice: 249,
        stockLevel: 40,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    ];

    for (const productData of sampleProducts) {
      // Check if product already exists
      const existingProduct = await prisma.product.findUnique({
        where: { sku: productData.sku },
      });

      if (!existingProduct) {
        await prisma.product.create({
          data: productData,
        });
        console.log(`Created product: ${productData.name}`);
      } else {
        console.log(`Product already exists: ${productData.name}`);
      }
    }

    // List all products
    const products = await prisma.product.findMany({
      include: {
        category: true,
        supplier: true,
      },
    });

    console.log("\nAll products:");
    products.forEach((product) => {
      console.log(
        `- ${product.name} (${product.sku}): Stock ${product.stockLevel}, Price $${product.sellingPrice}`
      );
    });
  } catch (error) {
    console.error("Error adding sample products:", error);
  } finally {
    await prisma.$disconnect();
  }
}

addSampleProducts();
