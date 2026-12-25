import { Link } from '@fairgarden/design/actions/link'
import { Ground } from '@fairgarden/design/foundations/ground'

export function GroundBasic() {
  return (
    <Ground kind="field" preset="forest">
      <p>
        Gates open at 7:00 and close at dusk. <Link href="#visit">Plan a visit</Link>
      </p>
    </Ground>
  )
}
