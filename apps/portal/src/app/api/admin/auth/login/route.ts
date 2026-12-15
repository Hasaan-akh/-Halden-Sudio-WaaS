import { handleAuthLogin } from '@/lib/api-handlers';

export async function POST(request: Request) {
  return handleAuthLogin(request);
}
