const prisma = require('../src/config/database');

async function seedTestOrder() {
  try {
    // Get the restaurant
    const restaurant = await prisma.restaurant.findFirst({
      where: { isActive: true },
    });

    if (!restaurant) {
      console.log('No restaurant found');
      return;
    }

    // Get some menu items
    const items = await prisma.menuItem.findMany({
      where: { restaurantId: restaurant.id },
      take: 3,
    });

    if (items.length === 0) {
      console.log('No menu items found');
      return;
    }

    // Create or find customer
    let customer = await prisma.customer.findFirst({
      where: {
        phone: '+33612345678',
        restaurantId: restaurant.id,
      },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          phone: '+33612345678',
          name: 'Client Test',
          address: '15 rue de la Paix, 75001 Paris',
          restaurantId: restaurant.id,
        },
      });
    }

    // Calculate totals
    const orderItems = items.map(item => ({
      menuItemId: item.id,
      quantity: Math.floor(Math.random() * 2) + 1,
      unitPrice: item.price,
    }));

    const subtotal = orderItems.reduce((sum, oi) => sum + (oi.unitPrice * oi.quantity), 0);
    const deliveryFee = 2.50;
    const total = subtotal + deliveryFee;

    // Generate order number
    const orderNumber = `CMD${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Create order
    const order = await prisma.order.create({
      data: {
        orderNumber,
        restaurantId: restaurant.id,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        deliveryAddress: customer.address,
        deliveryType: 'DELIVERY',
        paymentMethod: 'CASH',
        status: 'NEW',
        subtotal,
        deliveryFee,
        total,
        items: {
          create: orderItems.map(oi => ({
            ...oi,
            total: oi.unitPrice * oi.quantity,
          })),
        },
      },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    console.log('Test order created:', order.orderNumber);
    console.log('Total:', order.total.toFixed(2), '€');
    console.log('Items:', order.items.length);

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedTestOrder();
