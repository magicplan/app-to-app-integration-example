import React, { Fragment } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Card, DetailRow, SectionTitle } from '../components/AppUI';
import { formatAddress, formatImportedDate, pluralize } from '../lib/format';
import {
  DispatchJob,
  ImportedAffectedAreaSummary,
  ImportedFieldSummary,
  ImportedFloorSummary,
  ImportedLineItemSummary,
  ImportedMediaSummary,
  ImportedMetric,
  ImportedObjectSummary,
  ImportedRoomSummary,
  ImportedWallSummary,
} from '../types';
import { fonts, palette, radii, spacing } from '../theme';

type JobDetailScreenProps = {
  job: DispatchJob;
  onBack: () => void;
  onOpenMagicplan: () => void;
};

function OverviewHighlights({
  items,
}: {
  items: Array<{
    label: string;
    value: string;
  }>;
}) {
  return (
    <View style={styles.overviewHighlights}>
      {items.map(item => (
        <View key={item.label} style={styles.overviewHighlightTile}>
          <Text style={styles.overviewHighlightValue}>{item.value}</Text>
          <Text style={styles.overviewHighlightLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

function WorkflowLaunchButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({pressed}) => [
        styles.workflowLaunchButton,
        pressed ? styles.workflowLaunchButtonPressed : null,
      ]}>
      <Text style={styles.workflowLaunchButtonLabel}>{label}</Text>
      <Text style={styles.workflowLaunchButtonChevron}>›</Text>
    </Pressable>
  );
}

function EntityPreview({
  label,
  uri,
  compact = false,
}: {
  label: string;
  uri: string | null;
  compact?: boolean;
}) {
  const sizeStyle = compact ? styles.entityThumbnailCompact : styles.entityThumbnail;

  if (uri) {
    return (
      <View style={[styles.entityThumbnailFrame, sizeStyle]}>
        <Image
          resizeMode="contain"
          source={{uri}}
          style={styles.entityThumbnailImage}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.entityThumbnailFrame,
        styles.entityThumbnailFallback,
        sizeStyle,
      ]}>
      <Text style={styles.entityThumbnailLabel}>{label}</Text>
    </View>
  );
}

function MetricsGrid({
  items,
  compact = false,
}: {
  items: ImportedMetric[];
  compact?: boolean;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={[styles.metricGrid, compact ? styles.metricGridCompact : null]}>
      {items.map(item => (
        <View key={item.id} style={[styles.metricTile, compact ? styles.metricTileCompact : null]}>
          <Text style={styles.metricTileLabel}>{item.label}</Text>
          <Text style={[styles.metricTileValue, compact ? styles.metricTileValueCompact : null]}>
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

function FieldTiles({ fields }: { fields: ImportedFieldSummary[] }) {
  if (fields.length === 0) {
    return null;
  }

  return (
    <View style={styles.fieldTileWrap}>
      {fields.map(field => (
        <View key={field.id} style={styles.fieldTile}>
          <Text style={styles.fieldTileLabel}>{field.label}</Text>
          <Text style={styles.fieldTileValue}>{field.value}</Text>
        </View>
      ))}
    </View>
  );
}

function promoteMetricFields(
  metrics: ImportedMetric[],
  fields: ImportedFieldSummary[],
  idsToPromote: string[],
): {
  promotedMetrics: ImportedMetric[];
  remainingFields: ImportedFieldSummary[];
} {
  const promotedIds = new Set(idsToPromote);
  const existingMetricIds = new Set(metrics.map(metric => metric.id));
  const promotedMetrics: ImportedMetric[] = [];
  const remainingFields: ImportedFieldSummary[] = [];

  fields.forEach(field => {
    if (promotedIds.has(field.id) && !existingMetricIds.has(field.id)) {
      promotedMetrics.push({
        id: field.id,
        label: field.label,
        value: field.value,
      });
      return;
    }

    remainingFields.push(field);
  });

  return {
    promotedMetrics,
    remainingFields,
  };
}

function mediaTypeLabel(media: ImportedMediaSummary): string {
  if (media.mediaType === 'photo_360') {
    return '360';
  }

  if (media.mediaType === 'video') {
    return 'Video';
  }

  return 'Photo';
}

function MediaStrip({
  items,
  title,
  compact = false,
}: {
  items: ImportedMediaSummary[];
  title?: string;
  compact?: boolean;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={compact ? styles.inlineMediaSection : styles.infoSection}>
      {title ? <Text style={styles.infoSectionTitle}>{title}</Text> : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.mediaStrip,
          compact ? styles.mediaStripCompact : null,
        ]}>
        {items.map(item => {
          const typeLabel = mediaTypeLabel(item);
          const isImage =
            item.uri != null && item.mimeType.startsWith('image/');
          const caption =
            item.caption || (item.isAvailable ? null : 'Awaiting shared file');

          return (
            <View
              key={item.id}
              style={[styles.mediaCard, compact ? styles.mediaCardCompact : null]}>
              {isImage ? (
                <Image source={{uri: item.uri ?? undefined}} style={styles.mediaImage} />
              ) : (
                <View style={styles.mediaPlaceholder}>
                  <Text style={styles.mediaPlaceholderText}>{typeLabel}</Text>
                </View>
              )}

              {caption ? (
                <Text numberOfLines={1} style={styles.mediaMeta}>
                  {caption}
                </Text>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function LineItemTable({
  items,
  title = 'Scope of Work',
}: {
  items: ImportedLineItemSummary[];
  title?: string;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.infoSection}>
      <Text style={styles.infoSectionTitle}>{title}</Text>
      <View style={styles.lineItemTable}>
        <View style={styles.lineItemHeaderRow}>
          <Text style={[styles.lineItemHeaderCell, styles.lineItemCodeCol]}>Code</Text>
          <Text style={[styles.lineItemHeaderCell, styles.lineItemNameCol]}>Item</Text>
          <Text style={[styles.lineItemHeaderCell, styles.lineItemQtyCol]}>Qty</Text>
          <Text style={[styles.lineItemHeaderCell, styles.lineItemUnitCol]}>Unit</Text>
        </View>
        {items.map(item => (
          <View key={item.id}>
            <View style={styles.lineItemRow}>
              <Text style={[styles.lineItemCode, styles.lineItemCodeCol]}>
                {item.sku ?? '—'}
              </Text>
              <View style={styles.lineItemNameCol}>
                <Text style={styles.lineItemName}>{item.name}</Text>
                {item.description ? (
                  <Text style={styles.lineItemDescription} numberOfLines={2}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.lineItemQty, styles.lineItemQtyCol]}>
                {item.quantity}
              </Text>
              <Text style={[styles.lineItemUnit, styles.lineItemUnitCol]}>
                {item.unitLabel ?? ''}
              </Text>
            </View>
            {item.notes ? (
              <View style={styles.lineItemNotesRow}>
                <Text style={styles.lineItemNotes}>{item.notes}</Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function ObjectList({
  title,
  objects,
}: {
  title: string;
  objects: ImportedObjectSummary[];
}) {
  if (objects.length === 0) {
    return null;
  }

  return (
    <View style={styles.infoSection}>
      <Text style={styles.infoSectionTitle}>{title}</Text>
      <View style={styles.listStack}>
        {objects.map(object => (
          <View key={object.id} style={styles.listRow}>
            <View style={styles.listRowCopy}>
              <Text style={styles.listRowTitle}>{object.name}</Text>
              {object.fields.length > 0 ? (
                <Text style={styles.listRowCaption}>
                  {object.fields.map(field => `${field.label}: ${field.value}`).join(' · ')}
                </Text>
              ) : (
                <Text style={styles.listRowCaption}>Captured in the plan</Text>
              )}
              <MediaStrip items={object.media} compact />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function AffectedAreaList({
  areas,
}: {
  areas: ImportedAffectedAreaSummary[];
}) {
  if (areas.length === 0) {
    return null;
  }

  return (
    <View style={styles.infoSection}>
      <Text style={styles.infoSectionTitle}>Affected Areas</Text>
      <View style={styles.affectedAreaStack}>
        {areas.map(area => (
          <View key={area.id} style={styles.affectedAreaCard}>
            <View style={styles.affectedAreaMarker} />
            <View style={styles.affectedAreaCopy}>
              <View style={styles.affectedAreaHeader}>
                <View style={styles.affectedAreaHeaderCopy}>
                  <Text style={styles.affectedAreaTitle}>{area.name}</Text>
                  <Text style={styles.affectedAreaMeta}>{area.typeLabel}</Text>
                </View>
                <Text style={styles.affectedAreaSize}>{area.areaLabel}</Text>
              </View>
              {area.note ? <Text style={styles.affectedAreaNote}>{area.note}</Text> : null}
              <MediaStrip items={area.media} compact />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function WallList({ walls }: { walls: ImportedWallSummary[] }) {
  if (walls.length === 0) {
    return null;
  }

  return (
    <View style={styles.infoSection}>
      <Text style={styles.infoSectionTitle}>Walls</Text>
      <View style={styles.wallStack}>
        {walls.map(wall => (
          <View key={wall.id} style={styles.wallCard}>
            <View style={styles.wallCardHeader}>
              <View style={styles.wallCardCopy}>
                <Text style={styles.wallCardTitle}>{wall.name}</Text>
                <Text style={styles.wallCardMeta}>{wall.detailLabel}</Text>
              </View>
              <Text style={styles.wallCardValue}>{wall.detailValue}</Text>
            </View>
            {wall.note ? <Text style={styles.wallCardNote}>Notes: {wall.note}</Text> : null}
            {wall.media.length > 0 ? (
              <MediaStrip items={wall.media} compact />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function renderRoomCard(room: ImportedRoomSummary) {
  const summary = [
    pluralize(room.wallCount, 'wall'),
    room.affectedAreas.length > 0
      ? pluralize(room.affectedAreas.length, 'affected area')
      : null,
    room.otherObjects.length > 0
      ? pluralize(room.otherObjects.length, 'other object')
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const {promotedMetrics: promotedRoomMetrics, remainingFields: roomAttributeFields} =
    promoteMetricFields(room.stats, room.attributes, ['ceilingHeight']);

  return (
      <View key={room.id} style={styles.roomCard}>
      <View style={styles.entityHeader}>
        <EntityPreview label="Room preview" uri={room.imageUrl} compact />
        <View style={styles.entityCopy}>
          <Text style={styles.roomTitle}>{room.name}</Text>
          <Text style={styles.entityCaption}>{summary || 'Room captured in magicplan'}</Text>
        </View>
      </View>

      <MetricsGrid items={[...room.stats, ...promotedRoomMetrics]} compact />
      {room.note ? (
        <View style={styles.noteBlock}>
          <Text style={styles.noteLabel}>Room notes</Text>
          <Text style={styles.noteText}>{room.note}</Text>
        </View>
      ) : null}
      <MediaStrip items={room.media} title="Media" compact />
      <LineItemTable items={room.lineItems} />

      {roomAttributeFields.length > 0 ? (
        <View style={styles.infoSection}>
          <Text style={styles.infoSectionTitle}>Other attributes</Text>
          <FieldTiles fields={roomAttributeFields} />
        </View>
      ) : null}

      <WallList walls={room.walls} />
      <AffectedAreaList areas={room.affectedAreas} />
      <ObjectList title="Other objects" objects={room.otherObjects} />
    </View>
  );
}

function renderFloorCard(floor: ImportedFloorSummary) {
  const summary = pluralize(floor.roomCount, 'room');
  const {promotedMetrics: promotedFloorMetrics, remainingFields: floorAttributeFields} =
    promoteMetricFields(floor.stats, floor.attributes, ['ceilingHeight']);

  return (
    <Card key={floor.id} style={styles.floorCard}>
      <View style={styles.entityHeader}>
        <EntityPreview label="Floor preview" uri={floor.imageUrl} />
        <View style={styles.entityCopy}>
          <Text style={styles.floorTitle}>{floor.name}</Text>
          <Text style={styles.entityCaption}>{summary}</Text>
        </View>
      </View>

      <MetricsGrid items={[...floor.stats, ...promotedFloorMetrics]} />
      {floor.note ? (
        <View style={styles.noteBlock}>
          <Text style={styles.noteLabel}>Floor notes</Text>
          <Text style={styles.noteText}>{floor.note}</Text>
        </View>
      ) : null}
      <MediaStrip items={floor.media} title="Media" />
      <LineItemTable items={floor.lineItems} />

      {floorAttributeFields.length > 0 ? (
        <View style={styles.infoSection}>
          <Text style={styles.infoSectionTitle}>Floor details</Text>
          <FieldTiles fields={floorAttributeFields} />
        </View>
      ) : null}

      <ObjectList title="Floor objects" objects={floor.floorObjects} />

      <View style={styles.infoSection}>
        <Text style={styles.infoSectionTitle}>Rooms</Text>
        <View style={styles.roomStack}>{floor.rooms.map(renderRoomCard)}</View>
      </View>
    </Card>
  );
}

export function JobDetailScreen({
  job,
  onBack,
  onOpenMagicplan,
}: JobDetailScreenProps) {
  const importedPackage = job.magicplan.importedPackage;
  const hasCapturedForms = Boolean(
    importedPackage &&
      (importedPackage.forms.length > 0 || importedPackage.attributes.length > 0),
  );
  const importedOverviewItems = importedPackage
    ? [
        {label: 'Floors', value: String(importedPackage.totals.floors)},
        {label: 'Rooms', value: String(importedPackage.totals.rooms)},
        {label: 'Forms', value: String(importedPackage.totals.forms)},
        {label: 'Media', value: String(importedPackage.totals.media)},
      ]
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonLabel}>Back</Text>
          </Pressable>
          <View style={styles.headerTopRow}>
            <Text style={styles.headerKicker}>{job.jobNumber}</Text>
            <View style={styles.headerChipRow}>
              <Badge label={job.lossType} tone="accent" />
              <Badge
                label={job.priority}
                tone={job.priority === 'Emergency' ? 'danger' : 'warning'}
              />
            </View>
          </View>
          <Text style={styles.headerTitle}>{job.title}</Text>
          <Text style={styles.headerSubtitle}>
            {job.serviceLine} · {job.assignedLead}
          </Text>
          <Text style={styles.headerMeta}>{job.dispatchWindow}</Text>
        </View>

        <Card style={styles.summaryCard}>
          <View style={styles.summaryGrid}>
            <DetailRow
              label="Insured"
              style={styles.summaryGridItem}
              value={job.insuredName}
            />
            <DetailRow
              label="Carrier"
              style={styles.summaryGridItem}
              value={job.carrier}
            />
            <DetailRow
              label="Claim"
              style={styles.summaryGridItem}
              value={job.claimNumber}
            />
            <DetailRow
              label="Contact"
              style={styles.summaryGridItem}
              value={job.contactPhone}
            />
            <DetailRow
              label="Property"
              style={styles.summaryGridItem}
              value={job.propertyType}
            />
            <DetailRow
              label="Address"
              style={styles.summaryGridItemWide}
              value={formatAddress(job.address)}
            />
          </View>

          <View style={[styles.instructionsBox, styles.summaryInstructionsBox]}>
            <Text style={styles.instructionsLabel}>Dispatch notes</Text>
            <Text style={[styles.instructionsText, styles.summaryInstructionsText]}>
              {job.instructions}
            </Text>
          </View>
        </Card>

        {importedPackage ? (
          <Fragment>
            <SectionTitle title="Project Summary" />
            <Card style={styles.sectionCard}>
              <View style={styles.projectHero}>
                <View style={styles.projectHeroCopy}>
                  <Text style={styles.projectHeroLabel}>From magicplan</Text>
                  <Text style={styles.projectHeroTitle}>{importedPackage.projectName}</Text>
                  <Text style={styles.projectHeroMeta}>
                    Updated {formatImportedDate(importedPackage.userModified)}
                  </Text>
                </View>
              </View>

              <OverviewHighlights items={importedOverviewItems} />

              <View style={styles.summaryGrid}>
                <DetailRow
                  label="Property location"
                  style={styles.summaryGridItemWide}
                  value={formatAddress(importedPackage.address)}
                />
                <DetailRow
                  label="Coverage"
                  style={styles.summaryGridItem}
                  value={`${pluralize(importedPackage.totals.floors, 'floor')} · ${pluralize(
                    importedPackage.totals.rooms,
                    'room',
                  )}`}
                />
                <DetailRow
                  label="Captured content"
                  style={styles.summaryGridItem}
                  value={`${pluralize(importedPackage.totals.forms, 'form')} · ${pluralize(
                    importedPackage.totals.attributes,
                    'note',
                  )} · ${pluralize(importedPackage.totals.objects, 'object')} · ${pluralize(
                    importedPackage.totals.media,
                    'media item',
                  )}`}
                />
                <DetailRow
                  label="Openings"
                  style={styles.summaryGridItem}
                  value={importedPackage.openingsSummary}
                />
              </View>
              <MetricsGrid items={importedPackage.planStats} />
              <MediaStrip items={importedPackage.projectMedia} title="Media" />
              <View style={styles.instructionsBox}>
                <Text style={styles.instructionsLabel}>Project notes</Text>
                <Text style={styles.instructionsText}>{importedPackage.projectDescription}</Text>
              </View>
            </Card>

            <Card style={styles.workflowCard}>
              <View style={styles.workflowRow}>
                <View style={styles.workflowCopy}>
                  <Text style={styles.workflowTitle}>Sketch and document with magicplan</Text>
                  <Text style={styles.workflowCaption}>
                    Capture the sketch and notes in magicplan, then tap "Share to customer app".
                  </Text>
                </View>
              </View>

              <WorkflowLaunchButton
                label={
                  job.magicplan.projectId
                    ? 'Open linked project in magicplan'
                    : 'Create and open in magicplan'
                }
                onPress={onOpenMagicplan}
              />
            </Card>

            {hasCapturedForms ? (
              <Fragment>
                <SectionTitle title="Forms" />
                <View style={styles.stack}>
                  {importedPackage.forms.map(formGroup => (
                    <Card key={formGroup.symbolInstanceId} style={styles.sectionCard}>
                      <Text style={styles.groupTitle}>{formGroup.symbolName}</Text>
                      <Text style={styles.groupCaption}>{pluralize(formGroup.forms.length, 'form')}</Text>
                      <View style={styles.innerStack}>
                        {formGroup.forms.map(form => (
                          <View key={form.id} style={styles.formBlock}>
                            <Text style={styles.formTitle}>{form.title}</Text>
                            {form.sections.map(section => (
                              <View key={section.id} style={styles.sectionBlock}>
                                {section.name ? (
                                  <Text style={styles.formSectionName}>{section.name}</Text>
                                ) : null}
                                {section.fields.map(field => (
                                  <DetailRow
                                    key={field.id}
                                    label={field.label}
                                    value={field.value}
                                  />
                                ))}
                              </View>
                            ))}
                          </View>
                        ))}
                      </View>
                    </Card>
                  ))}

                  {importedPackage.attributes.map(attribute => (
                    <Card key={attribute.id} style={styles.sectionCard}>
                      <Text style={styles.groupTitle}>{attribute.title}</Text>
                      <Text style={styles.groupCaption}>Location: {attribute.symbolName}</Text>
                      <View style={styles.innerStack}>
                        {attribute.fields.map(field => (
                          <DetailRow key={field.id} label={field.label} value={field.value} />
                        ))}
                      </View>
                    </Card>
                  ))}
                </View>
              </Fragment>
            ) : null}

            <SectionTitle title="Floors and Rooms" />
            <View style={styles.stack}>{importedPackage.floors.map(renderFloorCard)}</View>

          </Fragment>
        ) : (
          <Fragment>
            <Card style={styles.workflowCard}>
              <View style={styles.workflowRow}>
                <View style={styles.workflowCopy}>
                  <Text style={styles.workflowTitle}>Sketch and document with magicplan</Text>
                  <Text style={styles.workflowCaption}>
                    Capture the sketch and notes in magicplan, then tap "Share to customer app".
                  </Text>
                </View>
              </View>

              <WorkflowLaunchButton
                label={
                  job.magicplan.projectId
                    ? 'Open linked project in magicplan'
                    : 'Create and open in magicplan'
                }
                onPress={onOpenMagicplan}
              />
            </Card>

            <Card style={styles.waitingCard}>
              <Text style={styles.waitingTitle}>No magicplan share yet</Text>
              <Text style={styles.waitingText}>
                After the field team shares back from magicplan, this screen will show the latest
                rooms, forms, photos, and notes.
              </Text>
            </Card>
          </Fragment>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.cloud,
  },
  scrollView: {
    flex: 1,
    backgroundColor: palette.cloud,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  header: {
    gap: 4,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backButtonLabel: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
  },
  headerKicker: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  headerChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  headerTitle: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 35,
  },
  headerSubtitle: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 20,
  },
  headerMeta: {
    color: palette.moss,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 19,
  },
  summaryCard: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DE',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
    rowGap: spacing.md,
  },
  summaryGridItem: {
    flexBasis: '46%',
    flexGrow: 1,
    minWidth: 150,
  },
  summaryGridItemWide: {
    width: '100%',
  },
  instructionsBox: {
    backgroundColor: '#F3F6F2',
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 6,
  },
  summaryInstructionsBox: {
    padding: spacing.sm,
    gap: 4,
  },
  instructionsLabel: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  instructionsText: {
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  summaryInstructionsText: {
    fontSize: 14,
    lineHeight: 20,
  },
  workflowCard: {
    gap: spacing.sm,
    paddingVertical: spacing.md,
    backgroundColor: '#F7FAF8',
    borderColor: '#D6E0DA',
  },
  workflowRowDisabled: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  workflowRow: {
    gap: 4,
  },
  workflowCopy: {
    flex: 1,
    gap: 4,
  },
  workflowTitleDisabled: {
    color: palette.smoke,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  workflowCaptionDisabled: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  workflowDivider: {
    height: 1,
    backgroundColor: palette.border,
  },
  workflowTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  workflowCaption: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  workflowButton: {
    marginTop: 2,
  },
  workflowLaunchButton: {
    marginTop: 2,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#D4DED8',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  workflowLaunchButtonPressed: {
    opacity: 0.84,
  },
  workflowLaunchButtonLabel: {
    flex: 1,
    color: palette.spruce,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
  },
  workflowLaunchButtonChevron: {
    color: palette.moss,
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 24,
  },
  sectionCard: {
    gap: spacing.md,
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DE',
  },
  projectHero: {
    gap: spacing.sm,
  },
  projectHeroCopy: {
    gap: 4,
  },
  projectHeroLabel: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  projectHeroTitle: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 32,
  },
  projectHeroMeta: {
    color: palette.moss,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 19,
  },
  overviewHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  overviewHighlightTile: {
    minWidth: 74,
    flexGrow: 1,
    backgroundColor: '#EEF4F0',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#DCE5DF',
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    gap: 2,
    alignItems: 'center',
  },
  overviewHighlightValue: {
    color: palette.clayDeep,
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28,
  },
  overviewHighlightLabel: {
    color: palette.moss,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.45,
    textTransform: 'uppercase',
  },
  stack: {
    gap: spacing.md,
  },
  innerStack: {
    gap: spacing.md,
  },
  groupTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  groupCaption: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  formBlock: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#E7ECE8',
  },
  formTitle: {
    color: palette.clayDeep,
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  formSectionName: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    textTransform: 'uppercase',
  },
  floorCard: {
    gap: spacing.md,
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DE',
  },
  entityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  entityCopy: {
    flex: 1,
    gap: 4,
  },
  entityCaption: {
    color: '#55615D',
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  floorTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 22,
  },
  roomTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 19,
  },
  entityThumbnail: {
    width: 184,
    height: 184,
  },
  entityThumbnailCompact: {
    width: 156,
    height: 156,
  },
  entityThumbnailFrame: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#DFE6E1',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    padding: 4,
  },
  entityThumbnailFallback: {
    borderStyle: 'dashed',
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  entityThumbnailImage: {
    width: '100%',
    height: '100%',
    borderRadius: radii.sm,
    backgroundColor: '#FFFFFF',
  },
  entityThumbnailLabel: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  metricGridCompact: {
    gap: spacing.xs,
  },
  metricTile: {
    minWidth: 112,
    flexGrow: 1,
    backgroundColor: '#F4F7F5',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#DEE6E1',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 2,
  },
  metricTileCompact: {
    minWidth: 104,
  },
  metricTileLabel: {
    color: palette.moss,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  metricTileValue: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
    lineHeight: 20,
  },
  metricTileValueCompact: {
    fontSize: 15,
    lineHeight: 18,
  },
  infoSection: {
    gap: spacing.sm,
  },
  inlineMediaSection: {
    marginTop: spacing.xs,
  },
  infoSectionTitle: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  fieldTileWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fieldTile: {
    minWidth: 120,
    flexGrow: 1,
    backgroundColor: '#F4F7F5',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  fieldTileLabel: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  fieldTileValue: {
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 18,
  },
  mediaStrip: {
    gap: spacing.sm,
  },
  mediaStripCompact: {
    paddingTop: spacing.xs,
  },
  mediaCard: {
    width: 108,
    gap: 6,
  },
  mediaCardCompact: {
    width: 88,
  },
  mediaImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radii.sm,
    backgroundColor: '#EEF3F0',
  },
  mediaPlaceholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radii.sm,
    backgroundColor: '#EEF3F0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  mediaPlaceholderText: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  mediaMeta: {
    color: '#55615D',
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  noteBlock: {
    backgroundColor: '#F3F6F2',
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 6,
  },
  noteLabel: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  noteText: {
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  roomStack: {
    gap: spacing.sm,
  },
  roomCard: {
    gap: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: '#FBFCFB',
    borderWidth: 1,
    borderColor: '#E0E7E2',
    padding: spacing.md,
  },
  lineItemTable: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: '#DEE6E1',
    overflow: 'hidden',
  },
  lineItemHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#EEF3F0',
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    gap: spacing.xs,
  },
  lineItemHeaderCell: {
    color: palette.moss,
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  lineItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    gap: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5ECE8',
  },
  lineItemNotesRow: {
    paddingHorizontal: spacing.sm,
    paddingBottom: 8,
  },
  lineItemNameCol: {
    flex: 1,
  },
  lineItemCodeCol: {
    width: 92,
  },
  lineItemQtyCol: {
    width: 52,
    textAlign: 'right',
  },
  lineItemUnitCol: {
    width: 36,
  },
  lineItemName: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 18,
  },
  lineItemCode: {
    color: '#000000',
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 18,
  },
  lineItemDescription: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  lineItemQty: {
    color: palette.ink,
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 18,
  },
  lineItemUnit: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  lineItemNotes: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    marginLeft: 92 + spacing.xs,
  },
  listStack: {
    gap: spacing.xs,
  },
  wallStack: {
    gap: spacing.xs,
  },
  wallCard: {
    borderRadius: radii.sm,
    backgroundColor: '#F6F9F7',
    borderWidth: 1,
    borderColor: '#DEE6E1',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  wallCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  wallCardCopy: {
    flex: 1,
    gap: 2,
  },
  wallCardTitle: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
  },
  wallCardValue: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 16,
    lineHeight: 20,
    textAlign: 'right',
  },
  wallCardMeta: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  wallCardNote: {
    color: '#55615D',
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  affectedAreaStack: {
    gap: spacing.xs,
  },
  affectedAreaCard: {
    flexDirection: 'row',
    borderRadius: radii.sm,
    backgroundColor: '#FFF8DD',
    borderWidth: 1,
    borderColor: '#EAD99A',
    overflow: 'hidden',
  },
  affectedAreaMarker: {
    width: 8,
    backgroundColor: palette.warning,
  },
  affectedAreaCopy: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: 6,
  },
  affectedAreaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  affectedAreaHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  affectedAreaTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  affectedAreaMeta: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  affectedAreaSize: {
    color: palette.clayDeep,
    fontFamily: fonts.heading,
    fontSize: 16,
    lineHeight: 20,
  },
  affectedAreaNote: {
    color: '#5E4A1A',
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  listRow: {
    borderRadius: radii.sm,
    backgroundColor: '#F4F7F5',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  listRowCopy: {
    gap: 4,
  },
  listRowTitle: {
    color: palette.ink,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
  },
  listRowCaption: {
    color: '#55615D',
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  waitingCard: {
    gap: spacing.sm,
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DE',
  },
  waitingTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 21,
  },
  waitingText: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
});
