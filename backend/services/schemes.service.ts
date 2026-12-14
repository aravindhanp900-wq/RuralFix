import { GOVT_SCHEMES } from '../database/seedData';
import { GovtScheme } from '../../shared/types';

export function getGovernmentSchemes(category?: string): GovtScheme[] {
  if (!category || category === 'all') return GOVT_SCHEMES;
  return GOVT_SCHEMES.filter((s) => s.category === category);
}
