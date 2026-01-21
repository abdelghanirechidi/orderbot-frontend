const Joi = require('joi');
const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Validation schemas
const itemSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(500).allow(''),
  price: Joi.number().positive().required(),
  categoryId: Joi.string().uuid().required(),
  imageUrl: Joi.string().allow(''), // Allow base64 data URLs or empty string
  isAvailable: Joi.boolean().default(true),
  displayOrder: Joi.number().integer().min(0).default(0),
  // For composable products - these will be stored when schema is migrated
  isComposable: Joi.boolean().default(false),
  ingredients: Joi.array().items(Joi.string()).default([]),
  sauces: Joi.array().items(Joi.string()).default([]),
});

const categorySchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  description: Joi.string().max(200),
  displayOrder: Joi.number().integer().min(0).default(0),
  isActive: Joi.boolean().default(true),
});

// Items
const getItems = async (restaurantId, categoryId = null) => {
  const where = { restaurantId };

  if (categoryId) {
    where.categoryId = categoryId;
  }

  const items = await prisma.menuItem.findMany({
    where,
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: [
      { category: { displayOrder: 'asc' } },
      { displayOrder: 'asc' },
      { name: 'asc' },
    ],
  });

  // Parse JSON fields for all items
  return items.map(parseItemJsonFields);
};

const createItem = async (data, restaurantId) => {
  const { error, value } = itemSchema.validate(data);
  if (error) {
    throw new AppError(error.details[0].message, 400);
  }

  // Verify category belongs to restaurant
  const category = await prisma.category.findFirst({
    where: {
      id: value.categoryId,
      restaurantId,
    },
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  // Prepare data for database - only use fields that exist in current schema
  const dbData = {
    name: value.name,
    description: value.description || null,
    price: value.price,
    categoryId: value.categoryId,
    imageUrl: value.imageUrl || null,
    isAvailable: value.isAvailable,
    displayOrder: value.displayOrder || 0,
    restaurantId,
  };

  // Try to add new fields if they exist in the schema (after migration)
  // These fields will be ignored if schema hasn't been migrated yet
  try {
    const item = await prisma.menuItem.create({
      data: {
        ...dbData,
        isComposable: value.isComposable || false,
        ingredients: value.isComposable ? JSON.stringify(value.ingredients || []) : null,
        sauces: value.isComposable ? JSON.stringify(value.sauces || []) : null,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
    return parseItemJsonFields(item);
  } catch (err) {
    // Fallback: create without new fields if schema not migrated
    if (err.code === 'P2009' || err.message?.includes('Unknown argument')) {
      const item = await prisma.menuItem.create({
        data: dbData,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
      return { ...item, isComposable: false, ingredients: [], sauces: [] };
    }
    throw err;
  }
};

// Helper to parse JSON fields in menu item (handles both migrated and non-migrated schemas)
const parseItemJsonFields = (item) => {
  if (!item) return item;

  const result = { ...item };

  // Parse ingredients if it's a JSON string
  if (typeof item.ingredients === 'string') {
    try {
      result.ingredients = JSON.parse(item.ingredients);
    } catch {
      result.ingredients = [];
    }
  } else {
    result.ingredients = item.ingredients || [];
  }

  // Parse sauces if it's a JSON string
  if (typeof item.sauces === 'string') {
    try {
      result.sauces = JSON.parse(item.sauces);
    } catch {
      result.sauces = [];
    }
  } else {
    result.sauces = item.sauces || [];
  }

  // Ensure isComposable exists
  result.isComposable = item.isComposable || false;

  return result;
};

const updateItem = async (itemId, data, restaurantId) => {
  // Check item exists and belongs to restaurant
  const existingItem = await prisma.menuItem.findFirst({
    where: {
      id: itemId,
      restaurantId,
    },
  });

  if (!existingItem) {
    throw new AppError('Item not found', 404);
  }

  // If changing category, verify new category belongs to restaurant
  if (data.categoryId && data.categoryId !== existingItem.categoryId) {
    const category = await prisma.category.findFirst({
      where: {
        id: data.categoryId,
        restaurantId,
      },
    });

    if (!category) {
      throw new AppError('Category not found', 404);
    }
  }

  // Prepare base update data (fields that always exist)
  const baseUpdateData = {};
  if (data.name !== undefined) baseUpdateData.name = data.name;
  if (data.description !== undefined) baseUpdateData.description = data.description;
  if (data.price !== undefined) baseUpdateData.price = data.price;
  if (data.categoryId !== undefined) baseUpdateData.categoryId = data.categoryId;
  if (data.imageUrl !== undefined) baseUpdateData.imageUrl = data.imageUrl;
  if (data.isAvailable !== undefined) baseUpdateData.isAvailable = data.isAvailable;
  if (data.displayOrder !== undefined) baseUpdateData.displayOrder = data.displayOrder;

  // Try with new fields first
  try {
    const extendedUpdateData = { ...baseUpdateData };
    if (data.isComposable !== undefined) extendedUpdateData.isComposable = data.isComposable;
    if (data.ingredients !== undefined) extendedUpdateData.ingredients = JSON.stringify(data.ingredients || []);
    if (data.sauces !== undefined) extendedUpdateData.sauces = JSON.stringify(data.sauces || []);

    const item = await prisma.menuItem.update({
      where: { id: itemId },
      data: extendedUpdateData,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
    return parseItemJsonFields(item);
  } catch (err) {
    // Fallback: update without new fields if schema not migrated
    if (err.code === 'P2009' || err.message?.includes('Unknown argument')) {
      const item = await prisma.menuItem.update({
        where: { id: itemId },
        data: baseUpdateData,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
      return { ...item, isComposable: false, ingredients: [], sauces: [] };
    }
    throw err;
  }
};

const toggleAvailability = async (itemId, restaurantId) => {
  const existingItem = await prisma.menuItem.findFirst({
    where: {
      id: itemId,
      restaurantId,
    },
  });

  if (!existingItem) {
    throw new AppError('Item not found', 404);
  }

  const item = await prisma.menuItem.update({
    where: { id: itemId },
    data: {
      isAvailable: !existingItem.isAvailable,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return item;
};

const deleteItem = async (itemId, restaurantId) => {
  const existingItem = await prisma.menuItem.findFirst({
    where: {
      id: itemId,
      restaurantId,
    },
  });

  if (!existingItem) {
    throw new AppError('Item not found', 404);
  }

  await prisma.menuItem.delete({
    where: { id: itemId },
  });
};

// Categories
const getCategories = async (restaurantId) => {
  const categories = await prisma.category.findMany({
    where: { restaurantId },
    include: {
      _count: {
        select: { menuItems: true },
      },
    },
    orderBy: [
      { displayOrder: 'asc' },
      { name: 'asc' },
    ],
  });

  return categories.map((cat) => ({
    ...cat,
    itemCount: cat._count.menuItems,
    _count: undefined,
  }));
};

const createCategory = async (data, restaurantId) => {
  const { error, value } = categorySchema.validate(data);
  if (error) {
    throw new AppError(error.details[0].message, 400);
  }

  const category = await prisma.category.create({
    data: {
      ...value,
      restaurantId,
    },
  });

  return category;
};

const updateCategory = async (categoryId, data, restaurantId) => {
  const existingCategory = await prisma.category.findFirst({
    where: {
      id: categoryId,
      restaurantId,
    },
  });

  if (!existingCategory) {
    throw new AppError('Category not found', 404);
  }

  const category = await prisma.category.update({
    where: { id: categoryId },
    data,
  });

  return category;
};

const deleteCategory = async (categoryId, restaurantId) => {
  const existingCategory = await prisma.category.findFirst({
    where: {
      id: categoryId,
      restaurantId,
    },
    include: {
      _count: {
        select: { menuItems: true },
      },
    },
  });

  if (!existingCategory) {
    throw new AppError('Category not found', 404);
  }

  if (existingCategory._count.menuItems > 0) {
    throw new AppError('Cannot delete category with items. Move or delete items first.', 400);
  }

  await prisma.category.delete({
    where: { id: categoryId },
  });
};

// Category emojis mapping
const categoryEmojis = {
  pizza: '🍕',
  burger: '🍔',
  sandwich: '🥪',
  salade: '🥗',
  dessert: '🍰',
  boisson: '🥤',
  entree: '🥗',
  plat: '🍽️',
  accompagnement: '🍟',
  default: '📌',
};

const getCategoryEmoji = (categoryName) => {
  const name = categoryName.toLowerCase();
  for (const [key, emoji] of Object.entries(categoryEmojis)) {
    if (name.includes(key)) return emoji;
  }
  return categoryEmojis.default;
};

// Capitalize first letter
const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

// Get formatted menu for WhatsApp (text-based - legacy)
const getFormattedMenu = async (restaurantId) => {
  const categories = await prisma.category.findMany({
    where: {
      restaurantId,
      isActive: true,
    },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
    orderBy: { displayOrder: 'asc' },
  });

  let menuText = '🍽️ *NOTRE CARTE*\n';
  menuText += '━━━━━━━━━━━━━━━━━━\n\n';

  let itemNumber = 1;
  const itemMap = {};

  for (const category of categories) {
    if (category.menuItems.length === 0) continue;

    const emoji = getCategoryEmoji(category.name);
    menuText += `${emoji} *${category.name.toUpperCase()}*\n`;

    for (const item of category.menuItems) {
      const parsedItem = parseItemJsonFields(item);
      const price = parseFloat(parsedItem.price).toFixed(2);
      const itemName = capitalize(parsedItem.name);

      // Add chef hat emoji for composable items
      const composableIndicator = parsedItem.isComposable ? ' 👨‍🍳' : '';
      menuText += `   *${itemNumber}.* ${itemName}${composableIndicator} — _${price}€_\n`;

      if (parsedItem.description) {
        menuText += `        ${parsedItem.description}\n`;
      }

      // Add ingredients/sauces info for composable items
      if (parsedItem.isComposable && (parsedItem.ingredients?.length > 0 || parsedItem.sauces?.length > 0)) {
        menuText += `        _Personnalisable: `;
        if (parsedItem.ingredients?.length > 0) {
          menuText += `${parsedItem.ingredients.length} ingrédients`;
        }
        if (parsedItem.sauces?.length > 0) {
          if (parsedItem.ingredients?.length > 0) menuText += `, `;
          menuText += `${parsedItem.sauces.length} sauces`;
        }
        menuText += `_\n`;
      }

      itemMap[itemNumber] = parsedItem;
      itemNumber++;
    }

    menuText += '\n';
  }

  menuText += '━━━━━━━━━━━━━━━━━━\n';
  menuText += '🛒 *POUR COMMANDER*\n\n';
  menuText += '📝 Envoyez les numéros des articles\n';
  menuText += '   Ex: *1, 3, 5* ou *2x2, 1x3*\n\n';
  menuText += '✅ Tapez *valider* quand vous avez fini\n';
  menuText += '❌ Tapez *annuler* pour tout annuler';

  return { menuText, itemMap };
};

// Get menu formatted as WhatsApp List Message sections
const getMenuListSections = async (restaurantId) => {
  const categories = await prisma.category.findMany({
    where: {
      restaurantId,
      isActive: true,
    },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
    orderBy: { displayOrder: 'asc' },
  });

  const sections = [];
  const itemMap = {};
  let itemNumber = 1;

  for (const category of categories) {
    if (category.menuItems.length === 0) continue;

    const emoji = getCategoryEmoji(category.name);
    const rows = [];

    for (const item of category.menuItems) {
      const parsedItem = parseItemJsonFields(item);
      const price = parseFloat(parsedItem.price).toFixed(2);
      const itemName = capitalize(parsedItem.name);

      // WhatsApp List Message row limits:
      // - title: max 24 chars
      // - description: max 72 chars
      const composableIndicator = parsedItem.isComposable ? '👨‍🍳 ' : '';
      const title = `${composableIndicator}${itemName}`.substring(0, 24);

      let description = `${price}€`;
      if (parsedItem.description && parsedItem.description.length > 0) {
        const desc = parsedItem.description.substring(0, 65);
        description = `${desc} - ${price}€`.substring(0, 72);
      }

      rows.push({
        id: `item_${itemNumber}`,
        title,
        description,
      });

      itemMap[itemNumber] = parsedItem;
      itemNumber++;
    }

    // WhatsApp allows max 10 rows per section
    if (rows.length > 10) {
      // Split into multiple sections if needed
      let sectionIndex = 1;
      for (let i = 0; i < rows.length; i += 10) {
        const chunk = rows.slice(i, i + 10);
        const sectionTitle = rows.length > 10
          ? `${emoji} ${category.name} (${sectionIndex})`.substring(0, 24)
          : `${emoji} ${category.name}`.substring(0, 24);

        sections.push({
          title: sectionTitle,
          rows: chunk,
        });
        sectionIndex++;
      }
    } else {
      sections.push({
        title: `${emoji} ${category.name}`.substring(0, 24),
        rows,
      });
    }
  }

  // WhatsApp allows max 10 sections - truncate if needed
  const truncatedSections = sections.slice(0, 10);

  return { sections: truncatedSections, itemMap };
};

// Get menu formatted as WhatsApp Product List sections (with images)
const getMenuProductSections = async (restaurantId) => {
  const categories = await prisma.category.findMany({
    where: {
      restaurantId,
      isActive: true,
    },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
    orderBy: { displayOrder: 'asc' },
  });

  const sections = [];
  const itemMap = {};
  let itemNumber = 1;

  for (const category of categories) {
    if (category.menuItems.length === 0) continue;

    const emoji = getCategoryEmoji(category.name);
    const productRetailerIds = [];

    for (const item of category.menuItems) {
      const parsedItem = parseItemJsonFields(item);

      // Use menu item ID as product_retailer_id
      productRetailerIds.push(parsedItem.id);

      // Keep track of item mapping for order processing
      itemMap[parsedItem.id] = {
        id: parsedItem.id,
        name: parsedItem.name,
        price: parseFloat(parsedItem.price),
        isComposable: parsedItem.isComposable || false,
        ingredients: parsedItem.ingredients || [],
        sauces: parsedItem.sauces || [],
        itemNumber: itemNumber,
      };
      itemNumber++;
    }

    // WhatsApp allows max 30 products per section
    if (productRetailerIds.length > 30) {
      // Split into multiple sections
      let sectionIndex = 1;
      for (let i = 0; i < productRetailerIds.length; i += 30) {
        const chunk = productRetailerIds.slice(i, i + 30);
        const sectionTitle = productRetailerIds.length > 30
          ? `${emoji} ${category.name} (${sectionIndex})`.substring(0, 24)
          : `${emoji} ${category.name}`.substring(0, 24);

        sections.push({
          title: sectionTitle,
          product_items: chunk.map(id => ({ product_retailer_id: id })),
        });
        sectionIndex++;
      }
    } else {
      sections.push({
        title: `${emoji} ${category.name}`.substring(0, 24),
        product_items: productRetailerIds.map(id => ({ product_retailer_id: id })),
      });
    }
  }

  // WhatsApp allows max 10 sections
  const truncatedSections = sections.slice(0, 10);

  return { sections: truncatedSections, itemMap };
};

module.exports = {
  getItems,
  createItem,
  updateItem,
  toggleAvailability,
  deleteItem,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getFormattedMenu,
  getMenuListSections,
  getMenuProductSections,
};
