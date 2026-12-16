import { createMultipleTypes } from '@/functions/createTypes';
import {
  TransactionList,
  Transaction,
} from '@fairgarden/design/email/transaction-list';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  TransactionList,
  Transaction,
});

export const TypesEmailTransactionList = types;
export const TypesEmailTransactionListAdditional = AdditionalTypes;
