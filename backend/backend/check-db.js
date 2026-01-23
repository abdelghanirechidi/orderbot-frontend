const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDatabase() {
  try {
    // Check users
    const users = await prisma.user.findMany({
      include: {
        restaurant: true,
      },
    });
    console.log(`\n📊 Users in database: ${users.length}`);
    users.forEach((user) => {
      console.log(`  - ${user.email} (${user.role}) - Restaurant: ${user.restaurant?.name || 'N/A'}`);
    });

    // Check categories
    const categories = await prisma.category.findMany();
    console.log(`\n📁 Categories: ${categories.length}`);
    categories.forEach((cat) => {
      console.log(`  - ${cat.name} (${cat.id})`);
    });

    // Check menu items
    const items = await prisma.menuItem.findMany({
      include: { category: true },
    });
    console.log(`\n🍽️  Menu items: ${items.length}`);
    items.forEach((item) => {
      console.log(`  - ${item.name} - ${item.price}€ (${item.category.name})`);
    });

    // Check orders
    const orders = await prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
    });
    console.log(`\n📦 Recent orders: ${orders.length}`);
    orders.forEach((order) => {
      console.log(`  - ${order.orderNumber} | Code: ${order.customerCode} | ${order.status} | ${order.total}€`);
    });

    console.log('\n✅ Database check complete');
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();
