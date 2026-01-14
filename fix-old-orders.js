const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Generate unique order ID (format: CMD + random alphanumeric)
const generateOrderNumber = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'CMD';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate customer code (1-999, based on existing orders count)
const generateCustomerCode = (index) => {
  return ((index % 999) + 1).toString().padStart(3, '0');
};

async function fixOldOrders() {
  try {
    console.log('\n🔧 Starting order migration...\n');

    // Get all orders without customerCode or with old numeric orderNumber
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { customerCode: null },
          { orderNumber: { not: { startsWith: 'CMD' } } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    console.log(`📦 Found ${orders.length} orders to fix\n`);

    if (orders.length === 0) {
      console.log('✅ No orders need fixing!');
      return;
    }

    let fixed = 0;
    for (const [index, order] of orders.entries()) {
      const updates = {};

      // Fix orderNumber if it doesn't start with CMD
      if (!order.orderNumber.startsWith('CMD')) {
        updates.orderNumber = generateOrderNumber();
        console.log(`  📝 Order #${order.id}: ${order.orderNumber} → ${updates.orderNumber}`);
      }

      // Fix customerCode if null
      if (!order.customerCode) {
        updates.customerCode = generateCustomerCode(index);
        console.log(`  🔢 Order #${order.id}: null → #${updates.customerCode}`);
      }

      // Update the order if needed
      if (Object.keys(updates).length > 0) {
        await prisma.order.update({
          where: { id: order.id },
          data: updates,
        });
        fixed++;
      }
    }

    console.log(`\n✅ Fixed ${fixed} orders successfully!`);

    // Show sample of fixed orders
    const recentOrders = await prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
    });

    console.log('\n📊 Recent orders after fix:');
    recentOrders.forEach((order) => {
      console.log(`  - ${order.orderNumber} | Code: ${order.customerCode} | ${order.status}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixOldOrders();
