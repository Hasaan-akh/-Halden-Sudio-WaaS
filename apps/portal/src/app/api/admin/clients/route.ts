import { handleCreateClient, handleListClients } from '@/lib/api-handlers';

export async function GET(request: Request) {
  return handleListClients(request);
}

export async function POST(request: Request) {
  return handleCreateClient(request);
}
