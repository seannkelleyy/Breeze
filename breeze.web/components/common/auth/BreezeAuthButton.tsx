import { Button } from '@/components/ui/button';
import { Show, SignInButton, UserButton } from '@clerk/react';

const BreezeAuthButton = () => {
  return (
    <>
      <Show when="signed-out">
        <SignInButton>
          <Button>Sign In</Button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </>
  );
};

export default BreezeAuthButton;
