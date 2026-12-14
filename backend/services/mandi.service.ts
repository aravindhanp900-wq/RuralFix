import { MANDI_PRICES, WHOLESALE_BUYERS } from '../database/seedData';
import { MandiPrice, WholesalerBuyer } from '../../shared/types';

export function getMandiPrices(district?: string): MandiPrice[] {
  if (!district || district === 'all') return MANDI_PRICES;
  return MANDI_PRICES.filter((m) => m.district.toLowerCase() === district.toLowerCase());
}

export function getWholesaleBuyers(): WholesalerBuyer[] {
  return WHOLESALE_BUYERS;
}
