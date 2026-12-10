import { createMultipleTypes } from '@/functions/createTypes';
import {
  Table,
  TableCaption,
  TableHead,
  TableBody,
  TableFoot,
  TableRow,
  TableHeaderCell,
  TableCell,
} from '@fairgarden/design/email/table';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Table,
  TableCaption,
  TableHead,
  TableBody,
  TableFoot,
  TableRow,
  TableHeaderCell,
  TableCell,
});

export const TypesEmailTable = types;
export const TypesEmailTableAdditional = AdditionalTypes;
