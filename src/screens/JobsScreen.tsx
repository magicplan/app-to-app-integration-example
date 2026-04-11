import React, { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Card } from '../components/AppUI';
import { formatAddress } from '../lib/format';
import { DispatchJob } from '../types';
import { fonts, palette, radii, spacing } from '../theme';

type JobsScreenProps = {
  jobs: DispatchJob[];
  onResetDemoData: () => void;
  onSelectJob: (jobId: string) => void;
};

const phaseTones: Record<
  DispatchJob['phase'],
  'neutral' | 'warning' | 'success'
> = {
  Dispatched: 'neutral',
  'Awaiting Sketch': 'warning',
  'Field Review Ready': 'success',
};

const phaseLabels: Record<DispatchJob['phase'], string> = {
  Dispatched: 'Dispatched',
  'Awaiting Sketch': 'Awaiting package',
  'Field Review Ready': 'Package received',
};

export function JobsScreen({
  jobs,
  onResetDemoData,
  onSelectJob,
}: JobsScreenProps) {
  const metrics = useMemo(() => {
    const dispatched = jobs.filter(job => job.phase === 'Dispatched').length;
    const awaitingSketch = jobs.filter(
      job => job.phase === 'Awaiting Sketch',
    ).length;
    const reviewReady = jobs.filter(
      job => job.phase === 'Field Review Ready',
    ).length;

    return [
      { label: 'Dispatched', value: dispatched },
      { label: 'Awaiting package', value: awaitingSketch },
      { label: 'Package received', value: reviewReady },
    ];
  }, [jobs]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={jobs}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Text style={styles.screenTitle}>Jobs</Text>
              <Pressable
                accessibilityRole="button"
                onPress={onResetDemoData}
                style={({pressed}) => [
                  styles.restoreButton,
                  pressed ? styles.restoreButtonPressed : null,
                ]}>
                <Text style={styles.restoreButtonText}>Restore sample jobs</Text>
              </Pressable>
            </View>

            <View style={styles.metricRow}>
              {metrics.map(metric => (
                <Card key={metric.label} style={styles.metricCard}>
                  <Text style={styles.metricValue}>{metric.value}</Text>
                  <Text style={styles.metricLabel}>{metric.label}</Text>
                </Card>
              ))}
            </View>

          </View>
        }
        renderItem={({item}) => {
          const hasImportedPackage = item.magicplan.importedPackage != null;

          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => onSelectJob(item.id)}
              style={({pressed}) => [styles.cardPressable, pressed ? styles.cardPressed : null]}>
              <Card style={styles.jobCard}>
                <View style={styles.jobCardHeader}>
                  <View style={styles.jobNumberWrap}>
                    <Text style={styles.jobNumber}>{item.jobNumber}</Text>
                    <Text style={styles.jobTitle}>{item.title}</Text>
                  </View>
                  <Badge label={phaseLabels[item.phase]} tone={phaseTones[item.phase]} />
                </View>

                <View style={styles.jobMetaWrap}>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Service line</Text>
                    <Text style={styles.metaValue}>{item.serviceLine}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Dispatch window</Text>
                    <Text style={styles.metaValue}>{item.dispatchWindow}</Text>
                  </View>
                </View>

                <Text style={styles.jobAddress}>{formatAddress(item.address)}</Text>

                <View style={styles.chipRow}>
                  <Badge label={item.lossType} tone="accent" />
                  <Badge label={item.priority} tone={item.priority === 'Emergency' ? 'danger' : 'warning'} />
                  <Badge label={item.propertyType} />
                  {item.magicplan.projectId ? <Badge label="Linked to magicplan" tone="success" /> : null}
                  {hasImportedPackage ? <Badge label="Latest package received" tone="success" /> : null}
                </View>
              </Card>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.cloud,
  },
  content: {
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  header: {
    gap: spacing.lg,
    paddingBottom: spacing.sm,
    marginTop: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  screenTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 30,
  },
  metricRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricCard: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: '#F9F5EE',
  },
  metricValue: {
    color: palette.ink,
    fontFamily: fonts.display,
    fontSize: 26,
  },
  metricLabel: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  restoreButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: '#ECE4D8',
  },
  restoreButtonPressed: {
    opacity: 0.84,
  },
  restoreButtonText: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  cardPressable: {
    marginTop: spacing.xs,
  },
  cardPressed: {
    opacity: 0.94,
  },
  jobCard: {
    gap: spacing.md,
  },
  jobCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  jobNumberWrap: {
    flex: 1,
    gap: 4,
  },
  jobNumber: {
    color: palette.clayDeep,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  jobTitle: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
  },
  jobMetaWrap: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  metaItem: {
    flex: 1,
    gap: 4,
  },
  metaLabel: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  metaValue: {
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  jobAddress: {
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
