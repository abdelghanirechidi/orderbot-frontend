const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Nettoyage de la base de données...');

  // Supprimer toutes les données dans l'ordre (respecter les foreign keys)
  await prisma.orderItemOption.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.menuItemOptionGroup.deleteMany();
  await prisma.option.deleteMany();
  await prisma.optionGroup.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.category.deleteMany();
  await prisma.restaurantSettings.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.user.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.systemLog.deleteMany();

  console.log('✅ Base de données nettoyée');

  // Récupérer le plan PRO
  let proPlan = await prisma.subscriptionPlan.findUnique({
    where: { code: 'PRO' },
  });

  if (!proPlan) {
    console.log('📋 Création des plans d\'abonnement...');
    await prisma.subscriptionPlan.createMany({
      data: [
        {
          code: 'BASIC',
          name: 'Basique',
          price: 39,
          description: 'Plan de base pour démarrer',
          features: JSON.stringify(['orders', 'menu', 'stats']),
          maxOrders: 100,
          maxMenuItems: 50,
        },
        {
          code: 'PRO',
          name: 'Pro',
          price: 89,
          description: 'Plan professionnel avec WhatsApp',
          features: JSON.stringify(['orders', 'menu', 'stats', 'whatsapp', 'advanced_stats']),
          maxOrders: null,
          maxMenuItems: null,
        },
        {
          code: 'ULTRA',
          name: 'Ultra',
          price: 179,
          description: 'Plan premium avec support dédié',
          features: JSON.stringify(['orders', 'menu', 'stats', 'whatsapp', 'advanced_stats', 'priority_support', 'api_access']),
          maxOrders: null,
          maxMenuItems: null,
        },
      ],
    });
    proPlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'PRO' } });
  }

  const hashedPassword = await bcrypt.hash('Test1234!', 10);

  // ==========================================
  // RESTAURANT 1 - Pizzeria Bella Italia
  // ==========================================
  console.log('🍕 Création du Restaurant 1...');

  const restaurant1 = await prisma.restaurant.create({
    data: {
      name: 'Restaurant 1 - Pizzeria Bella Italia',
      phone: '+33 1 23 45 67 89',
      whatsappNumber: '+33 6 12 34 56 78',
      address: '15 rue de la Paix, 75001 Paris',
      email: 'contact@bellaItalia.fr',
      whatsappPhoneNumberId: '912454648621495',
      whatsappBusinessAccountId: '1396486948007360',
    },
  });

  // User pour Restaurant 1
  await prisma.user.create({
    data: {
      email: 'restaurant1@test.com',
      password: hashedPassword,
      firstName: 'Marco',
      lastName: 'Rossi',
      role: 'admin',
      restaurantId: restaurant1.id,
    },
  });

  // Subscription PRO pour Restaurant 1
  await prisma.subscription.create({
    data: {
      status: 'ACTIVE',
      restaurantId: restaurant1.id,
      planId: proPlan.id,
    },
  });

  // Settings pour Restaurant 1
  await prisma.restaurantSettings.create({
    data: {
      restaurantId: restaurant1.id,
      deliveryEnabled: true,
      pickupEnabled: true,
      dineInEnabled: true,
      deliveryFee: 3.50,
      minimumOrder: 15,
    },
  });

  // Categories pour Restaurant 1
  const cat1Pizzas = await prisma.category.create({
    data: {
      name: 'Pizzas',
      description: 'Nos pizzas traditionnelles italiennes',
      displayOrder: 1,
      restaurantId: restaurant1.id,
    },
  });

  const cat1Pates = await prisma.category.create({
    data: {
      name: 'Pâtes',
      description: 'Pâtes fraîches maison',
      displayOrder: 2,
      restaurantId: restaurant1.id,
    },
  });

  const cat1Boissons = await prisma.category.create({
    data: {
      name: 'Boissons',
      displayOrder: 3,
      restaurantId: restaurant1.id,
    },
  });

  const cat1Desserts = await prisma.category.create({
    data: {
      name: 'Desserts',
      displayOrder: 4,
      restaurantId: restaurant1.id,
    },
  });

  // Option Groups pour les pizzas composables (Restaurant 1)
  const og1Taille = await prisma.optionGroup.create({
    data: {
      name: 'Taille',
      displayOrder: 1,
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      restaurantId: restaurant1.id,
    },
  });

  const og1Supplements = await prisma.optionGroup.create({
    data: {
      name: 'Suppléments',
      displayOrder: 2,
      isRequired: false,
      minSelections: 0,
      maxSelections: 5,
      restaurantId: restaurant1.id,
    },
  });

  // Options pour taille
  await prisma.option.createMany({
    data: [
      { name: 'Petite (26cm)', priceExtra: 0, isDefault: true, optionGroupId: og1Taille.id },
      { name: 'Moyenne (30cm)', priceExtra: 3, optionGroupId: og1Taille.id },
      { name: 'Grande (36cm)', priceExtra: 6, optionGroupId: og1Taille.id },
    ],
  });

  // Options pour suppléments
  await prisma.option.createMany({
    data: [
      { name: 'Double fromage', priceExtra: 2, optionGroupId: og1Supplements.id },
      { name: 'Jambon', priceExtra: 1.5, optionGroupId: og1Supplements.id },
      { name: 'Champignons', priceExtra: 1, optionGroupId: og1Supplements.id },
      { name: 'Olives', priceExtra: 1, optionGroupId: og1Supplements.id },
      { name: 'Anchois', priceExtra: 2, optionGroupId: og1Supplements.id },
    ],
  });

  // Pizzas (composables)
  const pizza1 = await prisma.menuItem.create({
    data: {
      name: 'Pizza Margherita',
      description: 'Tomate, mozzarella, basilic frais',
      price: 10.50,
      isComposable: true,
      restaurantId: restaurant1.id,
      categoryId: cat1Pizzas.id,
    },
  });

  await prisma.menuItemOptionGroup.createMany({
    data: [
      { menuItemId: pizza1.id, optionGroupId: og1Taille.id, displayOrder: 1 },
      { menuItemId: pizza1.id, optionGroupId: og1Supplements.id, displayOrder: 2 },
    ],
  });

  const pizza2 = await prisma.menuItem.create({
    data: {
      name: 'Pizza 4 Fromages',
      description: 'Mozzarella, gorgonzola, parmesan, chèvre',
      price: 13.50,
      isComposable: true,
      restaurantId: restaurant1.id,
      categoryId: cat1Pizzas.id,
    },
  });

  await prisma.menuItemOptionGroup.createMany({
    data: [
      { menuItemId: pizza2.id, optionGroupId: og1Taille.id, displayOrder: 1 },
      { menuItemId: pizza2.id, optionGroupId: og1Supplements.id, displayOrder: 2 },
    ],
  });

  const pizza3 = await prisma.menuItem.create({
    data: {
      name: 'Pizza Napolitaine',
      description: 'Tomate, anchois, câpres, olives',
      price: 12.00,
      isComposable: true,
      restaurantId: restaurant1.id,
      categoryId: cat1Pizzas.id,
    },
  });

  await prisma.menuItemOptionGroup.createMany({
    data: [
      { menuItemId: pizza3.id, optionGroupId: og1Taille.id, displayOrder: 1 },
      { menuItemId: pizza3.id, optionGroupId: og1Supplements.id, displayOrder: 2 },
    ],
  });

  // Pâtes (non composables)
  await prisma.menuItem.createMany({
    data: [
      { name: 'Spaghetti Carbonara', description: 'Crème, lardons, parmesan', price: 12.50, restaurantId: restaurant1.id, categoryId: cat1Pates.id },
      { name: 'Penne Arrabiata', description: 'Sauce tomate épicée', price: 10.50, restaurantId: restaurant1.id, categoryId: cat1Pates.id },
      { name: 'Lasagnes Bolognaise', description: 'Bœuf haché, béchamel, parmesan', price: 14.00, restaurantId: restaurant1.id, categoryId: cat1Pates.id },
    ],
  });

  // Boissons
  await prisma.menuItem.createMany({
    data: [
      { name: 'Coca-Cola 33cl', price: 2.50, restaurantId: restaurant1.id, categoryId: cat1Boissons.id },
      { name: 'Eau minérale 50cl', price: 1.50, restaurantId: restaurant1.id, categoryId: cat1Boissons.id },
      { name: 'Limonade maison', price: 3.00, restaurantId: restaurant1.id, categoryId: cat1Boissons.id },
    ],
  });

  // Desserts
  await prisma.menuItem.createMany({
    data: [
      { name: 'Tiramisu', description: 'Mascarpone, café, cacao', price: 6.50, restaurantId: restaurant1.id, categoryId: cat1Desserts.id },
      { name: 'Panna Cotta', description: 'Coulis de fruits rouges', price: 5.50, restaurantId: restaurant1.id, categoryId: cat1Desserts.id },
    ],
  });

  console.log('✅ Restaurant 1 créé avec menu complet');

  // ==========================================
  // RESTAURANT 2 - Le Kebab du Coin
  // ==========================================
  console.log('🥙 Création du Restaurant 2...');

  const restaurant2 = await prisma.restaurant.create({
    data: {
      name: 'Restaurant 2 - Le Kebab du Coin',
      phone: '+33 1 98 76 54 32',
      whatsappNumber: '+33 6 98 76 54 32',
      address: '42 avenue des Champs, 75008 Paris',
      email: 'contact@kebabducoin.fr',
      whatsappPhoneNumberId: '969238206272409',
      whatsappBusinessAccountId: '864422512847701',
    },
  });

  // User pour Restaurant 2
  await prisma.user.create({
    data: {
      email: 'restaurant2@test.com',
      password: hashedPassword,
      firstName: 'Ahmed',
      lastName: 'Kebabi',
      role: 'admin',
      restaurantId: restaurant2.id,
    },
  });

  // Subscription PRO pour Restaurant 2
  await prisma.subscription.create({
    data: {
      status: 'ACTIVE',
      restaurantId: restaurant2.id,
      planId: proPlan.id,
    },
  });

  // Settings pour Restaurant 2
  await prisma.restaurantSettings.create({
    data: {
      restaurantId: restaurant2.id,
      deliveryEnabled: true,
      pickupEnabled: true,
      dineInEnabled: false,
      deliveryFee: 2.00,
      minimumOrder: 10,
    },
  });

  // Categories pour Restaurant 2
  const cat2Kebabs = await prisma.category.create({
    data: {
      name: 'Kebabs',
      description: 'Nos kebabs maison',
      displayOrder: 1,
      restaurantId: restaurant2.id,
    },
  });

  const cat2Sandwichs = await prisma.category.create({
    data: {
      name: 'Sandwichs',
      displayOrder: 2,
      restaurantId: restaurant2.id,
    },
  });

  const cat2Assiettes = await prisma.category.create({
    data: {
      name: 'Assiettes',
      displayOrder: 3,
      restaurantId: restaurant2.id,
    },
  });

  const cat2Boissons = await prisma.category.create({
    data: {
      name: 'Boissons',
      displayOrder: 4,
      restaurantId: restaurant2.id,
    },
  });

  // Option Groups pour les kebabs composables (Restaurant 2)
  const og2Viande = await prisma.optionGroup.create({
    data: {
      name: 'Viande',
      displayOrder: 1,
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      restaurantId: restaurant2.id,
    },
  });

  const og2Ingredients = await prisma.optionGroup.create({
    data: {
      name: 'Ingrédients',
      displayOrder: 2,
      isRequired: false,
      minSelections: 0,
      maxSelections: 10,
      restaurantId: restaurant2.id,
    },
  });

  const og2Sauces = await prisma.optionGroup.create({
    data: {
      name: 'Sauces',
      displayOrder: 3,
      isRequired: false,
      minSelections: 0,
      maxSelections: 3,
      restaurantId: restaurant2.id,
    },
  });

  // Options pour viande
  await prisma.option.createMany({
    data: [
      { name: 'Poulet', priceExtra: 0, isDefault: true, optionGroupId: og2Viande.id },
      { name: 'Bœuf', priceExtra: 1, optionGroupId: og2Viande.id },
      { name: 'Mixte (Poulet + Bœuf)', priceExtra: 1.5, optionGroupId: og2Viande.id },
    ],
  });

  // Options pour ingrédients
  await prisma.option.createMany({
    data: [
      { name: 'Salade', priceExtra: 0, isDefault: true, optionGroupId: og2Ingredients.id },
      { name: 'Tomates', priceExtra: 0, isDefault: true, optionGroupId: og2Ingredients.id },
      { name: 'Oignons', priceExtra: 0, isDefault: true, optionGroupId: og2Ingredients.id },
      { name: 'Frites', priceExtra: 0, isDefault: true, optionGroupId: og2Ingredients.id },
      { name: 'Fromage', priceExtra: 1, optionGroupId: og2Ingredients.id },
      { name: 'Œuf', priceExtra: 1, optionGroupId: og2Ingredients.id },
    ],
  });

  // Options pour sauces
  await prisma.option.createMany({
    data: [
      { name: 'Sauce Blanche', priceExtra: 0, isDefault: true, optionGroupId: og2Sauces.id },
      { name: 'Sauce Samouraï', priceExtra: 0, optionGroupId: og2Sauces.id },
      { name: 'Sauce Harissa', priceExtra: 0, optionGroupId: og2Sauces.id },
      { name: 'Sauce Algérienne', priceExtra: 0, optionGroupId: og2Sauces.id },
      { name: 'Ketchup', priceExtra: 0, optionGroupId: og2Sauces.id },
      { name: 'Mayonnaise', priceExtra: 0, optionGroupId: og2Sauces.id },
    ],
  });

  // Kebabs (composables)
  const kebab1 = await prisma.menuItem.create({
    data: {
      name: 'Kebab Classique',
      description: 'Pain pita, viande, salade, sauces',
      price: 7.50,
      isComposable: true,
      restaurantId: restaurant2.id,
      categoryId: cat2Kebabs.id,
    },
  });

  await prisma.menuItemOptionGroup.createMany({
    data: [
      { menuItemId: kebab1.id, optionGroupId: og2Viande.id, displayOrder: 1 },
      { menuItemId: kebab1.id, optionGroupId: og2Ingredients.id, displayOrder: 2 },
      { menuItemId: kebab1.id, optionGroupId: og2Sauces.id, displayOrder: 3 },
    ],
  });

  const kebab2 = await prisma.menuItem.create({
    data: {
      name: 'Kebab XL',
      description: 'Double portion de viande',
      price: 10.00,
      isComposable: true,
      restaurantId: restaurant2.id,
      categoryId: cat2Kebabs.id,
    },
  });

  await prisma.menuItemOptionGroup.createMany({
    data: [
      { menuItemId: kebab2.id, optionGroupId: og2Viande.id, displayOrder: 1 },
      { menuItemId: kebab2.id, optionGroupId: og2Ingredients.id, displayOrder: 2 },
      { menuItemId: kebab2.id, optionGroupId: og2Sauces.id, displayOrder: 3 },
    ],
  });

  const kebab3 = await prisma.menuItem.create({
    data: {
      name: 'Durum (Galette)',
      description: 'Kebab en galette roulée',
      price: 8.50,
      isComposable: true,
      restaurantId: restaurant2.id,
      categoryId: cat2Kebabs.id,
    },
  });

  await prisma.menuItemOptionGroup.createMany({
    data: [
      { menuItemId: kebab3.id, optionGroupId: og2Viande.id, displayOrder: 1 },
      { menuItemId: kebab3.id, optionGroupId: og2Ingredients.id, displayOrder: 2 },
      { menuItemId: kebab3.id, optionGroupId: og2Sauces.id, displayOrder: 3 },
    ],
  });

  // Sandwichs (non composables)
  await prisma.menuItem.createMany({
    data: [
      { name: 'Sandwich Merguez', description: 'Pain, merguez, frites, sauce', price: 6.50, restaurantId: restaurant2.id, categoryId: cat2Sandwichs.id },
      { name: 'Sandwich Escalope', description: 'Pain, escalope panée, crudités', price: 7.00, restaurantId: restaurant2.id, categoryId: cat2Sandwichs.id },
      { name: 'Tacos L', description: 'Viande, fromage, frites, sauce', price: 8.00, restaurantId: restaurant2.id, categoryId: cat2Sandwichs.id },
      { name: 'Tacos XL', description: 'Double viande, fromage, frites, sauce', price: 10.50, restaurantId: restaurant2.id, categoryId: cat2Sandwichs.id },
    ],
  });

  // Assiettes
  await prisma.menuItem.createMany({
    data: [
      { name: 'Assiette Kebab', description: 'Viande kebab, frites, salade, sauces', price: 11.00, restaurantId: restaurant2.id, categoryId: cat2Assiettes.id },
      { name: 'Assiette Mixte', description: 'Poulet + Bœuf, frites, salade', price: 13.00, restaurantId: restaurant2.id, categoryId: cat2Assiettes.id },
    ],
  });

  // Boissons
  await prisma.menuItem.createMany({
    data: [
      { name: 'Coca-Cola 33cl', price: 2.00, restaurantId: restaurant2.id, categoryId: cat2Boissons.id },
      { name: 'Fanta 33cl', price: 2.00, restaurantId: restaurant2.id, categoryId: cat2Boissons.id },
      { name: 'Eau 50cl', price: 1.00, restaurantId: restaurant2.id, categoryId: cat2Boissons.id },
      { name: 'Ayran', price: 2.50, restaurantId: restaurant2.id, categoryId: cat2Boissons.id },
    ],
  });

  console.log('✅ Restaurant 2 créé avec menu complet');

  console.log('\n========================================');
  console.log('🎉 SETUP TERMINÉ !');
  console.log('========================================\n');
  console.log('📝 IDENTIFIANTS DE CONNEXION :\n');
  console.log('RESTAURANT 1 - Pizzeria Bella Italia:');
  console.log('   Email: restaurant1@test.com');
  console.log('   Mot de passe: Test1234!');
  console.log('   Plan: PRO');
  console.log('   Phone Number ID: 912454648621495');
  console.log('   Business Account ID: 1396486948007360\n');
  console.log('RESTAURANT 2 - Le Kebab du Coin:');
  console.log('   Email: restaurant2@test.com');
  console.log('   Mot de passe: Test1234!');
  console.log('   Plan: PRO');
  console.log('   Phone Number ID: 969238206272409');
  console.log('   Business Account ID: 864422512847701\n');
  console.log('========================================');
}

main()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
