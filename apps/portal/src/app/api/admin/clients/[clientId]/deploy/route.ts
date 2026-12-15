import { handleDeployClient } from '@/lib/api-handlers';

export async function POST(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleDeployClient(request, clientId);
}
