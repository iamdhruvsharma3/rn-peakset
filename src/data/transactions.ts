import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

type SupportedPlatform = 'web' | 'ios' | 'android' | string;

/**
 * Expo SQLite does not implement exclusive transactions in its web worker.
 * Keep native's stronger isolation while using the supported transaction API
 * for browser previews and installed PWAs.
 */
export async function runDatabaseTransaction(
  database: SQLiteDatabase,
  operation: (transaction: SQLiteDatabase) => Promise<void>,
  platform: SupportedPlatform = Platform.OS,
): Promise<void> {
  if (platform === 'web') {
    await database.withTransactionAsync(() => operation(database));
    return;
  }

  await database.withExclusiveTransactionAsync(operation);
}
