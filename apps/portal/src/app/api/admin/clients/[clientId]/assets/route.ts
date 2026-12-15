import {
  handleDeleteAsset,
  handleListAssets,
  handleUploadAsset,
} from '@/lib/api-handlers';

export async function GET(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleListAssets(request, clientId);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleUploadAsset(request, clientId);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ clientId: string }> }
) {
  const { clientId } = await context.params;
  return handleDeleteAsset(request, clientId);
}
