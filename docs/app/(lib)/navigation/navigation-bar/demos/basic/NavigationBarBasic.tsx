import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { NavDrawer, NavDrawerLink } from '@fairgarden/design/navigation/nav-drawer'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
} from '@fairgarden/design/navigation/navigation-menu'

export function NavigationBarBasic() {
  return (
    <NavigationBar
      logo="Community Garden"
      logoLabel="Community Garden home"
      skipLabel="Skip to main content"
      drawer={
        <NavDrawer label="Menu" closeLabel="Close" navLabel="Main">
          <NavDrawerLink href="#programs">Programs</NavDrawerLink>
          <NavDrawerLink href="#news">News</NavDrawerLink>
        </NavDrawer>
      }
    >
      <NavigationMenu label="Main">
        <NavigationMenuItem>
          <NavigationMenuLink href="#programs">Programs</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#news">News</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenu>
    </NavigationBar>
  )
}
