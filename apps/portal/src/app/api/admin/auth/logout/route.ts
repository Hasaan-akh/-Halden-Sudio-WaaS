import { handleAuthLogout } from '@/lib/api-handlers';

export async function POST(request: Request) {
  return handleAuthLogout(request);
}
