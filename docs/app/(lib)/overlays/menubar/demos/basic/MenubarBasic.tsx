import { MenuItem } from '@fairgarden/design/overlays/menu'
import { Menubar, MenubarMenu } from '@fairgarden/design/overlays/menubar'

export function MenubarBasic() {
  return (
    <Menubar collapsedLabel="Menu">
      <MenubarMenu label="File">
        <MenuItem>New survey</MenuItem>
        <MenuItem>Open survey</MenuItem>
      </MenubarMenu>
      <MenubarMenu label="Edit">
        <MenuItem>Undo</MenuItem>
        <MenuItem>Redo</MenuItem>
      </MenubarMenu>
      <MenubarMenu label="View">
        <MenuItem>Zoom in</MenuItem>
        <MenuItem>Zoom out</MenuItem>
      </MenubarMenu>
    </Menubar>
  )
}
