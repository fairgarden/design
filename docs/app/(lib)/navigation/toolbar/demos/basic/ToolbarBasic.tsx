import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from '@fairgarden/design/navigation/toolbar'

export function ToolbarBasic() {
  return (
    <Toolbar aria-label="Map controls">
      <ToolbarButton iconOnly icon="zoom_in">
        Zoom In
      </ToolbarButton>
      <ToolbarButton iconOnly icon="zoom_out">
        Zoom Out
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton icon="download">Download Map</ToolbarButton>
    </Toolbar>
  )
}
