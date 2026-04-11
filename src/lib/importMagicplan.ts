import {
  MagicplanUnit,
  DispatchJob,
  ImportedAffectedAreaSummary,
  ImportedAttributeSummary,
  ImportedFieldSummary,
  ImportedFloorSummary,
  ImportedFormGroup,
  ImportedLineItemSummary,
  ImportedMediaSummary,
  ImportedMagicplanPackage,
  ImportedMetric,
  ImportedObjectSummary,
  ImportedRoomSummary,
  ImportedWallSummary,
  MagicplanPayload,
  MagicplanPayloadFormField,
  MagicplanPayloadLineItem,
  MagicplanPayloadMediaFile,
  MagicplanPayloadObject,
  MagicplanPayloadValueEntry,
  MagicplanPayloadWall,
} from '../types';

export type ImportMediaContext = {
  bundleDirectory?: string | null;
  availableFilenames?: string[];
};

const HIDDEN_VALUE_IDS = new Set([
  'ground.color',
  'partialarea.general.fill.color',
]);

const VALUE_LABELS: Record<string, string> = {
  ceilingHeight: 'Ceiling height',
  roomType: 'Room type',
  notes: 'Notes',
  capacity: 'Capacity',
  runtime: 'Run time',
  position: 'Placement',
  speed: 'Speed',
  affected: 'Affected',
  source: 'Source',
  length: 'Length',
  'partial.area.dimensions.area': 'Surface',
};

function formatNumber(value: number, maximumFractionDigits = 1): string {
  const roundedValue = Number(value.toFixed(maximumFractionDigits));

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(roundedValue);
}

function isMetricUnit(unit: MagicplanUnit): boolean {
  return unit === 'metric';
}

function formatLengthFromMeters(value: number, unit: MagicplanUnit): string {
  if (isMetricUnit(unit)) {
    return `${formatNumber(value)} m`;
  }

  return `${formatNumber(value * 3.28084)} ft`;
}

function formatAreaFromSquareMeters(value: number, unit: MagicplanUnit): string {
  if (isMetricUnit(unit)) {
    return `${formatNumber(value)} sq m`;
  }

  return `${formatNumber(value * 10.7639)} sq ft`;
}

function formatVolumeFromCubicMeters(value: number, unit: MagicplanUnit): string {
  if (isMetricUnit(unit)) {
    return `${formatNumber(value, 2)} m³`;
  }

  return `${formatNumber(value * 35.3147, 2)} ft³`;
}

function humanizeUnit(unit: MagicplanUnit): string {
  if (unit === 'metric') {
    return 'Metric';
  }

  if (unit === 'feet') {
    return 'Feet';
  }

  if (unit === 'inches') {
    return 'Inches';
  }

  return 'Not set';
}

function toFileUri(path: string): string {
  return encodeURI(`file://${path}`);
}

function resolvePackagedAssetUrl(
  filename: string | null | undefined,
  mediaContext?: ImportMediaContext,
): string | null {
  if (!filename) {
    return null;
  }

  const bundleDirectory = mediaContext?.bundleDirectory ?? null;
  if (!bundleDirectory) {
    return null;
  }

  const availableFilenames = mediaContext?.availableFilenames;
  if (availableFilenames?.length && !availableFilenames.includes(filename)) {
    return null;
  }

  return toFileUri(`${bundleDirectory}/${filename}`);
}

function resolveMediaForIds(
  mediaIds: string[] | undefined,
  mediaById: Map<string, MagicplanPayloadMediaFile>,
  mediaContext?: ImportMediaContext,
): ImportedMediaSummary[] {
  const availableFilenames = new Set(mediaContext?.availableFilenames ?? []);
  const bundleDirectory = mediaContext?.bundleDirectory ?? null;

  return (mediaIds ?? [])
    .map(id => {
      const mediaFile = mediaById.get(id);
      if (!mediaFile) {
        return null;
      }

      const isAvailable =
        bundleDirectory != null && availableFilenames.has(mediaFile.filename);
      const mediaPath =
        isAvailable && bundleDirectory
          ? `${bundleDirectory}/${mediaFile.filename}`
          : null;

      return {
        id: mediaFile.id,
        filename: mediaFile.filename,
        mimeType: mediaFile.mime_type,
        mediaType: mediaFile.media_type,
        caption: mediaFile.caption,
        userCreated: mediaFile.user_created,
        uri: mediaPath ? toFileUri(mediaPath) : null,
        isAvailable,
      };
    })
    .filter((item): item is ImportedMediaSummary => item != null);
}

function getNumericValue(
  values: MagicplanPayloadValueEntry[] | undefined,
  id: string,
): number | null {
  const rawValue = values?.find(item => item.id === id)?.value;
  if (!rawValue) {
    return null;
  }

  const numericValue = Number(rawValue);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function getFieldDisplayValue(field: MagicplanPayloadFormField): string {
  if (field.value.formatted) {
    return field.value.formatted;
  }

  if (field.type_as_string === 'bool') {
    if (field.value.value === 'true') {
      return 'Yes';
    }

    if (field.value.value === 'false') {
      return 'No';
    }
  }

  if (field.value.values.length > 0) {
    return field.value.values.join(', ');
  }

  if (field.value.value) {
    return field.value.value;
  }

  return 'Not captured';
}

function toFieldSummary(field: MagicplanPayloadFormField): ImportedFieldSummary {
  return {
    id: field.id,
    label: field.label,
    value: getFieldDisplayValue(field),
  };
}

function createMetric(
  formattedStats: Record<string, string> | undefined,
  rawStats: Record<string, number> | undefined,
  keys: string[],
  label: string,
  formatter?: (value: number, unit: MagicplanUnit) => string,
  unit?: MagicplanUnit,
): ImportedMetric | null {
  for (const key of keys) {
    const value = formattedStats?.[key];
    if (value) {
      return {
        id: keys[0],
        label,
        value,
      };
    }
  }

  if (formatter && unit != null) {
    for (const key of keys) {
      const value = rawStats?.[key];
      if (value != null) {
        return {
          id: keys[0],
          label,
          value: formatter(value, unit),
        };
      }
    }
  }

  return null;
}

function createStatsSummary(
  formattedStats: Record<string, string> | undefined,
  rawStats: Record<string, number> | undefined,
  unit: MagicplanUnit,
): ImportedMetric[] {
  return [
    createMetric(
      formattedStats,
      rawStats,
      ['area_without_walls', 'area_with_walls'],
      'Floor area',
      formatAreaFromSquareMeters,
      unit,
    ),
    createMetric(
      formattedStats,
      rawStats,
      ['walls_surface_without_openings', 'walls_surface'],
      'Wall area',
      formatAreaFromSquareMeters,
      unit,
    ),
    createMetric(
      formattedStats,
      rawStats,
      ['volume'],
      'Volume',
      formatVolumeFromCubicMeters,
      unit,
    ),
  ].filter((metric): metric is ImportedMetric => metric != null);
}

function formatPayloadValue(
  valueId: string,
  rawValue: string,
  unit: MagicplanUnit,
): string {
  const numericValue = Number(rawValue);

  if (Number.isFinite(numericValue)) {
    if (valueId === 'ceilingHeight' || valueId === 'length') {
      return formatLengthFromMeters(numericValue, unit);
    }

    if (valueId === 'partial.area.dimensions.area') {
      return formatAreaFromSquareMeters(numericValue, unit);
    }
  }

  if (rawValue === 'true') {
    return 'Yes';
  }

  if (rawValue === 'false') {
    return 'No';
  }

  return rawValue;
}

function createPayloadFields(
  values: MagicplanPayloadValueEntry[] | undefined,
  unit: MagicplanUnit,
  options?: {
    includeDimensions?: string | null;
    roomName?: string;
    excludeIds?: string[];
  },
): ImportedFieldSummary[] {
  const fields: ImportedFieldSummary[] = [];
  const excludedIds = new Set(options?.excludeIds ?? []);

  if (options?.includeDimensions) {
    fields.push({
      id: 'dimensions',
      label: 'Dimensions',
      value: options.includeDimensions,
    });
  }

  values?.forEach(item => {
    if (HIDDEN_VALUE_IDS.has(item.id) || excludedIds.has(item.id)) {
      return;
    }

    if (
      item.id === 'roomType' &&
      options?.roomName &&
      item.value.toLowerCase() === options.roomName.toLowerCase()
    ) {
      return;
    }

    fields.push({
      id: item.id,
      label: VALUE_LABELS[item.id] ?? item.id,
      value: formatPayloadValue(item.id, item.value, unit),
    });
  });

  return fields;
}

function isAffectedAreaObject(object: MagicplanPayloadObject): boolean {
  return (
    object.symbol_id.includes('partialarea') ||
    object.values.some(value => value.id === 'partial.area.dimensions.area')
  );
}

function createObjectSummary(
  object: MagicplanPayloadObject,
  unit: MagicplanUnit,
  mediaById: Map<string, MagicplanPayloadMediaFile>,
  mediaContext?: ImportMediaContext,
): ImportedObjectSummary {
  return {
    id: object.uid,
    name: object.name,
    fields: createPayloadFields(object.values, unit),
    media: resolveMediaForIds(object.media_ids, mediaById, mediaContext),
  };
}

function createWallSummary(
  wall: MagicplanPayloadWall,
  index: number,
  ceilingHeightMeters: number | null,
  unit: MagicplanUnit,
  mediaById: Map<string, MagicplanPayloadMediaFile>,
  mediaContext?: ImportMediaContext,
): ImportedWallSummary {
  const wallLengthMeters = getNumericValue(wall.values, 'length');
  const note = wall.values?.find(value => value.id === 'notes')?.value ?? null;
  const baseName = wall.name.trim();
  const name =
    baseName.length === 0 || baseName.toLowerCase() === 'wall'
      ? `Wall ${index + 1}`
      : baseName;

  if (wallLengthMeters != null && ceilingHeightMeters != null) {
    return {
      id: wall.uid,
      name,
      detailLabel: 'Surface',
      detailValue: formatAreaFromSquareMeters(
        wallLengthMeters * ceilingHeightMeters,
        unit,
      ),
      note,
      media: resolveMediaForIds(wall.media_ids, mediaById, mediaContext),
    };
  }

  if (wallLengthMeters != null) {
    return {
      id: wall.uid,
      name,
      detailLabel: 'Length',
      detailValue: formatLengthFromMeters(wallLengthMeters, unit),
      note,
      media: resolveMediaForIds(wall.media_ids, mediaById, mediaContext),
    };
  }

  return {
    id: wall.uid,
    name,
    detailLabel: 'Capture',
    detailValue: 'Recorded in the plan',
    note,
    media: resolveMediaForIds(wall.media_ids, mediaById, mediaContext),
  };
}

function createAffectedAreaSummary(
  affectedArea: NonNullable<
    MagicplanPayload['data']['plan']['plan_data']['floors'][number]['rooms'][number]['affected_areas']
  >[number],
  unit: MagicplanUnit,
  media: ImportedMediaSummary[],
): ImportedAffectedAreaSummary {
  const note =
    affectedArea.values?.find(value => value.id === 'notes')?.value?.trim() || null;

  return {
    id: affectedArea.uid,
    name: affectedArea.name,
    areaLabel:
      affectedArea.area != null
        ? formatAreaFromSquareMeters(affectedArea.area, unit)
        : 'Not available',
    typeLabel: affectedArea.type === 'wall' ? 'Wall area' : 'Floor area',
    note,
    media,
  };
}

function createOpeningSummary(
  doorCount: number | null | undefined,
  windowCount: number | null | undefined,
): string {
  const parts: string[] = [];

  if (doorCount != null) {
    parts.push(pluralizeCount(doorCount, 'door'));
  }

  if (windowCount != null) {
    parts.push(pluralizeCount(windowCount, 'window'));
  }

  return parts.length > 0 ? parts.join(' · ') : 'Not available';
}

function pluralizeCount(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

function formatQuantity(quantity: number | null): string {
  if (quantity == null) {
    return '—';
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(quantity);
}

function createLineItemSummaries(
  items: MagicplanPayloadLineItem[] | undefined,
): ImportedLineItemSummary[] {
  if (!items?.length) {
    return [];
  }

  return items.map(item => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    description: item.description,
    notes: item.notes?.trim() || null,
    quantity: formatQuantity(item.quantity),
    unitLabel: item.unit_symbol ?? item.unit_name,
  }));
}

function createRoomSummary(
  room: MagicplanPayload['data']['plan']['plan_data']['floors'][number]['rooms'][number],
  floorValues: MagicplanPayloadValueEntry[] | undefined,
  unit: MagicplanUnit,
  mediaById: Map<string, MagicplanPayloadMediaFile>,
  mediaContext?: ImportMediaContext,
): ImportedRoomSummary {
  const roomCeilingHeight =
    getNumericValue(room.values, 'ceilingHeight') ??
    getNumericValue(floorValues, 'ceilingHeight');
  const roomNote = room.values?.find(value => value.id === 'notes')?.value?.trim() || null;
  const explicitAffectedAreas = room.affected_areas ?? [];
  const affectedAreaIds = new Set(explicitAffectedAreas.map(area => area.uid));
  const objectByUid = new Map(room.objects.map(object => [object.uid, object]));
  const affectedAreas = explicitAffectedAreas.length > 0
    ? explicitAffectedAreas.map(area =>
        createAffectedAreaSummary(
          area,
          unit,
          resolveMediaForIds(
            area.media_ids ?? objectByUid.get(area.uid)?.media_ids,
            mediaById,
            mediaContext,
          ),
        ),
      )
    : room.objects
        .filter(isAffectedAreaObject)
        .map(object => ({
          id: object.uid,
          name: object.name,
          areaLabel:
            createPayloadFields(object.values, unit).find(
              field => field.id === 'partial.area.dimensions.area',
            )?.value ?? 'Not available',
          typeLabel: object.symbol_id.includes('wall') ? 'Wall area' : 'Floor area',
          note: object.values.find(value => value.id === 'notes')?.value?.trim() || null,
          media: resolveMediaForIds(object.media_ids, mediaById, mediaContext),
        }));
  const otherObjects = room.objects
    .filter(object =>
      explicitAffectedAreas.length > 0
        ? !affectedAreaIds.has(object.uid)
        : !isAffectedAreaObject(object),
    )
    .map(object => createObjectSummary(object, unit, mediaById, mediaContext));

  return {
    id: room.uid,
    name: room.name,
    imageUrl: resolvePackagedAssetUrl(room.image, mediaContext),
    note: roomNote,
    wallCount: room.walls.length,
    objectCount: room.objects.length,
    stats: createStatsSummary(room.statistics_formatted, room.statistics, unit),
    attributes: createPayloadFields(room.values, unit, {
      includeDimensions: room.formatted_dimensions,
      roomName: room.name,
      excludeIds: [
        ...(room.statistics?.height != null ? ['ceilingHeight'] : []),
        'notes',
      ],
    }),
    media: resolveMediaForIds(room.media_ids, mediaById, mediaContext),
    lineItems: createLineItemSummaries(room.line_items),
    walls: room.walls.map((wall, index) =>
      createWallSummary(wall, index, roomCeilingHeight, unit, mediaById, mediaContext),
    ),
    affectedAreas,
    otherObjects,
  };
}

export function parseMagicplanPayload(rawPayload: string): MagicplanPayload {
  return JSON.parse(rawPayload) as MagicplanPayload;
}

export function createImportedPackage(
  payload: MagicplanPayload,
  importedAt = new Date().toISOString(),
  mediaContext?: ImportMediaContext,
): ImportedMagicplanPackage {
  const measurementUnit = payload.data.plan.unit ?? null;
  const mediaById = new Map(
    (payload.data.media_files ?? []).map(mediaFile => [mediaFile.id, mediaFile]),
  );
  const projectMedia = resolveMediaForIds(
    payload.data.media_ids,
    mediaById,
    mediaContext,
  );
  const floors: ImportedFloorSummary[] = payload.data.plan.plan_data.floors.map(floor => {
    const floorNote = floor.values?.find(value => value.id === 'notes')?.value?.trim() || null;
    const roomSummaries = floor.rooms.map(room =>
      createRoomSummary(
        room,
        floor.values,
        measurementUnit,
        mediaById,
        mediaContext,
      ),
    );

    return {
      id: floor.uid,
      name: floor.name,
      imageUrl: resolvePackagedAssetUrl(floor.image, mediaContext),
      note: floorNote,
      roomCount: floor.rooms.length,
      objectCount:
        floor.objects.length +
        roomSummaries.reduce((count, room) => count + room.objectCount, 0),
      stats: createStatsSummary(
        floor.statistics_formatted,
        floor.statistics,
        measurementUnit,
      ),
      attributes: createPayloadFields(floor.values, measurementUnit, {
        excludeIds: ['notes'],
      }),
      media: resolveMediaForIds(floor.media_ids, mediaById, mediaContext),
      lineItems: createLineItemSummaries(floor.line_items),
      floorObjects: floor.objects.map(object =>
        createObjectSummary(object, measurementUnit, mediaById, mediaContext),
      ),
      rooms: roomSummaries,
    };
  });

  const forms: ImportedFormGroup[] = (payload.data.plan.forms ?? []).map(formGroup => ({
    symbolInstanceId: formGroup.symbol_instance_id,
    symbolName: formGroup.symbol_name,
    symbolType: formGroup.symbol_type,
    forms: formGroup.forms.map(form => ({
      id: form.id,
      title: form.title,
      sections: form.sections.map(section => ({
        id: section.id,
        name: section.name,
        fields: section.fields.map(toFieldSummary),
      })),
    })),
  }));

  const attributes: ImportedAttributeSummary[] = (payload.data.plan.attributes ?? []).map(
    attribute => ({
      id: attribute.custom_attributes.id,
      title: attribute.custom_attributes.title,
      symbolName: attribute.symbol_name,
      symbolType: attribute.symbol_type,
      fields: attribute.custom_attributes.fields.map(toFieldSummary),
    }),
  );

  const totalObjects = floors.reduce((count, floor) => count + floor.objectCount, 0);
  const totalForms = forms.reduce((count, group) => count + group.forms.length, 0);
  const totalMedia = payload.data.media_files?.length ?? 0;
  const projectDescription =
    payload.data.description.trim() ||
    'No project notes were shared in this package.';

  return {
    schemaVersion: payload.schema_version,
    projectId: payload.data.id,
    planId: payload.data.plan.id,
    externalReferenceId: payload.data.external_reference_id,
    projectName: payload.data.name,
    projectDescription,
    measurementUnit,
    measurementUnitLabel: humanizeUnit(measurementUnit),
    cloudUrl: payload.data.cloud_url,
    address: payload.data.address
      ? {
          street: payload.data.address.street ?? '',
          city: payload.data.address.city ?? '',
          region: '',
          postalCode: payload.data.address.postal_code ?? '',
          country: payload.data.address.country ?? '',
          latitude: payload.data.address.latitude ?? undefined,
          longitude: payload.data.address.longitude ?? undefined,
        }
      : null,
    userModified: payload.data.plan.user_modified || payload.data.user_modified || null,
    importedAt,
    planStats: createStatsSummary(
      payload.data.plan.plan_data.statistics_formatted,
      payload.data.plan.plan_data.statistics,
      measurementUnit,
    ),
    openingsSummary: createOpeningSummary(
      payload.data.plan.plan_data.door_count,
      payload.data.plan.plan_data.window_count,
    ),
    projectMedia,
    totals: {
      floors: payload.data.plan.plan_data.floor_count,
      rooms: payload.data.plan.plan_data.room_count,
      objects: totalObjects,
      forms: totalForms,
      attributes: attributes.length,
      media: totalMedia,
    },
    forms,
    attributes,
    floors,
  };
}

function findMatchingJobId(jobs: DispatchJob[], payload: MagicplanPayload): string | null {
  const byExternalReference = jobs.find(
    job => job.id === payload.data.external_reference_id,
  );

  if (byExternalReference) {
    return byExternalReference.id;
  }

  const byExistingProjectLink = jobs.find(
    job => job.magicplan.projectId === payload.data.id,
  );

  return byExistingProjectLink?.id ?? null;
}

export function applyImportedPayloadToJobs(
  jobs: DispatchJob[],
  payload: MagicplanPayload,
  importedAt = new Date().toISOString(),
  mediaContext?: ImportMediaContext,
): { jobs: DispatchJob[]; matchedJobId: string | null } {
  const matchedJobId = findMatchingJobId(jobs, payload);
  if (!matchedJobId) {
    return { jobs, matchedJobId: null };
  }

  const importedPackage = createImportedPackage(payload, importedAt, mediaContext);

  return {
    matchedJobId,
    jobs: jobs.map(job => {
      if (job.id !== matchedJobId) {
        return job;
      }

      return {
        ...job,
        phase: 'Field Review Ready',
        magicplan: {
          ...job.magicplan,
          projectId: payload.data.id,
          planId: payload.data.plan.id,
          importedPackage,
        },
      };
    }),
  };
}
