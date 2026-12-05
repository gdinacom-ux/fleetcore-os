import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRoles, sendError } from '../middleware/auth.middleware.ts';
import { fleetRepo } from '../repositories/fleet.repository.ts';

export const tenantRouter = Router();

tenantRouter.use(requireAuth);
tenantRouter.use(requireRoles('super_admin'));

tenantRouter.get('/', async (_req, res, next) => {
  try {
    const tenants = await fleetRepo.listTenants();
    return res.json({ success: true, data: tenants });
  } catch (err) {
    return next(err);
  }
});

tenantRouter.patch('/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['TRIAL', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
      extendTrialDays: z.coerce.number().int().min(1).max(365).optional(),
      plan: z.string().trim().min(2).max(40).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, parsed.error.issues[0]?.message || 'Parámetros inválidos.');
    }

    const updated = await fleetRepo.updateTenantStatus(req.params.id, parsed.data);
    if (!updated) return sendError(res, 404, 'Empresa no encontrada.');
    return res.json({ success: true, message: 'Empresa actualizada.', data: updated });
  } catch (err) {
    return next(err);
  }
});
