import { createMultipleTypes } from '@/functions/createTypes';
import { Connections, Connection } from '@fairgarden/design/content/connections';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Connections,
  Connection,
});

export const TypesConnections = types;
export const TypesConnectionsAdditional = AdditionalTypes;
