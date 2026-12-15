import { handleAuthClaim } from '@/lib/api-handlers';

export async function POST(request: Request) {
  return handleAuthClaim(request);
}
