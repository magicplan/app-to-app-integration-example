import { DispatchJob } from '../types';

export const MAGICPLAN_CALLBACK_URL = 'fieldappdemo://import-shared-job';
export const MAGICPLAN_PROJECT_SCHEME = 'magicplanstd://';

function createQueryString(entries: Record<string, string | undefined>): string {
  return Object.entries(entries)
    .filter(([, value]) => value != null && value.length > 0)
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value ?? '')}`,
    )
    .join('&');
}

export function buildMagicplanOpenProjectUrl(projectId: string): string {
  return `${MAGICPLAN_PROJECT_SCHEME}project/${encodeURIComponent(projectId)}`;
}

export function buildMagicplanCreateProjectUrl(job: DispatchJob): string {
  const query = createQueryString({
    name: job.title,
    external_reference_id: job.id,
    address_1: job.address.street,
    city: job.address.city,
    zip: job.address.postalCode,
    country: job.address.country,
    latitude: job.address.latitude,
    longitude: job.address.longitude,
  });

  return `${MAGICPLAN_PROJECT_SCHEME}create-project?${query}`;
}

export function buildMagicplanUrlForJob(job: DispatchJob): string {
  if (job.magicplan.projectId) {
    return buildMagicplanOpenProjectUrl(job.magicplan.projectId);
  }

  return buildMagicplanCreateProjectUrl(job);
}

export function isImportCallbackUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }

  return url.startsWith(MAGICPLAN_CALLBACK_URL);
}
