import type { SQLiteDatabase } from 'expo-sqlite';

import { runDatabaseTransaction } from '../transactions';

describe('runDatabaseTransaction', () => {
  const operation = jest.fn(async () => undefined);

  beforeEach(() => {
    operation.mockClear();
  });

  it('uses the web-compatible transaction helper in browsers', async () => {
    const database = {
      withTransactionAsync: jest.fn(async (task) => task()),
      withExclusiveTransactionAsync: jest.fn(),
    } as unknown as SQLiteDatabase;

    await runDatabaseTransaction(database, operation, 'web');

    expect(database.withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(database.withExclusiveTransactionAsync).not.toHaveBeenCalled();
    expect(operation).toHaveBeenCalledWith(database);
  });

  it('keeps exclusive transactions on iOS and Android', async () => {
    const transaction = {} as SQLiteDatabase;
    const database = {
      withTransactionAsync: jest.fn(),
      withExclusiveTransactionAsync: jest.fn(async (task) => task(transaction)),
    } as unknown as SQLiteDatabase;

    await runDatabaseTransaction(database, operation, 'ios');

    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(database.withTransactionAsync).not.toHaveBeenCalled();
    expect(operation).toHaveBeenCalledWith(transaction);
  });
});
