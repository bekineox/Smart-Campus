import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  const mahi = users.find(u => u.name === 'Mahi');
  
  if (!mahi) {
    console.log('Mahi not found');
    return;
  }
  
  console.log('Mahi before:', mahi);
  
  try {
    const electricity = await prisma.department.findFirst({ where: { name: 'Electricity' } });
    if (!electricity) {
      console.log('Electricity dept not found');
      return;
    }
    
    // Simulate what the controller does:
    const updateData: any = {};
    updateData.role = 'STAFF';
    updateData.isManager = false;
    updateData.department = { connect: { id: electricity.id } };

    const result = await prisma.user.update({
      where: { id: mahi.id },
      data: updateData
    });
    
    console.log('Update success:', result);
  } catch (err) {
    console.error('Update failed:', err);
  }
}

main().finally(() => prisma.$disconnect());
