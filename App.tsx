import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createSeedJobs } from './src/data/seedJobs';
import { applyImportedPayloadToJobs, parseMagicplanPayload } from './src/lib/importMagicplan';
import { buildMagicplanUrlForJob, isImportCallbackUrl } from './src/lib/magicplan';
import {
  clearPendingSharedImport,
  getPendingSharedImport,
} from './src/lib/sharedImport';
import { JobsScreen } from './src/screens/JobsScreen';
import { JobDetailScreen } from './src/screens/JobDetailScreen';
import { DispatchJob } from './src/types';
import { palette } from './src/theme';

const STORAGE_KEY = '@field-app/jobs-v4';

function App() {
  const [jobs, setJobs] = useState<DispatchJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const jobsRef = useRef<DispatchJob[]>([]);

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    async function hydrateJobs() {
      try {
        const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
        if (!storedValue) {
          setJobs(createSeedJobs());
          return;
        }

        setJobs(JSON.parse(storedValue) as DispatchJob[]);
      } catch {
        setJobs(createSeedJobs());
      } finally {
        setIsHydrated(true);
      }
    }

    hydrateJobs();
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(jobs)).catch(() => {
      // Keep the demo resilient even if persistence fails.
    });
  }, [isHydrated, jobs]);

  const consumePendingImport = useCallback(async () => {
    try {
      const pendingImport = await getPendingSharedImport();
      if (!pendingImport) {
        return;
      }

      const payload = parseMagicplanPayload(pendingImport.payload);
      const { jobs: updatedJobs, matchedJobId } = applyImportedPayloadToJobs(
        jobsRef.current,
        payload,
        new Date().toISOString(),
        {
          bundleDirectory: pendingImport.bundleDirectory,
          availableFilenames: pendingImport.filenames,
        },
      );

      await clearPendingSharedImport();

      if (!matchedJobId) {
        Alert.alert(
          'Package received',
          'The shared magicplan package did not match a local job in this demo app.',
        );
        return;
      }

      setJobs(updatedJobs);
      setSelectedJobId(matchedJobId);
    } catch (error) {
      console.warn('Field App import failed.', error);
      await clearPendingSharedImport();
      Alert.alert(
        'Import unavailable',
        'The shared package could not be read. Try sharing it again from magicplan.',
      );
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const runPendingImport = () => {
      consumePendingImport().catch(() => {
        // Alert handling happens inside the import flow.
      });
    };

    runPendingImport();

    const appStateSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        runPendingImport();
      }
    });

    const urlSubscription = Linking.addEventListener('url', event => {
      if (isImportCallbackUrl(event.url)) {
        runPendingImport();
      }
    });

    return () => {
      appStateSubscription.remove();
      urlSubscription.remove();
    };
  }, [consumePendingImport, isHydrated]);

  const selectedJob = useMemo(
    () => jobs.find(job => job.id === selectedJobId) ?? null,
    [jobs, selectedJobId],
  );

  const handleOpenMagicplan = useCallback(async (job: DispatchJob) => {
    try {
      await Linking.openURL(buildMagicplanUrlForJob(job));

      setJobs(currentJobs =>
        currentJobs.map(currentJob =>
          currentJob.id === job.id
            ? {
                ...currentJob,
                phase:
                  currentJob.phase === 'Field Review Ready'
                    ? currentJob.phase
                    : 'Awaiting Sketch',
                magicplan: {
                  ...currentJob.magicplan,
                  lastOpenedAt: new Date().toISOString(),
                },
              }
            : currentJob,
        ),
      );
    } catch {
      Alert.alert(
        'magicplan not available',
        'Install magicplan on this device to launch the handoff workflow.',
      );
    }
  }, []);

  const handleResetDemoData = useCallback(() => {
    Alert.alert(
      'Restore sample jobs?',
      'This will replace the local demo data with the original seeded jobs.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Restore',
          style: 'destructive',
          onPress: () => {
            setSelectedJobId(null);
            setJobs(createSeedJobs());
          },
        },
      ],
    );
  }, []);

  if (!isHydrated) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingScreen}>
          <StatusBar barStyle="light-content" />
          <ActivityIndicator size="large" color={palette.cloud} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={palette.cloud}
      />
      {selectedJob ? (
        <JobDetailScreen
          job={selectedJob}
          onBack={() => setSelectedJobId(null)}
          onOpenMagicplan={() => {
            handleOpenMagicplan(selectedJob).catch(() => {
              // Alerts are surfaced inside the launch helper.
            });
          }}
        />
      ) : (
        <JobsScreen
          jobs={jobs}
          onResetDemoData={handleResetDemoData}
          onSelectJob={setSelectedJobId}
        />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: palette.spruce,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default App;
