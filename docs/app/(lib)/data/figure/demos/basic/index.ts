import { createDemo } from '@/functions/createDemo';
import { FigureBasic } from './FigureBasic';

export const DemoFigureBasic = createDemo(import.meta.url, FigureBasic, {
  name: 'Figure',
  slug: 'basic',
});
