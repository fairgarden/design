'use client'

import { Map } from '@fairgarden/design/data/map'

export function MapBasic() {
  return (
    <Map
      title="Getting there"
      markers={[
        { id: 'gate', name: 'North gate', x: 90, y: 210 },
        { id: 'shed', name: 'Tool shed', x: 330, y: 110 },
      ]}
      drawing={{
        width: 480,
        height: 300,
        render: (kit) => (
          <path
            d="M20 270C140 90 280 240 460 60"
            className={kit.line.route}
          />
        ),
      }}
      messages={{
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        reset: 'Reset map view',
        toolbar: 'Map controls',
        instructions: 'Drag or use the arrow keys to pan.',
        index: 'Places',
      }}
    />
  )
}
