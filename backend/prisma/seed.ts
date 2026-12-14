import 'dotenv/config';
import { PrismaClient, Role, Status, AssetStatus, AllocationStatus, BookingStatus, MaintenanceStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // 0. Clean database
  await prisma.activityLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.auditRecord.deleteMany({});
  await prisma.auditAssignment.deleteMany({});
  await prisma.auditCycle.deleteMany({});
  await prisma.maintenanceRequest.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.allocation.deleteMany({});
  await prisma.asset.deleteMany({});
  await prisma.assetCategory.deleteMany({});
  await prisma.employee.deleteMany({});
  await prisma.department.deleteMany({});

  // 1. Seed 50 Departments
  console.log('Seeding 50 departments...');
  const departments = [];
  // 5 Top level
  for (let i = 1; i <= 5; i++) {
    const d = await prisma.department.create({
      data: {
        name: `HQ Division ${i}`,
        status: Status.Active,
      },
    });
    departments.push(d);
  }
  // 45 Child departments
  for (let i = 6; i <= 50; i++) {
    const parent = departments[(i % 5)];
    const d = await prisma.department.create({
      data: {
        name: `Sub-Dept ${i}`,
        parentId: parent.id,
        status: Status.Active,
      },
    });
    departments.push(d);
  }

  // 2. Hash password once for reuse (massive performance increase)
  console.log('Generating password hash...');
  const passwordHash = await bcrypt.hash('password123', 12);

  // 3. Seed 200 Employees
  console.log('Seeding 200 employees...');
  const employeesData = [];
  
  // Seed first Admin employee
  const adminEmp = await prisma.employee.create({
    data: {
      name: 'Admin Abhishek',
      email: 'admin@company.com',
      passwordHash,
      role: Role.Admin,
      status: Status.Active,
      departmentId: departments[0].id,
    },
  });

  for (let i = 2; i <= 200; i++) {
    const dept = departments[i % departments.length];
    let role: Role = Role.Employee;
    if (i % 20 === 0) role = Role.AssetManager;
    else if (i % 15 === 0) role = Role.DepartmentHead;

    employeesData.push({
      name: `Employee Name ${i}`,
      email: `user${i}@company.com`,
      passwordHash,
      role,
      status: Status.Active,
      departmentId: dept.id,
    });
  }

  await prisma.employee.createMany({
    data: employeesData,
  });

  const allEmployees = await prisma.employee.findMany();

  // 4. Seed Categories
  console.log('Seeding categories...');
  const categories = [];
  const catNames = ['Electronics', 'Furniture', 'Vehicles', 'Software Licenses', 'Lab Equipment'];
  const specs = [
    [{ name: 'Model', type: 'string', required: true }, { name: 'RAM (GB)', type: 'number', required: false }],
    [{ name: 'Material', type: 'string', required: true }, { name: 'Dimensions', type: 'string', required: false }],
    [{ name: 'License Plate', type: 'string', required: true }, { name: 'Fuel Type', type: 'string', required: false }],
    [{ name: 'Expiry Date', type: 'date', required: true }],
    [{ name: 'Calibration Date', type: 'date', required: false }],
  ];

  for (let i = 0; i < catNames.length; i++) {
    const cat = await prisma.assetCategory.create({
      data: {
        name: catNames[i],
        customFields: specs[i],
      },
    });
    categories.push(cat);
  }

  // 5. Seed 2000 Assets
  console.log('Seeding 2000 assets...');
  const assetsData = [];
  for (let i = 1; i <= 2000; i++) {
    const cat = categories[i % categories.length];
    let status: AssetStatus = AssetStatus.Available;
    if (i % 5 === 0) status = AssetStatus.Allocated;
    else if (i % 25 === 0) status = AssetStatus.UnderMaintenance;
    else if (i % 50 === 0) status = AssetStatus.Reserved;

    const tagNumber = String(i).padStart(4, '0');

    assetsData.push({
      assetTag: `AF-${tagNumber}`,
      name: `${cat.name} Asset ${i}`,
      categoryId: cat.id,
      serialNumber: `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      status,
      acquisitionCost: 500 + (i % 10) * 100,
      condition: i % 10 === 0 ? 'Good' : 'New',
      location: `HQ Room ${100 + (i % 20)}`,
      isBookable: i % 8 === 0, // 1/8 are bookable resources
      qrCode: `QR-${Math.random().toString(36).substring(2, 15).toUpperCase()}`,
    });
  }

  await prisma.asset.createMany({
    data: assetsData,
  });

  const allAssets = await prisma.asset.findMany();

  // 6. Seed 500 Allocations
  console.log('Seeding 500 allocations...');
  const allocationsData = [];
  const allocatedAssets = allAssets.filter(a => a.status === AssetStatus.Allocated);
  
  for (let i = 0; i < Math.min(500, allocatedAssets.length); i++) {
    const asset = allocatedAssets[i];
    const employee = allEmployees[i % allEmployees.length];
    const isOverdue = i % 10 === 0;

    const allocatedAt = new Date();
    allocatedAt.setDate(allocatedAt.getDate() - 10);

    const expectedReturnDate = new Date();
    expectedReturnDate.setDate(expectedReturnDate.getDate() + (isOverdue ? -2 : 10));

    allocationsData.push({
      assetId: asset.id,
      holderType: 'Employee',
      holderId: employee.id,
      allocatedAt,
      expectedReturnDate,
      status: isOverdue ? AllocationStatus.Overdue : AllocationStatus.Active,
    });
  }

  await prisma.allocation.createMany({
    data: allocationsData,
  });

  // 7. Seed 300 Bookings
  console.log('Seeding 300 bookings...');
  const bookingsData = [];
  const bookableAssets = allAssets.filter(a => a.isBookable);
  
  for (let i = 1; i <= 300; i++) {
    const asset = bookableAssets[i % bookableAssets.length];
    const employee = allEmployees[i % allEmployees.length];

    const start = new Date();
    start.setDate(start.getDate() + (i % 10) - 5);
    start.setHours(9 + (i % 6), 0, 0, 0);

    const end = new Date(start);
    end.setHours(start.getHours() + 1);

    bookingsData.push({
      resourceAssetId: asset.id,
      bookedById: employee.id,
      startTime: start,
      endTime: end,
      status: i % 12 === 0 ? BookingStatus.Cancelled : BookingStatus.Upcoming,
    });
  }

  await prisma.booking.createMany({
    data: bookingsData,
  });

  // 8. Seed 100 Maintenance Requests
  console.log('Seeding 100 maintenance requests...');
  const maintenanceData = [];
  const maintenanceAssets = allAssets.filter(a => a.status === AssetStatus.UnderMaintenance);

  for (let i = 1; i <= 100; i++) {
    const asset = maintenanceAssets[i % maintenanceAssets.length] || allAssets[i % allAssets.length];
    const employee = allEmployees[i % allEmployees.length];
    
    let status: MaintenanceStatus = MaintenanceStatus.Pending;
    if (i % 4 === 0) status = MaintenanceStatus.InProgress;
    else if (i % 5 === 0) status = MaintenanceStatus.Resolved;
    else if (i % 6 === 0) status = MaintenanceStatus.Approved;

    maintenanceData.push({
      assetId: asset.id,
      raisedById: employee.id,
      issueDescription: `System diagnostics error code #${1000 + i}`,
      priority: i % 3 === 0 ? 'High' : 'Medium',
      status,
    });
  }

  await prisma.maintenanceRequest.createMany({
    data: maintenanceData,
  });

  console.log('Seeding complete! Database populated.');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
