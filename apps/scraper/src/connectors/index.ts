import type { SourceConnector } from '@egy/shared';

export const connectors: SourceConnector[] = [];

export function getConnector(id: string): SourceConnector | undefined {
  return connectors.find((connector) => connector.id === id);
}
