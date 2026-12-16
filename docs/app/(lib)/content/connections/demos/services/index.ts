import { createDemo } from '@/functions/createDemo';
import { ConnectionsServices } from './ConnectionsServices';

export const DemoConnectionsServices = createDemo(import.meta.url, ConnectionsServices, {
  name: 'Services',
  slug: 'services',
});
