import 'dotenv/config';
import { ensureDatabaseConnection, pgPool, prisma } from '../src/server/config/prisma.ts';
import { buildSeedDatabase } from '../src/server/seedData.ts';

async function main() {
  const status = await ensureDatabaseConnection();
  if (status === 'unconfigured' || status === 'error') {
    throw new Error('Configura DATABASE_URL o DIRECT_URL antes de ejecutar el seed en PostgreSQL.');
  }

  const seed = buildSeedDatabase();
  console.log('Iniciando seed de FleetCore OS en Supabase PostgreSQL...');

  for (const t of seed.tenants) {
    await prisma.tenant.upsert({
      where: { slug: t.slug },
      create: {
        id: t.id,
        slug: t.slug,
        brandName: t.brandName,
        shortName: t.shortName,
        logoUrl: t.logoUrl ?? null,
        faviconUrl: t.faviconUrl ?? null,
        primaryColor: t.primaryColor,
        secondaryColor: t.secondaryColor,
        customDomain: t.customDomain ?? null,
        contactEmail: t.contactEmail,
        phone: t.phone || null,
        address: t.address || null,
        timezone: t.timezone,
        currency: t.currency,
        distanceUnit: t.distanceUnit,
        volumeUnit: t.volumeUnit,
        plan: t.plan,
        status: t.status,
        trialEndsAt: new Date(t.trialEndsAt),
        maxVehicles: t.maxVehicles,
      },
      update: {},
    });
  }

  for (const u of seed.users) {
    await prisma.user.upsert({
      where: { email: u.email.toLowerCase() },
      create: {
        id: u.id,
        tenantId: u.tenantId,
        email: u.email.toLowerCase(),
        passwordHash: u.passwordHash,
        salt: u.salt,
        mustChangePassword: u.mustChangePassword,
        role: u.role,
        name: u.name,
        phone: u.phone || null,
        licenseNumber: u.licenseNumber || null,
        specialty: u.specialty || null,
        active: u.active,
      },
      update: {},
    });
  }

  for (const v of seed.vehicles) {
    await prisma.vehicle.upsert({
      where: { id: v.id },
      create: {
        id: v.id,
        tenantId: v.tenantId,
        plate: v.plate,
        brand: v.brand,
        model: v.model,
        year: v.year,
        vin: v.vin,
        fuelType: v.fuelType,
        currentOdometer: v.currentOdometer,
        baselineKmPerUnit: v.baselineKmPerUnit,
        status: v.status,
        assignedDriverId: v.assignedDriverId || null,
        notes: v.notes || null,
      },
      update: {},
    });
  }

  for (const p of seed.maintenancePlans) {
    await prisma.maintenancePlan.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        tenantId: p.tenantId,
        vehicleId: p.vehicleId,
        name: p.name,
        description: p.description,
        maintenanceType: p.maintenanceType,
        intervalKm: p.intervalKm,
        intervalDays: p.intervalDays,
        warningThresholdKm: p.warningThresholdKm,
        warningThresholdDays: p.warningThresholdDays,
        lastPerformedKm: p.lastPerformedKm,
        lastPerformedAt: new Date(p.lastPerformedAt),
        nextDueKm: p.nextDueKm,
        nextDueAt: p.nextDueAt ? new Date(p.nextDueAt) : null,
        notifyDriver: p.notifyDriver,
        notifyAdmin: p.notifyAdmin,
        active: p.active,
      },
      update: {},
    });
  }

  for (const wo of seed.workOrders) {
    await prisma.workOrder.upsert({
      where: { id: wo.id },
      create: {
        id: wo.id,
        tenantId: wo.tenantId,
        code: wo.code,
        vehicleId: wo.vehicleId,
        reportedById: wo.reportedById || null,
        assignedMechanicId: wo.assignedMechanicId || null,
        externalWorkshop: wo.externalWorkshop || null,
        title: wo.title,
        failureDescription: wo.failureDescription,
        maintenanceType: wo.maintenanceType,
        priority: wo.priority,
        status: wo.status,
        odometerAtReport: wo.odometerAtReport,
        laborCost: wo.laborCost,
        partsCost: wo.partsCost,
        totalCost: wo.totalCost,
        evidenceUrls: wo.evidenceUrls,
        resolutionNotes: wo.resolutionNotes || null,
        startedAt: wo.startedAt ? new Date(wo.startedAt) : null,
        completedAt: wo.completedAt ? new Date(wo.completedAt) : null,
      },
      update: {},
    });
  }

  for (const sp of seed.spareParts) {
    await prisma.sparePart.upsert({
      where: { id: sp.id },
      create: {
        id: sp.id,
        tenantId: sp.tenantId,
        workOrderId: sp.workOrderId,
        sku: sp.sku || null,
        name: sp.name,
        category: sp.category,
        quantity: sp.quantity,
        unitCost: sp.unitCost,
        totalCost: sp.totalCost,
        supplier: sp.supplier || null,
      },
      update: {},
    });
  }

  for (const rec of seed.maintenanceRecords) {
    await prisma.maintenanceRecord.upsert({
      where: { id: rec.id },
      create: {
        id: rec.id,
        tenantId: rec.tenantId,
        vehicleId: rec.vehicleId,
        planId: rec.planId || null,
        workOrderId: rec.workOrderId || null,
        maintenanceType: rec.maintenanceType,
        title: rec.title,
        description: rec.description || null,
        performedAt: new Date(rec.performedAt),
        odometerAtService: rec.odometerAtService,
        laborCost: rec.laborCost,
        partsCost: rec.partsCost,
        totalCost: rec.totalCost,
        performedBy: rec.performedBy,
        receiptUrl: rec.receiptUrl || null,
      },
      update: {},
    });
  }

  for (const fl of seed.fuelLogs) {
    await prisma.fuelLog.upsert({
      where: { id: fl.id },
      create: {
        id: fl.id,
        tenantId: fl.tenantId,
        vehicleId: fl.vehicleId,
        driverId: fl.driverId || null,
        loggedAt: new Date(fl.loggedAt),
        odometerKm: fl.odometerKm,
        previousOdometerKm: fl.previousOdometerKm ?? null,
        distanceKm: fl.distanceKm,
        volumeUnits: fl.volumeUnits,
        unitPrice: fl.unitPrice,
        totalCost: fl.totalCost,
        kmPerUnit: fl.kmPerUnit ?? null,
        isAnomalous: fl.isAnomalous,
        anomalyReason: fl.anomalyReason || null,
        stationName: fl.stationName || null,
        receiptUrl: fl.receiptUrl || null,
        notes: fl.notes || null,
      },
      update: {},
    });
  }

  console.log('Seed de FleetCore OS completado exitosamente.');
}

main()
  .catch((err) => {
    console.error('Error ejecutando seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pgPool.end();
  });
