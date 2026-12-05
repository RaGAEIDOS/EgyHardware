import type { SourceConnector } from '@egy/shared';
import { amazonEgyptConnector } from './amazon-eg';
import { btechConnector } from './btech';
import { dubizzleConnector } from './dubizzle';
import { egyptLaptopConnector } from './egypt-laptop';
import { facebookMarketplaceConnector } from './facebook-marketplace';
import { sigmaComputerConnector } from './sigma-computer';

export const connectors: SourceConnector[] = [
  amazonEgyptConnector,
  btechConnector,
  dubizzleConnector,
  egyptLaptopConnector,
  facebookMarketplaceConnector,
  sigmaComputerConnector,
];

export function getConnector(id: string): SourceConnector | undefined {
  return connectors.find((connector) => connector.id === id);
}
