import 'server-only'

import { createDemoFactory, type DemoFactoryOptions } from '@fairgarden/design/utils/docs/createDemo'
import { EmailDemoFrame, type SiteDemoOptions } from '@/components/DemoFrame'

// The email demos: the frame shows the demo's email route (EmailPreview)
// instead of rendering the component on the page.
const options: Partial<DemoFactoryOptions<SiteDemoOptions>> = { DemoContentFrame: EmailDemoFrame }

/**
 * Creates an email demo: the HTML React Email renders from the component
 * (an Email), in a frame, above the component's highlighted source. The
 * demo needs its route, `app/preview/<docs path>/demos/<name>/route.tsx`.
 * @param url `import.meta.url` of the demo's index.ts.
 * @param component The Email to render.
 * @param meta Optional `name`, `slug` and display options.
 */
export const createEmailDemo = createDemoFactory(options)
