const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAdmin() {
  try {
    const admin = await prisma.superAdmin.findFirst();
    if (admin) {
      console.log('Admin trouvé :');
      console.log('Username:', admin.username);
      console.log('Name:', admin.name);
      console.log('Created:', admin.createdAt);
      console.log('Last login:', admin.lastLogin);
      console.log('Active:', admin.isActive);
    } else {
      console.log('Aucun admin trouvé dans la base de données');
    }
  } catch (error) {
    console.error('Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAdmin();