import { createEmailDemo } from '@/functions/createEmailDemo';
import { MeterCampaign } from './MeterCampaign';

export const DemoEmailMeterCampaign = createEmailDemo(import.meta.url, MeterCampaign, {
  name: 'Campaign progress',
  slug: 'campaign',
});
