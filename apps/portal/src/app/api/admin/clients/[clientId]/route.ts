import { handleGetClient, handleUpdateClient } from '@/lib/api-handlers';

export async function GET(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleGetClient(request, clientId);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleUpdateClient(request, clientId);
}
