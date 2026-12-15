import { handleReadAsset } from '@/lib/api-handlers';

export async function GET(
  request: Request,
  context: { params: Promise<{ clientId: string; assetPath: string[] }> }
) {
  const { clientId, assetPath } = await context.params;
  return handleReadAsset(request, clientId, assetPath);
}
