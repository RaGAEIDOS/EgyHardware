import type { SourceConnector } from '@egy/shared';
import { amazonEgyptConnector } from './amazon-eg';
import { btechConnector } from './btech';
import { egyptLaptopConnector } from './egypt-laptop';
import { sigmaComputerConnector } from './sigma-computer';

export const connectors: SourceConnector[] = [
  amazonEgyptConnector,
  btechConnector,
  sigmaComputerConnector,
  egyptLaptopConnector,
];

export function getConnector(id: string): SourceConnector | undefined {
  return connectors.find((connector) => connector.id === id);
}
