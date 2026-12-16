import { createMultipleTypes } from '@/functions/createTypes';
import { BudgetLines, BudgetLine, TransactionList, Transaction } from '@fairgarden/design/data/ledger';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  BudgetLines,
  BudgetLine,
  TransactionList,
  Transaction,
});

export const TypesLedger = types;
export const TypesLedgerAdditional = AdditionalTypes;
