const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { sendTextMessage } = require('../config/whatsapp');
const { checkOrderSuspicious } = require('./orderValidationService');

// Valid status transitions (bidirectionnel pour le drag & drop)
const STATUS_TRANSITIONS = {
  NEW: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['NEW', 'PREPARING', 'CANCELLED'],
  PREPARING: ['ACCEPTED', 'READY', 'CANCELLED'],
  READY: ['PREPARING', 'DELIVERING', 'DELIVERED', 'CANCELLED'],
  DELIVERING: ['READY', 'DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

// Generate unique order ID (format: CMD + random alphanumeric)
const generateOrderNumber = async () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'CMD';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate customer code (1-999, resets daily)
const generateCustomerCode = async (restaurantId) => {
  // Get today's date at midnight
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Count orders created today for this restaurant
  const todayOrdersCount = await prisma.order.count({
    where: {
      restaurantId,
      createdAt: {
        gte: today,
      },
    },
  });

  // Generate number from 1 to 999
  return ((todayOrdersCount % 999) + 1).toString().padStart(3, '0');
};

const getOrders = async (restaurantId, filters) => {
  const { status, search, page = 1, limit = 20 } = filters;

  const where = { restaurantId };

  // Filter by status
  if (status && status !== 'all') {
    where.status = status.toUpperCase();
  }

  // Search in order number, customer name, or phone
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } },
      { customerPhone: { contains: search } },
    ];
  }

  // Get orders with pagination
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            menuItem: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  // Get summary by status
  const summary = await prisma.order.groupBy({
    by: ['status'],
    where: { restaurantId },
    _count: true,
  });

  const statusSummary = summary.reduce((acc, item) => {
    acc[item.status.toLowerCase()] = item._count;
    return acc;
  }, {});

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary: statusSummary,
  };
};

const getOrderById = async (orderId, restaurantId) => {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      restaurantId,
    },
    include: {
      items: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true,
              category: {
                select: { name: true },
              },
            },
          },
        },
      },
      customer: true,
    },
  });

  return order;
};

// Create order from chatbot
const createOrder = async (sessionData, socketService) => {
  const {
    restaurantId,
    phone,
    cart,
    orderData,
  } = sessionData;

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // Get restaurant settings for delivery fee
  const settings = await prisma.restaurantSettings.findUnique({
    where: { restaurantId },
  });

  const deliveryFee = orderData.deliveryType === 'DELIVERY'
    ? parseFloat(settings?.deliveryFee || 0)
    : 0;

  const total = subtotal + deliveryFee;

  // Find or create customer
  let customer = await prisma.customer.findFirst({
    where: {
      phone,
      restaurantId,
    },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        phone,
        name: orderData.name,
        address: orderData.address,
        restaurantId,
      },
    });
  } else if (orderData.name || orderData.address) {
    customer = await prisma.customer.update({
      where: { id: customer.id },
      data: {
        name: orderData.name || customer.name,
        address: orderData.address || customer.address,
      },
    });
  }

  // Generate order number and customer code
  const orderNumber = await generateOrderNumber();
  const customerCode = await generateCustomerCode(restaurantId);

  // Check if order is suspicious
  const suspiciousCheck = await checkOrderSuspicious(cart, restaurantId);

  // Create order
  const order = await prisma.order.create({
    data: {
      orderNumber,
      customerCode,
      restaurantId,
      customerId: customer.id,
      customerName: orderData.name,
      customerPhone: phone,
      deliveryAddress: orderData.address,
      deliveryType: orderData.deliveryType || 'DELIVERY',
      paymentMethod: orderData.paymentMethod || 'CASH',
      subtotal,
      deliveryFee,
      total,
      notes: orderData.notes,
      isSuspicious: suspiciousCheck.isSuspicious,
      suspiciousReason: suspiciousCheck.isSuspicious ? suspiciousCheck.reasons.join('; ') : null,
      items: {
        create: cart.map((item) => {
          // Build notes from customization if present
          let itemNotes = null;
          if (item.customization) {
            const parts = [];
            if (item.customization.ingredients?.length > 0) {
              parts.push(`Ingrédients: ${item.customization.ingredients.join(', ')}`);
            }
            if (item.customization.sauces?.length > 0) {
              parts.push(`Sauces: ${item.customization.sauces.join(', ')}`);
            }
            if (parts.length > 0) {
              itemNotes = parts.join(' | ');
            }
          }
          return {
            menuItemId: item.itemId,
            quantity: item.quantity,
            unitPrice: item.price,
            total: item.price * item.quantity,
            notes: itemNotes,
          };
        }),
      },
    },
    include: {
      items: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true,
            },
          },
        },
      },
    },
  });

  // Notify dashboard via Socket.io
  if (socketService) {
    socketService.notifyNewOrder(restaurantId, order);
  }

  return order;
};

// Create manual order from dashboard
const createManualOrder = async (orderData, restaurantId, socketService) => {
  const {
    items,
    customerName,
    customerPhone,
    deliveryType,
    deliveryAddress,
    paymentMethod,
    isPaid,
    notes,
    orderNumber: providedOrderNumber,
  } = orderData;

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);

  // Get restaurant settings for delivery fee
  const settings = await prisma.restaurantSettings.findUnique({
    where: { restaurantId },
  });

  const deliveryFee = deliveryType === 'DELIVERY'
    ? parseFloat(settings?.deliveryFee || 0)
    : 0;

  const total = subtotal + deliveryFee;

  // Generate order number and customer code
  const orderNumber = providedOrderNumber || await generateOrderNumber();
  const customerCode = await generateCustomerCode(restaurantId);

  // Find or create customer if phone provided
  let customerId = null;
  if (customerPhone) {
    let customer = await prisma.customer.findFirst({
      where: {
        phone: customerPhone,
        restaurantId,
      },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          phone: customerPhone,
          name: customerName,
          address: deliveryAddress,
          restaurantId,
        },
      });
    }
    customerId = customer.id;
  }

  // Base order data (fields that always exist)
  // Use connect for relations instead of direct IDs
  const baseOrderData = {
    orderNumber,
    customerCode,
    restaurant: { connect: { id: restaurantId } },
    customerName,
    customerPhone,
    deliveryAddress,
    deliveryType: deliveryType || 'PICKUP',
    paymentMethod: paymentMethod || 'CASH',
    subtotal,
    deliveryFee,
    total,
    notes,
    items: {
      create: items.map((item) => ({
        menuItem: { connect: { id: item.menuItemId } },
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.unitPrice * item.quantity,
      })),
    },
  };

  // Connect customer if exists
  if (customerId) {
    baseOrderData.customer = { connect: { id: customerId } };
  }

  // Try to create with new fields first
  let order;
  try {
    order = await prisma.order.create({
      data: {
        ...baseOrderData,
        isPaid: isPaid || false,
        source: 'MANUAL',
      },
      include: {
        items: {
          include: {
            menuItem: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
        },
      },
    });
  } catch (err) {
    // Fallback: create without new fields if schema not migrated
    if (err.code === 'P2009' || err.message?.includes('Unknown argument')) {
      order = await prisma.order.create({
        data: baseOrderData,
        include: {
          items: {
            include: {
              menuItem: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                },
              },
            },
          },
        },
      });
      // Add virtual fields
      order.isPaid = isPaid || false;
      order.source = 'MANUAL';
    } else {
      throw err;
    }
  }

  // Notify dashboard via Socket.io
  if (socketService) {
    socketService.notifyNewOrder(restaurantId, order);
  }

  return order;
};

const updateStatus = async (orderId, newStatus, restaurantId, estimatedTime, socketService) => {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      restaurantId,
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  // Validate status transition
  const allowedTransitions = STATUS_TRANSITIONS[order.status];
  if (!allowedTransitions.includes(newStatus.toUpperCase())) {
    throw new AppError(`Cannot change status from ${order.status} to ${newStatus}`, 400);
  }

  // Update order
  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: newStatus.toUpperCase(),
      estimatedTime: estimatedTime || null,
    },
    include: {
      items: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true,
            },
          },
        },
      },
    },
  });

  // Send WhatsApp notification to customer
  const statusMessages = {
    ACCEPTED: `Votre commande ${order.orderNumber} a ete acceptee! Temps estime: ${estimatedTime || 30} minutes.`,
    PREPARING: `Votre commande ${order.orderNumber} est en preparation.`,
    READY: `Votre commande ${order.orderNumber} est prete!`,
    DELIVERING: `Votre commande ${order.orderNumber} est en cours de livraison.`,
    DELIVERED: `Votre commande ${order.orderNumber} a ete livree. Merci et a bientot!`,
  };

  if (statusMessages[newStatus.toUpperCase()]) {
    try {
      // Get restaurant credentials for WhatsApp
      const restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantId },
        select: { whatsappPhoneNumberId: true }
      });
      
      if (restaurant?.whatsappPhoneNumberId) {
        await sendTextMessage(order.customerPhone, statusMessages[newStatus.toUpperCase()], restaurant.whatsappPhoneNumberId);
      }
    } catch (error) {
      console.error('Failed to send WhatsApp notification:', error);
    }
  }

  // Notify dashboard
  if (socketService) {
    socketService.notifyOrderUpdated(restaurantId, updatedOrder);
  }

  return updatedOrder;
};

const updatePaymentStatus = async (orderId, isPaid, restaurantId, socketService) => {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      restaurantId,
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  // Update payment status
  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: { isPaid },
    include: {
      items: {
        include: {
          menuItem: {
            select: {
              id: true,
              name: true,
              price: true,
            },
          },
        },
      },
    },
  });

  // Notify dashboard
  if (socketService) {
    socketService.notifyOrderUpdated(restaurantId, updatedOrder);
  }

  return updatedOrder;
};

const cancelOrder = async (orderId, reason, restaurantId, socketService) => {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      restaurantId,
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.status === 'DELIVERED') {
    throw new AppError('Cannot cancel a delivered order', 400);
  }

  if (order.status === 'CANCELLED') {
    throw new AppError('Order is already cancelled', 400);
  }

  // Update order
  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: 'CANCELLED',
      cancellationReason: reason,
    },
  });

  // Send WhatsApp notification
  try {
    const message = reason
      ? `Votre commande ${order.orderNumber} a ete annulee. Raison: ${reason}`
      : `Votre commande ${order.orderNumber} a ete annulee.`;
    
    // Get restaurant credentials for WhatsApp
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { whatsappPhoneNumberId: true }
    });
    
    if (restaurant?.whatsappPhoneNumberId) {
      await sendTextMessage(order.customerPhone, message, restaurant.whatsappPhoneNumberId);
    }
  } catch (error) {
    console.error('Failed to send cancellation notification:', error);
  }

  // Notify dashboard
  if (socketService) {
    socketService.notifyOrderCancelled(restaurantId, orderId);
  }

  return updatedOrder;
};

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  createManualOrder,
  updateStatus,
  updatePaymentStatus,
  cancelOrder,
  generateOrderNumber,
  generateCustomerCode,
};
