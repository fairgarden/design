import {
  AccountMenu,
  AccountMenuAction,
  AccountMenuLink,
  AccountMenuLinks,
} from '@fairgarden/design/navigation/account-menu'

export function AccountMenuBasic() {
  return (
    <AccountMenu label="Account" name="Maya Ortiz">
      <AccountMenuLinks>
        <AccountMenuLink href="#account">Your account</AccountMenuLink>
        <AccountMenuAction>Sign out</AccountMenuAction>
      </AccountMenuLinks>
    </AccountMenu>
  )
}
