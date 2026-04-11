import { Address } from '../types';

export function formatAddress(address: Address | null | undefined): string {
  if (!address) {
    return 'No address available';
  }

  return [
    address.street,
    [address.city, address.region].filter(Boolean).join(', '),
    address.postalCode,
  ]
    .filter(Boolean)
    .join(' ');
}

export function formatImportedDate(value: string | null | undefined): string {
  if (!value) {
    return 'Just now';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Just now';
  }

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
