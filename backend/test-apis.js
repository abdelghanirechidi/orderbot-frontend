// Test script pour vérifier toutes les APIs
const axios = require('axios');

const API_URL = 'http://localhost:3000/api';
let authToken = null;
let restaurantId = null;
let testCategoryId = null;
let testItemId = null;
let testOrderId = null;

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  warn: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
};

// Test authentication
async function testAuth() {
  log.info('Testing authentication...');
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email: 'test.restaurant@example.com',
      password: 'password123',
    });

    if (response.data.status === 'success' && response.data.data.token) {
      authToken = response.data.data.token;
      restaurantId = response.data.data.user.restaurantId;
      log.success(`Auth OK - Token received, Restaurant ID: ${restaurantId}`);
      return true;
    }
  } catch (error) {
    log.error(`Auth failed: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// Test create category
async function testCreateCategory() {
  log.info('Testing create category...');
  try {
    const response = await axios.post(
      `${API_URL}/menu/categories`,
      { name: 'Test Pizza' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    const category = response.data.data?.category || response.data;
    if (category && category.id) {
      testCategoryId = category.id;
      log.success(`Category created - ID: ${testCategoryId}, Name: ${category.name}`);
      return true;
    } else {
      log.error('Category created but no ID returned');
      return false;
    }
  } catch (error) {
    log.error(`Create category failed: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// Test get categories
async function testGetCategories() {
  log.info('Testing get categories...');
  try {
    const response = await axios.get(`${API_URL}/menu/categories`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const categories = response.data.data?.categories || response.data.categories || response.data;
    log.success(`Got ${categories.length} categories`);
    return true;
  } catch (error) {
    log.error(`Get categories failed: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// Test create menu item
async function testCreateMenuItem() {
  log.info('Testing create menu item...');
  try {
    const response = await axios.post(
      `${API_URL}/menu/items`,
      {
        name: 'Pizza Test',
        description: 'Une pizza de test',
        price: 12.50,
        categoryId: testCategoryId,
        isAvailable: true,
      },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    const item = response.data.data?.item || response.data;
    if (item && item.id) {
      testItemId = item.id;
      log.success(`Item created - ID: ${testItemId}, Name: ${item.name}, Price: ${item.price}€, Category: ${item.categoryId}`);
      return true;
    } else {
      log.error('Item created but no ID returned');
      return false;
    }
  } catch (error) {
    log.error(`Create item failed: ${error.response?.data?.message || error.message}`);
    console.log('Response data:', error.response?.data);
    return false;
  }
}

// Test get menu items
async function testGetMenuItems() {
  log.info('Testing get menu items...');
  try {
    const response = await axios.get(`${API_URL}/menu/items`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const items = response.data.data?.items || response.data.items || response.data;
    log.success(`Got ${items.length} items`);
    if (items.length > 0) {
      const item = items[0];
      log.info(`First item: ${item.name} - ${item.price}€ (Category ID: ${item.categoryId})`);
    }
    return true;
  } catch (error) {
    log.error(`Get items failed: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// Test create manual order
async function testCreateManualOrder() {
  log.info('Testing create manual order...');
  try {
    const response = await axios.post(
      `${API_URL}/orders/manual`,
      {
        customerName: 'Client Test',
        customerPhone: '+33612345678',
        deliveryType: 'PICKUP',
        items: [
          {
            menuItemId: testItemId,
            quantity: 2,
            price: 12.50,
          },
        ],
        notes: 'Commande de test',
      },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    const order = response.data.data?.order || response.data;
    if (order && order.id) {
      testOrderId = order.id;
      log.success(`Order created:`);
      log.info(`  - ID: ${order.id}`);
      log.info(`  - Order Number: ${order.orderNumber}`);
      log.info(`  - Customer Code: ${order.customerCode}`);
      log.info(`  - Total: ${order.total}€`);
      log.info(`  - Status: ${order.status}`);

      // Vérifications
      if (!order.orderNumber || !order.orderNumber.startsWith('CMD')) {
        log.warn(`Order number format incorrect: ${order.orderNumber} (should start with CMD)`);
      }
      if (!order.customerCode || order.customerCode.length !== 3) {
        log.warn(`Customer code format incorrect: ${order.customerCode} (should be 3 digits)`);
      }

      return true;
    } else {
      log.error('Order created but no ID returned');
      return false;
    }
  } catch (error) {
    log.error(`Create order failed: ${error.response?.data?.message || error.message}`);
    console.log('Response data:', error.response?.data);
    return false;
  }
}

// Test get orders
async function testGetOrders() {
  log.info('Testing get orders...');
  try {
    const response = await axios.get(`${API_URL}/orders`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const orders = response.data.data?.orders || response.data.orders || response.data;
    log.success(`Got ${orders.length} orders`);
    if (orders.length > 0) {
      const order = orders[0];
      log.info(`Latest order: ${order.orderNumber} - Code: ${order.customerCode} - ${order.total}€`);
    }
    return true;
  } catch (error) {
    log.error(`Get orders failed: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// Test update order status
async function testUpdateOrderStatus() {
  log.info('Testing update order status...');
  try {
    const response = await axios.patch(
      `${API_URL}/orders/${testOrderId}/status`,
      { status: 'ACCEPTED' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    const order = response.data.data?.order || response.data;
    if (order && order.status === 'ACCEPTED') {
      log.success(`Order status updated to ACCEPTED`);
      return true;
    }
    return false;
  } catch (error) {
    log.error(`Update status failed: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// Run all tests
async function runTests() {
  console.log('\n🧪 Starting API tests...\n');

  const tests = [
    { name: 'Authentication', fn: testAuth },
    { name: 'Create Category', fn: testCreateCategory },
    { name: 'Get Categories', fn: testGetCategories },
    { name: 'Create Menu Item', fn: testCreateMenuItem },
    { name: 'Get Menu Items', fn: testGetMenuItems },
    { name: 'Create Manual Order', fn: testCreateManualOrder },
    { name: 'Get Orders', fn: testGetOrders },
    { name: 'Update Order Status', fn: testUpdateOrderStatus },
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      const result = await test.fn();
      if (result) {
        passed++;
      } else {
        failed++;
      }
    } catch (error) {
      log.error(`Test "${test.name}" threw error: ${error.message}`);
      failed++;
    }
    console.log(''); // Empty line between tests
  }

  console.log('═'.repeat(50));
  console.log(`\n📊 Test Results: ${colors.green}${passed} passed${colors.reset}, ${colors.red}${failed} failed${colors.reset}\n`);

  if (failed === 0) {
    log.success('All tests passed! ✨');
  } else {
    log.warn('Some tests failed. Check the logs above for details.');
  }
}

// Run
runTests().catch(console.error);
