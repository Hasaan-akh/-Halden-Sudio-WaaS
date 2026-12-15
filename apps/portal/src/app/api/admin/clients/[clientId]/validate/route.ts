import { handleValidateClient } from '@/lib/api-handlers';

export async function POST(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleValidateClient(request, clientId);
}
