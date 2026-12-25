import { createDemo } from '@/functions/createDemo';
import { AutocompleteBasic } from './AutocompleteBasic';

export const DemoAutocompleteBasic = createDemo(import.meta.url, AutocompleteBasic, {
  name: 'Autocomplete',
  slug: 'basic',
});
