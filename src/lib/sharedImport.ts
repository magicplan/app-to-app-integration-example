import { NativeModules, Platform } from 'react-native';

type SharedImportNativeModule = {
  getPendingImport: () => Promise<PendingSharedImport | null>;
  clearPendingImport: () => Promise<void>;
};

export type PendingSharedImport = {
  payload: string;
  bundleDirectory: string | null;
  filenames: string[];
};

const SharedImportModule = NativeModules
  .SharedImportModule as SharedImportNativeModule | undefined;

export async function getPendingSharedImport(): Promise<PendingSharedImport | null> {
  if (Platform.OS !== 'ios' || !SharedImportModule?.getPendingImport) {
    return null;
  }

  return SharedImportModule.getPendingImport();
}

export async function clearPendingSharedImport(): Promise<void> {
  if (Platform.OS !== 'ios' || !SharedImportModule?.clearPendingImport) {
    return;
  }

  await SharedImportModule.clearPendingImport();
}
