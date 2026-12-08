import 'server-only'

import {
  createDemoFactory,
  createDemoWithVariantsFactory,
  type DemoFactoryOptions,
} from '@fairgarden/design/utils/docs/createDemo'
import { DemoFrame, type SiteDemoOptions } from '@/components/DemoFrame'

// The design system's pre-wired factories, with the site's frame: the page
// frame (a `frame` demo's preview route in an iframe) in the Demo's preview.
const options: Partial<DemoFactoryOptions<SiteDemoOptions>> = { DemoContentFrame: DemoFrame }

/**
 * Creates a demo: the component rendered above its highlighted source.
 * @param url `import.meta.url` of the demo's index.ts.
 * @param component The component to render.
 * @param meta Optional `name`, `slug` and display options.
 */
export const createDemo = createDemoFactory(options)

/** As `createDemo`, with switchable variants of the same demo. */
export const createDemoWithVariants = createDemoWithVariantsFactory(options)
