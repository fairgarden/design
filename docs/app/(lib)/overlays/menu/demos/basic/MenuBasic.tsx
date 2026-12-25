import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from '@fairgarden/design/overlays/menu'

export function MenuBasic() {
  return (
    <Menu>
      <MenuTrigger variant="outline">Share Trail</MenuTrigger>
      <MenuPopup>
        <MenuItem icon="link">Copy link</MenuItem>
        <MenuItem icon="send">Email trail</MenuItem>
      </MenuPopup>
    </Menu>
  )
}
