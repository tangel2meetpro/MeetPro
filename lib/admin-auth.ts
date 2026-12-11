import { NextRequest } from 'next/server';

export function hasValidAdminPassword(req: NextRequest) {
  const expectedPassword = process.env.ADMIN_PASSWORD;
  const providedPassword = req.headers.get('x-admin-password');
  return Boolean(expectedPassword && providedPassword === expectedPassword);
}
