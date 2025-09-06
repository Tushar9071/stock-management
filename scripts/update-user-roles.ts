// Script to update existing users to have ADMIN role
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function updateUserRoles() {
  try {
    // Update all existing users to have ADMIN role
    const result = await prisma.user.updateMany({
      where: {
        role: "CASHIER", // Update users with CASHIER role to ADMIN
      },
      data: {
        role: "ADMIN",
      },
    });

    console.log(`Updated ${result.count} users to have ADMIN role`);

    // List all users with their roles
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    console.log("\nCurrent users:");
    users.forEach((user) => {
      console.log(
        `- ${user.email}: ${
          user.role
        } (Created: ${user.createdAt.toDateString()})`
      );
    });
  } catch (error) {
    console.error("Error updating user roles:", error);
  } finally {
    await prisma.$disconnect();
  }
}

updateUserRoles();
