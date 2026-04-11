export type JobPriority = 'Emergency' | 'High' | 'Standard';
export type JobPhase = 'Dispatched' | 'Awaiting Sketch' | 'Field Review Ready';
export type LossType = 'Water' | 'Fire' | 'Storm' | 'Mold';
export type PropertyType = 'Residential' | 'Commercial' | 'Multi-unit';

export type Address = {
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  latitude?: string;
  longitude?: string;
};

export type ImportedFieldSummary = {
  id: string;
  label: string;
  value: string;
};

export type ImportedMetric = {
  id: string;
  label: string;
  value: string;
};

export type MagicplanUnit = 'metric' | 'feet' | 'inches' | null;

export type ImportedMediaSummary = {
  id: string;
  filename: string;
  mimeType: string;
  mediaType: 'photo' | 'photo_360' | 'video';
  caption: string | null;
  userCreated: string;
  uri: string | null;
  isAvailable: boolean;
};

export type ImportedSectionSummary = {
  id: string;
  name: string;
  fields: ImportedFieldSummary[];
};

export type ImportedFormSummary = {
  id: string;
  title: string;
  sections: ImportedSectionSummary[];
};

export type ImportedFormGroup = {
  symbolInstanceId: string;
  symbolName: string;
  symbolType: string | null;
  forms: ImportedFormSummary[];
};

export type ImportedAttributeSummary = {
  id: string;
  title: string;
  symbolName: string;
  symbolType: string | null;
  fields: ImportedFieldSummary[];
};

export type ImportedObjectSummary = {
  id: string;
  name: string;
  fields: ImportedFieldSummary[];
  media: ImportedMediaSummary[];
};

export type ImportedAffectedAreaSummary = {
  id: string;
  name: string;
  areaLabel: string;
  typeLabel: string;
  note: string | null;
  media: ImportedMediaSummary[];
};

export type ImportedLineItemSummary = {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  notes: string | null;
  quantity: string;
  unitLabel: string | null;
};

export type ImportedWallSummary = {
  id: string;
  name: string;
  detailLabel: string;
  detailValue: string;
  note: string | null;
  media: ImportedMediaSummary[];
};

export type ImportedRoomSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  note: string | null;
  wallCount: number;
  objectCount: number;
  stats: ImportedMetric[];
  attributes: ImportedFieldSummary[];
  media: ImportedMediaSummary[];
  lineItems: ImportedLineItemSummary[];
  walls: ImportedWallSummary[];
  affectedAreas: ImportedAffectedAreaSummary[];
  otherObjects: ImportedObjectSummary[];
};

export type ImportedFloorSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  note: string | null;
  roomCount: number;
  objectCount: number;
  stats: ImportedMetric[];
  attributes: ImportedFieldSummary[];
  media: ImportedMediaSummary[];
  lineItems: ImportedLineItemSummary[];
  floorObjects: ImportedObjectSummary[];
  rooms: ImportedRoomSummary[];
};

export type ImportedMagicplanPackage = {
  schemaVersion: string;
  projectId: string;
  planId: string;
  externalReferenceId: string | null;
  projectName: string;
  projectDescription: string;
  measurementUnit: MagicplanUnit;
  measurementUnitLabel: string;
  cloudUrl: string | null;
  address: Address | null;
  userModified: string | null;
  importedAt: string;
  planStats: ImportedMetric[];
  openingsSummary: string;
  projectMedia: ImportedMediaSummary[];
  totals: {
    floors: number;
    rooms: number;
    objects: number;
    forms: number;
    attributes: number;
    media: number;
  };
  forms: ImportedFormGroup[];
  attributes: ImportedAttributeSummary[];
  floors: ImportedFloorSummary[];
};

export type MagicplanLinkState = {
  projectId: string | null;
  planId: string | null;
  lastOpenedAt: string | null;
  importedPackage: ImportedMagicplanPackage | null;
};

export type DispatchJob = {
  id: string;
  jobNumber: string;
  title: string;
  phase: JobPhase;
  priority: JobPriority;
  lossType: LossType;
  propertyType: PropertyType;
  serviceLine: string;
  dispatchWindow: string;
  assignedLead: string;
  insuredName: string;
  carrier: string;
  claimNumber: string;
  contactPhone: string;
  instructions: string;
  address: Address;
  magicplan: MagicplanLinkState;
};

export type MagicplanPayloadFieldValue = {
  has_value: boolean;
  value: string;
  values: string[];
  formatted: string | null;
};

export type MagicplanPayloadFormField = {
  id: string;
  type_as_string: string;
  label: string;
  is_required: boolean;
  value: MagicplanPayloadFieldValue;
};

export type MagicplanPayloadFormSection = {
  id: string;
  name: string;
  fields: MagicplanPayloadFormField[];
};

export type MagicplanPayloadForm = {
  id: string;
  title: string;
  sections: MagicplanPayloadFormSection[];
};

export type MagicplanPayloadFormData = {
  symbol_instance_id: string;
  symbol_type: string | null;
  symbol_name: string;
  forms: MagicplanPayloadForm[];
};

export type MagicplanPayloadMediaFile = {
  id: string;
  filename: string;
  mime_type: string;
  media_type: 'photo' | 'photo_360' | 'video';
  caption: string | null;
  user_created: string;
};

export type MagicplanPayloadAttribute = {
  symbol_instance_id: string;
  symbol_type: string | null;
  symbol_name: string;
  custom_attributes: {
    id: string;
    title: string;
    fields: MagicplanPayloadFormField[];
  };
};

export type MagicplanPayloadValueEntry = {
  id: string;
  value: string;
};

export type MagicplanPayloadLineItem = {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  notes: string | null;
  quantity: number | null;
  unit_symbol: string | null;
  unit_name: string | null;
  sort: number;
};

export type MagicplanPayloadObject = {
  uid: string;
  name: string;
  symbol_id: string;
  wall_uid: string | null;
  media_ids?: string[];
  values: MagicplanPayloadValueEntry[];
};

export type MagicplanPayloadWall = {
  uid: string;
  name: string;
  media_ids?: string[];
  values?: MagicplanPayloadValueEntry[];
};

export type MagicplanPayloadRoom = {
  uid: string;
  name: string;
  image: string | null;
  formatted_dimensions: string | null;
  statistics?: Record<string, number>;
  statistics_formatted?: Record<string, string>;
  quantities?: {
    ceiling_area?: number | null;
    height?: number | null;
  };
  media_ids?: string[];
  affected_areas?: Array<{
    uid: string;
    name: string;
    type: 'floor' | 'wall';
    color: string | null;
    area: number | null;
    media_ids?: string[];
    values?: MagicplanPayloadValueEntry[];
  }>;
  values?: MagicplanPayloadValueEntry[];
  line_items?: MagicplanPayloadLineItem[];
  walls: MagicplanPayloadWall[];
  objects: MagicplanPayloadObject[];
};

export type MagicplanPayloadFloor = {
  uid: string;
  name: string;
  image: string | null;
  statistics?: Record<string, number>;
  statistics_formatted?: Record<string, string>;
  quantities?: {
    ceiling_area?: number | null;
  };
  media_ids?: string[];
  values?: MagicplanPayloadValueEntry[];
  line_items?: MagicplanPayloadLineItem[];
  objects: MagicplanPayloadObject[];
  rooms: MagicplanPayloadRoom[];
};

export type MagicplanPayload = {
  schema_version: string;
  data: {
    id: string;
    plan_id: string;
    external_reference_id: string | null;
    name: string;
    description: string;
    media_ids?: string[];
    media_files?: MagicplanPayloadMediaFile[];
    thumbnail_url: string | null;
    cloud_url: string | null;
    user: {
      id: string;
      email: string;
      firstname: string;
      lastname: string;
    } | null;
    address: {
      street: string | null;
      city: string | null;
      country: string | null;
      postal_code: string | null;
      latitude: string | null;
      longitude: string | null;
    } | null;
    user_created: string;
    user_modified: string;
    archived_at: string | null;
    plan: {
      id: string;
      unit: MagicplanUnit;
      user_created: string;
      user_modified: string;
      plan_data: {
        floor_count: number;
        room_count: number;
        door_count?: number;
        window_count?: number;
        statistics?: Record<string, number>;
        statistics_formatted?: Record<string, string>;
        quantities?: {
          ceiling_area?: number | null;
        };
        floors: MagicplanPayloadFloor[];
      };
      attributes?: MagicplanPayloadAttribute[];
      forms?: MagicplanPayloadFormData[];
    };
  };
};
