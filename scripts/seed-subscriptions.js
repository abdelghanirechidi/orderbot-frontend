const prisma = require('../src/config/database');
const { PLAN_FEATURES, PLAN_LIMITS } = require('../src/services/subscriptionService');
const bcrypt = require('bcrypt');

async function seedSubscriptions() {
  try {
    console.log('🚀 Seeding subscription plans...\n');

    // Créer les plans d'abonnement
    const plans = [
      {
        code: 'BASIC',
        name: 'Basique',
        price: 39,
        description: 'Idéal pour démarrer la digitalisation de votre restaurant',
        features: JSON.stringify(PLAN_FEATURES.BASIC),
        maxOrders: PLAN_LIMITS.BASIC.maxOrders,
        maxMenuItems: PLAN_LIMITS.BASIC.maxMenuItems,
      },
      {
        code: 'PRO',
        name: 'Pro',
        price: 89,
        description: 'Pour les restaurants qui veulent automatiser leurs commandes WhatsApp',
        features: JSON.stringify(PLAN_FEATURES.PRO),
        maxOrders: PLAN_LIMITS.PRO.maxOrders,
        maxMenuItems: PLAN_LIMITS.PRO.maxMenuItems,
      },
      {
        code: 'ULTRA',
        name: 'Ultra',
        price: 179,
        description: 'Service premium avec support dédié et fonctionnalités exclusives',
        features: JSON.stringify(PLAN_FEATURES.ULTRA),
        maxOrders: PLAN_LIMITS.ULTRA.maxOrders,
        maxMenuItems: PLAN_LIMITS.ULTRA.maxMenuItems,
      },
    ];

    for (const plan of plans) {
      await prisma.subscriptionPlan.upsert({
        where: { code: plan.code },
        update: plan,
        create: plan,
      });
      console.log(`✅ Plan ${plan.name} (${plan.price}€/mois) créé/mis à jour`);
    }

    // Récupérer les plans créés
    const basicPlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'BASIC' } });
    const proPlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'PRO' } });
    const ultraPlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'ULTRA' } });

    console.log('\n📋 Attribution des abonnements aux restaurants...\n');

    // Récupérer tous les restaurants
    const restaurants = await prisma.restaurant.findMany({
      include: { subscription: true },
    });

    for (const restaurant of restaurants) {
      let planToAssign = basicPlan;
      let planName = 'Basique';

      // Chez Jean Pizza = Pro
      if (restaurant.name.toLowerCase().includes('jean') || restaurant.name.toLowerCase().includes('pizza')) {
        planToAssign = proPlan;
        planName = 'Pro';
      }

      // Créer ou mettre à jour l'abonnement
      if (restaurant.subscription) {
        await prisma.subscription.update({
          where: { restaurantId: restaurant.id },
          data: { planId: planToAssign.id, status: 'ACTIVE' },
        });
      } else {
        await prisma.subscription.create({
          data: {
            restaurantId: restaurant.id,
            planId: planToAssign.id,
            status: 'ACTIVE',
          },
        });
      }
      console.log(`✅ ${restaurant.name} → Plan ${planName}`);
    }

    // Créer un compte Ultra Demo
    console.log('\n🌟 Création du compte Ultra Demo...\n');

    // Vérifier si le restaurant Ultra Demo existe déjà
    let ultraRestaurant = await prisma.restaurant.findFirst({
      where: { name: 'Ultra Demo Restaurant' },
    });

    if (!ultraRestaurant) {
      ultraRestaurant = await prisma.restaurant.create({
        data: {
          name: 'Ultra Demo Restaurant',
          phone: '+33600000000',
          email: 'ultra@orderbot.fr',
          address: '1 Avenue des Champs-Élysées, 75008 Paris',
          isActive: true,
        },
      });

      // Créer les settings par défaut
      await prisma.restaurantSettings.create({
        data: {
          restaurantId: ultraRestaurant.id,
          deliveryEnabled: true,
          pickupEnabled: true,
          dineInEnabled: true,
          deliveryFee: 0,
          minimumOrder: 0,
        },
      });

      // Créer un utilisateur admin pour ce restaurant
      const hashedPassword = await bcrypt.hash('ultra123', 10);
      await prisma.user.create({
        data: {
          email: 'admin@ultra-demo.fr',
          password: hashedPassword,
          firstName: 'Admin',
          lastName: 'Ultra',
          restaurantId: ultraRestaurant.id,
          role: 'admin',
        },
      });

      console.log('✅ Restaurant "Ultra Demo Restaurant" créé');
      console.log('   Email: admin@ultra-demo.fr');
      console.log('   Mot de passe: ultra123');
    }

    // Assigner le plan Ultra
    const existingUltraSub = await prisma.subscription.findUnique({
      where: { restaurantId: ultraRestaurant.id },
    });

    if (existingUltraSub) {
      await prisma.subscription.update({
        where: { restaurantId: ultraRestaurant.id },
        data: { planId: ultraPlan.id, status: 'ACTIVE' },
      });
    } else {
      await prisma.subscription.create({
        data: {
          restaurantId: ultraRestaurant.id,
          planId: ultraPlan.id,
          status: 'ACTIVE',
        },
      });
    }
    console.log('✅ Ultra Demo Restaurant → Plan Ultra');

    console.log('\n✨ Seeding terminé avec succès!\n');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedSubscriptions();
