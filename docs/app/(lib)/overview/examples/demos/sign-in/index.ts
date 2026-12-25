import { createDemo } from '@/functions/createDemo';
import { SignInPage } from './SignInPage';

export const DemoSignInPage = createDemo(import.meta.url, SignInPage, {
  name: 'Signing in',
  slug: 'sign-in',
});
