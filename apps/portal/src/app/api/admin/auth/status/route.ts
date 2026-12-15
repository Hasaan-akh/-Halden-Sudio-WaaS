import { handleAuthStatus } from '@/lib/api-handlers';

export async function GET(request: Request) {
  return handleAuthStatus(request);
}
