import { z } from 'zod';

export const createSuperAdminTenantSchema = z.object({
  name: z.string().trim().min(2, 'El nombre de la empresa debe tener al menos 2 caracteres.').max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9-]+$/, 'El slug solo puede contener letras minúsculas, números y guiones.'),
  plan: z.enum(['STARTER', 'PRO', 'ENTERPRISE']).default('PRO'),
  status: z.enum(['TRIAL', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).default('ACTIVE'),
  maxVehicles: z.number().int().min(1).default(50),
  maxDrivers: z.number().int().min(1).default(50),
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  adminName: z.string().trim().min(2, 'El nombre del administrador es obligatorio.').max(100),
  adminEmail: z.string().trim().email('Correo electrónico del administrador inválido.'),
  adminPassword: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128),
  phone: z.string().trim().optional(),
  trialDays: z.number().int().min(1).max(365).optional(),
  logoDataUrl: z.string().optional(),
});

export const updateSuperAdminTenantSchema = z.object({
  status: z.enum(['TRIAL', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
  plan: z.enum(['STARTER', 'PRO', 'ENTERPRISE']).optional(),
  maxVehicles: z.number().int().min(1).optional(),
  maxDrivers: z.number().int().min(1).optional(),
  addTrialDays: z.number().int().min(1).max(365).optional(),
});

export type CreateSuperAdminTenantInput = z.infer<typeof createSuperAdminTenantSchema>;
export type UpdateSuperAdminTenantInput = z.infer<typeof updateSuperAdminTenantSchema>;