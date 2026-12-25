import {
  NavDrawer,
  NavDrawerLink,
} from '@fairgarden/design/navigation/nav-drawer'

export function NavDrawerBasic() {
  return (
    <NavDrawer
      label="Menu"
      closeLabel="Close"
      navLabel="Main"
      logo="Community Garden"
      logoLabel="Community Garden home"
    >
      <NavDrawerLink href="#programs">Programs</NavDrawerLink>
      <NavDrawerLink href="#news">News</NavDrawerLink>
    </NavDrawer>
  )
}
