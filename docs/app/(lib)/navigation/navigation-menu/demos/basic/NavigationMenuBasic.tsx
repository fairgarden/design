import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuTrigger,
} from '@fairgarden/design/navigation/navigation-menu'

export function NavigationMenuBasic() {
  return (
    <NavigationMenu label="Main">
      <NavigationMenuItem>
        <NavigationMenuTrigger>Our Work</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#land">Land protection</NavigationMenuLink>
          <NavigationMenuLink href="#water">Clean water</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#news">News</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  )
}
