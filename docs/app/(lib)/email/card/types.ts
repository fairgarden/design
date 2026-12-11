import { createMultipleTypes } from '@/functions/createTypes';
import {
  Card,
  CardMedia,
  CardKicker,
  CardTitle,
  CardTitleLink,
  CardMeta,
  CardBody,
  CardFooter,
} from '@fairgarden/design/email/card';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Card,
  CardMedia,
  CardKicker,
  CardTitle,
  CardTitleLink,
  CardMeta,
  CardBody,
  CardFooter,
});

export const TypesEmailCard = types;
export const TypesEmailCardAdditional = AdditionalTypes;
