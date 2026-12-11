import { emailResponse } from '@/components/emailResponse'
import { ImageFrames } from '@/app/(lib)/email/image/demos/frames/ImageFrames'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ImageFrames />)
}
