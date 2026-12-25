import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuPopup,
  ContextMenuTrigger,
} from '@fairgarden/design/overlays/context-menu'
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from '@fairgarden/design/overlays/menu'

const actions = ['Open trail', 'Download map']

export function ContextMenuBasic() {
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger tabIndex={0}>Ridge Loop</ContextMenuTrigger>
        <ContextMenuPopup>
          {actions.map((action) => (
            <ContextMenuItem key={action}>{action}</ContextMenuItem>
          ))}
        </ContextMenuPopup>
      </ContextMenu>
      <Menu>
        <MenuTrigger iconOnly icon="more_horiz" size="sm">
          Ridge Loop Actions
        </MenuTrigger>
        <MenuPopup>
          {actions.map((action) => (
            <MenuItem key={action}>{action}</MenuItem>
          ))}
        </MenuPopup>
      </Menu>
    </>
  )
}
